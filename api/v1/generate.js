import {
  checkRateLimit,
  executeGenerateProductPhoto,
  readCappedJsonBody,
  setCorsHeaders,
} from '../../lib/mcp-core.js';

export const config = {
  maxDuration: 60,
};

export default async function handler(req, res) {
  setCorsHeaders(res, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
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

  const rate = checkRateLimit('generate', req);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    return res.status(429).json({
      ok: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: `Rate limit exceeded (5 requests per 10 minutes). Retry after ${rate.retryAfterSeconds}s.`,
      },
    });
  }

  const parsed = await readCappedJsonBody(req);
  if (!parsed.ok) {
    return res.status(parsed.status).json({
      ok: false,
      error: {
        code: parsed.code,
        message: parsed.message,
      },
    });
  }

  const result = await executeGenerateProductPhoto(parsed.data);
  if (result.isValidationError) {
    return res.status(result.status).json({
      ok: false,
      error: result.error,
    });
  }

  return res.status(result.status).json(result.structuredContent);
}
