import {
  MCP_SERVER_INFO,
  MCP_TOOLS,
  SUPPORTED_PROTOCOL_VERSIONS,
  buildProductPhotoSpec,
  buildServerDiscoveryPayload,
  checkRateLimit,
  executeGenerateProductPhoto,
  readCappedJsonBody,
  setCorsHeaders,
} from '../lib/mcp-core.js';

export const config = {
  maxDuration: 60,
};

function sendJsonRpcError(res, status, id, code, message, data) {
  const error = data !== undefined ? { code, message, data } : { code, message };
  return res.status(status).json({
    jsonrpc: '2.0',
    id: id ?? null,
    error,
  });
}

export default async function handler(req, res) {
  setCorsHeaders(res, 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method === 'GET') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({
      ok: false,
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Use HTTP POST with JSON-RPC 2.0 payloads for this stateless MCP endpoint.',
      },
      server: buildServerDiscoveryPayload(),
    });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({
      ok: false,
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Method not allowed. Use POST.',
      },
    });
  }

  const parsed = await readCappedJsonBody(req);
  if (!parsed.ok) {
    if (parsed.status === 413) {
      return sendJsonRpcError(res, 413, null, -32600, parsed.message);
    }
    return sendJsonRpcError(res, 400, null, -32700, 'Parse error: invalid JSON.');
  }

  const message = parsed.data;
  if (!message || typeof message !== 'object' || Array.isArray(message)) {
    return sendJsonRpcError(res, 400, null, -32600, 'Invalid Request: expected a JSON-RPC 2.0 object.');
  }

  const { jsonrpc, id, method, params } = message;
  if (jsonrpc !== '2.0' || typeof method !== 'string' || !method.trim()) {
    return sendJsonRpcError(res, 400, id ?? null, -32600, 'Invalid Request: jsonrpc "2.0" and method are required.');
  }

  if (method === 'notifications/initialized') {
    return res.status(202).end();
  }

  // Handle other MCP notifications (messages with no id)
  if (method.startsWith('notifications/') && id === undefined) {
    return res.status(202).end();
  }

  if (method === 'ping') {
    return res.status(200).json({
      jsonrpc: '2.0',
      id: id ?? null,
      result: {},
    });
  }

  if (method === 'server/discover') {
    return res.status(200).json({
      jsonrpc: '2.0',
      id: id ?? null,
      result: buildServerDiscoveryPayload(),
    });
  }

  if (method === 'initialize') {
    const requestedVersion =
      params && typeof params === 'object' && typeof params.protocolVersion === 'string'
        ? params.protocolVersion
        : '';
    const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(requestedVersion)
      ? requestedVersion
      : SUPPORTED_PROTOCOL_VERSIONS[0];

    return res.status(200).json({
      jsonrpc: '2.0',
      id: id ?? null,
      result: {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
        },
        serverInfo: {
          name: MCP_SERVER_INFO.name,
          title: MCP_SERVER_INFO.title,
          version: MCP_SERVER_INFO.version,
        },
        instructions:
          'Use create_product_photo_spec to deterministically build a product photography prompt and deep link (works now without keys). generate_product_photo is wired to the backend and honestly returns GENERATION_NOT_CONFIGURED until upstream API keys are configured.',
      },
    });
  }

  if (method === 'tools/list') {
    return res.status(200).json({
      jsonrpc: '2.0',
      id: id ?? null,
      result: {
        tools: MCP_TOOLS,
      },
    });
  }

  if (method === 'tools/call') {
    if (!params || typeof params !== 'object' || Array.isArray(params)) {
      return sendJsonRpcError(res, 200, id ?? null, -32602, 'Invalid params: expected an object with name and arguments.');
    }

    const { name, arguments: toolArgs } = params;
    if (typeof name !== 'string' || !name.trim()) {
      return sendJsonRpcError(res, 200, id ?? null, -32602, 'Invalid params: tool name is required.');
    }

    const args = toolArgs === undefined ? {} : toolArgs;
    if (!args || typeof args !== 'object' || Array.isArray(args)) {
      return sendJsonRpcError(res, 200, id ?? null, -32602, 'Invalid params: arguments must be an object.');
    }

    if (name === 'create_product_photo_spec') {
      const rate = checkRateLimit('spec', req);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        return sendJsonRpcError(
          res,
          429,
          id ?? null,
          -32000,
          `Rate limit exceeded for spec tool (30 requests per 10 minutes). Retry after ${rate.retryAfterSeconds}s.`,
          { retryAfterSeconds: rate.retryAfterSeconds }
        );
      }

      const specResult = buildProductPhotoSpec(args);
      if (!specResult.ok) {
        return sendJsonRpcError(res, 200, id ?? null, -32602, specResult.message, {
          code: specResult.code,
        });
      }

      return res.status(200).json({
        jsonrpc: '2.0',
        id: id ?? null,
        result: {
          content: [{ type: 'text', text: specResult.text }],
          structuredContent: specResult.structuredContent,
        },
      });
    }

    if (name === 'generate_product_photo') {
      const rate = checkRateLimit('generate', req);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        return sendJsonRpcError(
          res,
          429,
          id ?? null,
          -32000,
          `Rate limit exceeded for generation tool (5 requests per 10 minutes). Retry after ${rate.retryAfterSeconds}s.`,
          { retryAfterSeconds: rate.retryAfterSeconds }
        );
      }

      const genResult = await executeGenerateProductPhoto(args);
      if (genResult.isValidationError) {
        return sendJsonRpcError(res, 200, id ?? null, -32602, genResult.error.message, {
          code: genResult.error.code,
        });
      }

      if (!genResult.ok) {
        return res.status(200).json({
          jsonrpc: '2.0',
          id: id ?? null,
          result: {
            isError: true,
            content: [{ type: 'text', text: genResult.text }],
            structuredContent: genResult.structuredContent,
          },
        });
      }

      return res.status(200).json({
        jsonrpc: '2.0',
        id: id ?? null,
        result: {
          content: [
            { type: 'text', text: genResult.text },
            {
              type: 'image',
              data: genResult.imageBase64,
              mimeType: genResult.mimeType,
            },
          ],
          structuredContent: genResult.structuredContent,
        },
      });
    }

    return sendJsonRpcError(res, 200, id ?? null, -32602, `Unknown tool: ${name}`);
  }

  return sendJsonRpcError(res, 200, id ?? null, -32601, `Method not found: ${method}`);
}
