import {
  ALLOWED_MIME_LIST,
  ALLOWED_SCENE_LABELS,
  GENERATION_NOT_CONFIGURED_CODE,
  GENERATION_NOT_CONFIGURED_MESSAGE,
  MAX_DIMENSION_PX,
  MAX_REQUEST_BODY_BYTES,
  SITE_ORIGIN,
  buildDeepLinkUrl,
  buildPrompt,
  isGenerationConfigured,
  normalizeAspectRatio,
  normalizeScene,
  runProductPhotoGeneration,
  sanitizeText,
  validateAndDecodeImage,
} from './product-photo-core.js';

export const MCP_SERVER_INFO = {
  name: 'ai-product-photo-maker',
  title: 'AI Product Photo Maker | AiToolsE',
  version: '1.0.0',
  endpoint: `${SITE_ORIGIN}/api/mcp`,
  description:
    'Creates deterministic commercial product photo prompt specifications (works now without keys) and exposes product photo generation (wired, pending upstream generation API keys).',
};

export const SUPPORTED_PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];

export const MAX_PRODUCT_NAME_LENGTH = 200;
export const MAX_EXTRA_DETAILS_LENGTH = 500;

export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
export const GENERATION_RATE_LIMIT = 5;
export const SPEC_RATE_LIMIT = 30;

const rateLimitStore = new Map();

function pruneRateLimitStore(now) {
  if (rateLimitStore.size < 5000) return;
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetAt <= now) {
      rateLimitStore.delete(key);
    }
  }
}

export function getClientIp(req) {
  const forwarded = req?.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req?.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req?.socket?.remoteAddress || req?.ip || 'unknown';
}

export function checkRateLimit(bucket, req) {
  const limit = bucket === 'generate' ? GENERATION_RATE_LIMIT : SPEC_RATE_LIMIT;
  const ip = getClientIp(req);
  const now = Date.now();
  pruneRateLimitStore(now);

  const key = `${bucket}:${ip}`;
  let entry = rateLimitStore.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
    rateLimitStore.set(key, entry);
  }

  if (entry.count >= limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return {
      allowed: false,
      retryAfterSeconds,
      limit,
      remaining: 0,
    };
  }

  entry.count += 1;
  return {
    allowed: true,
    retryAfterSeconds: 0,
    limit,
    remaining: Math.max(0, limit - entry.count),
  };
}

export function setCorsHeaders(res, allowMethods = 'POST, OPTIONS') {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', allowMethods);
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version'
  );
  res.setHeader('Access-Control-Expose-Headers', 'Retry-After');
  res.setHeader('Access-Control-Max-Age', '86400');
}

export async function readCappedJsonBody(req, maxBytes = MAX_REQUEST_BODY_BYTES) {
  const contentLengthHeader = req?.headers?.['content-length'];
  if (contentLengthHeader !== undefined) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body exceeds the 6 MB limit.',
      };
    }
  }

  if (req.body !== undefined && req.body !== null) {
    if (Buffer.isBuffer(req.body)) {
      if (req.body.length > maxBytes) {
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request body exceeds the 6 MB limit.',
        };
      }
      const raw = req.body.toString('utf8');
      if (!raw.trim()) return { ok: true, data: {} };
      try {
        return { ok: true, data: JSON.parse(raw) };
      } catch {
        return {
          ok: false,
          status: 400,
          code: 'PARSE_ERROR',
          message: 'Invalid JSON request body.',
        };
      }
    }
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > maxBytes) {
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request body exceeds the 6 MB limit.',
        };
      }
      if (!req.body.trim()) return { ok: true, data: {} };
      try {
        return { ok: true, data: JSON.parse(req.body) };
      } catch {
        return {
          ok: false,
          status: 400,
          code: 'PARSE_ERROR',
          message: 'Invalid JSON request body.',
        };
      }
    }
    if (typeof req.body === 'object') {
      const serializedSize = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
      if (serializedSize > maxBytes) {
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request body exceeds the 6 MB limit.',
        };
      }
      return { ok: true, data: req.body };
    }
  }

  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body exceeds the 6 MB limit.',
      };
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) {
    return { ok: true, data: {} };
  }

  try {
    return { ok: true, data: JSON.parse(raw) };
  } catch {
    return {
      ok: false,
      status: 400,
      code: 'PARSE_ERROR',
      message: 'Invalid JSON request body.',
    };
  }
}

export const MCP_TOOLS = [
  {
    name: 'create_product_photo_spec',
    title: 'Create Product Photo Spec',
    description:
      'Deterministic tool (works now without API keys). Builds the exact product photography prompt, target output dimensions, upload requirements, generation configuration status, and prefilled studio deep-link URL.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        productName: {
          type: 'string',
          maxLength: MAX_PRODUCT_NAME_LENGTH,
          description: 'Optional product name (max 200 characters; UI field trims to 80 characters).',
        },
        scene: {
          type: 'string',
          enum: ALLOWED_SCENE_LABELS,
          default: 'Studio',
          description: 'Scene preset matching the UI cards (also accepts lowercase ids).',
        },
        aspectRatio: {
          type: 'string',
          enum: ['1:1', '4:5', '16:9'],
          default: '1:1',
          description:
            'Output aspect ratio matching the UI options: Square 1:1 (1024x1024), Portrait 4:5 (1024x1280), or Landscape 16:9 (1280x720).',
        },
        extraSceneDetails: {
          type: 'string',
          maxLength: MAX_EXTRA_DETAILS_LENGTH,
          description:
            'Optional extra scene lighting/surface details (max 500 characters; UI field trims to 240 characters).',
        },
        hasProductImage: {
          type: 'boolean',
          description: 'Optional boolean indicating whether the caller already has a product image.',
        },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'generate_product_photo',
    title: 'Generate Product Photo',
    description:
      'Generates a commercial product photo from a base64 source image using the app generation backend. Currently wired but returns an honest GENERATION_NOT_CONFIGURED error (HTTP 503 / isError) until upstream API keys are configured.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['image'],
      properties: {
        image: {
          type: 'object',
          additionalProperties: false,
          required: ['mimeType', 'dataBase64'],
          properties: {
            mimeType: {
              type: 'string',
              enum: ALLOWED_MIME_LIST,
              description: 'MIME type of the source product photo.',
            },
            dataBase64: {
              type: 'string',
              description: 'Raw base64 or data URL encoded image bytes (decoded size max 4.5 MB).',
            },
          },
        },
        productName: {
          type: 'string',
          maxLength: MAX_PRODUCT_NAME_LENGTH,
          description: 'Optional product name (max 200 characters).',
        },
        scene: {
          type: 'string',
          enum: ALLOWED_SCENE_LABELS,
          default: 'Studio',
          description: 'Scene preset: Studio, Lifestyle, Marble, or Nature.',
        },
        aspectRatio: {
          type: 'string',
          enum: ['1:1', '4:5', '16:9'],
          default: '1:1',
          description: 'Square 1:1 (1024x1024), Portrait 4:5 (1024x1280), or Landscape 16:9 (1280x720).',
        },
        extraSceneDetails: {
          type: 'string',
          maxLength: MAX_EXTRA_DETAILS_LENGTH,
          description: 'Optional extra scene details (max 500 characters).',
        },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
  },
];

function validateSpecFields(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, code: 'INVALID_PARAMS', message: 'Input must be a JSON object.' };
  }

  const sceneCheck = normalizeScene(input.scene);
  if (!sceneCheck.ok) {
    return { ok: false, code: 'INVALID_SCENE', message: sceneCheck.error };
  }

  const aspectCheck = normalizeAspectRatio(input.aspectRatio);
  if (!aspectCheck.ok) {
    return { ok: false, code: 'INVALID_ASPECT_RATIO', message: aspectCheck.error };
  }

  if (input.productName !== undefined && typeof input.productName !== 'string') {
    return { ok: false, code: 'INVALID_PRODUCT_NAME', message: 'productName must be a string.' };
  }
  if (
    typeof input.productName === 'string' &&
    input.productName.length > MAX_PRODUCT_NAME_LENGTH
  ) {
    return {
      ok: false,
      code: 'PRODUCT_NAME_TOO_LONG',
      message: `productName must be ${MAX_PRODUCT_NAME_LENGTH} characters or fewer.`,
    };
  }

  if (input.extraSceneDetails !== undefined && typeof input.extraSceneDetails !== 'string') {
    return {
      ok: false,
      code: 'INVALID_EXTRA_DETAILS',
      message: 'extraSceneDetails must be a string.',
    };
  }
  if (
    typeof input.extraSceneDetails === 'string' &&
    input.extraSceneDetails.length > MAX_EXTRA_DETAILS_LENGTH
  ) {
    return {
      ok: false,
      code: 'EXTRA_DETAILS_TOO_LONG',
      message: `extraSceneDetails must be ${MAX_EXTRA_DETAILS_LENGTH} characters or fewer.`,
    };
  }

  if (input.hasProductImage !== undefined && typeof input.hasProductImage !== 'boolean') {
    return {
      ok: false,
      code: 'INVALID_HAS_PRODUCT_IMAGE',
      message: 'hasProductImage must be a boolean.',
    };
  }

  const productName = sanitizeText(input.productName || '', MAX_PRODUCT_NAME_LENGTH);
  const extraSceneDetails = sanitizeText(input.extraSceneDetails || '', MAX_EXTRA_DETAILS_LENGTH);

  return {
    ok: true,
    sceneId: sceneCheck.id,
    scene: sceneCheck.label,
    aspectRatio: aspectCheck.id,
    aspectLabel: aspectCheck.label,
    width: aspectCheck.width,
    height: aspectCheck.height,
    productName,
    extraSceneDetails,
    hasProductImage: input.hasProductImage,
  };
}

export function buildProductPhotoSpec(input = {}) {
  const validated = validateSpecFields(input);
  if (!validated.ok) {
    return validated;
  }

  const generationConfigured = isGenerationConfigured();
  const generationPrompt = buildPrompt({
    preset: validated.sceneId,
    productName: validated.productName,
    details: validated.extraSceneDetails,
  });

  const deepLinkUrl = buildDeepLinkUrl({
    sceneId: validated.sceneId,
    aspectRatio: validated.aspectRatio,
    productName: validated.productName,
    extraSceneDetails: validated.extraSceneDetails,
  });

  const structuredContent = {
    ok: true,
    tool: 'create_product_photo_spec',
    productName: validated.productName,
    scene: validated.scene,
    aspectRatio: validated.aspectRatio,
    width: validated.width,
    height: validated.height,
    generationPrompt,
    inputRequirements: {
      formats: [...ALLOWED_MIME_LIST],
      maxDimensionPx: MAX_DIMENSION_PX,
    },
    generationConfigured,
    ...(validated.hasProductImage !== undefined
      ? { hasProductImage: validated.hasProductImage }
      : {}),
    deepLinkUrl,
    note: 'Spec only — no image generated.',
  };

  const summaryLines = [
    `Product Photo Spec (${validated.scene}, ${validated.aspectLabel} ${validated.width}x${validated.height})`,
    validated.productName ? `Product: ${validated.productName}` : null,
    validated.extraSceneDetails ? `Extra Details: ${validated.extraSceneDetails}` : null,
    `Generation Configured: ${generationConfigured ? 'yes' : 'no (keys pending)'}`,
    `Deep Link: ${deepLinkUrl}`,
    `Prompt: ${generationPrompt}`,
    'Note: Spec only — no image generated.',
  ].filter(Boolean);

  return {
    ok: true,
    validated,
    structuredContent,
    text: summaryLines.join('\n'),
  };
}

export async function executeGenerateProductPhoto(input = {}) {
  const validated = validateSpecFields(input);
  if (!validated.ok) {
    return {
      ok: false,
      status: 400,
      isValidationError: true,
      error: { code: validated.code, message: validated.message },
    };
  }

  const image = input?.image;
  if (!image || typeof image !== 'object' || Array.isArray(image)) {
    return {
      ok: false,
      status: 400,
      isValidationError: true,
      error: {
        code: 'MISSING_IMAGE',
        message: 'image object with mimeType and dataBase64 is required.',
      },
    };
  }

  const imageCheck = validateAndDecodeImage({
    imageBase64: image.dataBase64,
    mimeType: image.mimeType,
  });
  if (!imageCheck.ok) {
    return {
      ok: false,
      status: 400,
      isValidationError: true,
      error: { code: imageCheck.code, message: imageCheck.error },
    };
  }

  const specResult = buildProductPhotoSpec({
    productName: validated.productName,
    scene: validated.scene,
    aspectRatio: validated.aspectRatio,
    extraSceneDetails: validated.extraSceneDetails,
    hasProductImage: true,
  });
  const spec = specResult.structuredContent;
  const deepLinkUrl = spec.deepLinkUrl;

  if (!isGenerationConfigured()) {
    return {
      ok: false,
      status: 503,
      isValidationError: false,
      structuredContent: {
        ok: false,
        error: {
          code: GENERATION_NOT_CONFIGURED_CODE,
          message: GENERATION_NOT_CONFIGURED_MESSAGE,
        },
        spec,
        deepLinkUrl,
      },
      text: `${GENERATION_NOT_CONFIGURED_MESSAGE}\nDeep Link: ${deepLinkUrl}`,
    };
  }

  const genResult = await runProductPhotoGeneration({
    imageBuffer: imageCheck.imageBuffer,
    mimeType: imageCheck.mimeType,
    preset: validated.sceneId,
    dimensions: { width: validated.width, height: validated.height },
    productName: validated.productName,
    details: validated.extraSceneDetails,
  });

  if (!genResult.ok) {
    return {
      ok: false,
      status: genResult.status,
      isValidationError: false,
      structuredContent: {
        ok: false,
        error: {
          code: genResult.code,
          message: genResult.message,
        },
        spec,
        deepLinkUrl,
      },
      text: `Generation failed (${genResult.code}): ${genResult.message}\nDeep Link: ${deepLinkUrl}`,
    };
  }

  const imageDataUrl = `data:${genResult.mimeType};base64,${genResult.imageBase64}`;
  return {
    ok: true,
    status: 200,
    imageBase64: genResult.imageBase64,
    mimeType: genResult.mimeType,
    structuredContent: {
      ok: true,
      mimeType: genResult.mimeType,
      imageDataUrl,
      spec,
      deepLinkUrl,
    },
    text: `Generated ${validated.scene} product photo (${validated.width}x${validated.height}, ${genResult.mimeType}).\nDeep Link: ${deepLinkUrl}`,
  };
}

export function buildServerDiscoveryPayload() {
  return {
    name: MCP_SERVER_INFO.name,
    title: MCP_SERVER_INFO.title,
    version: MCP_SERVER_INFO.version,
    protocolVersion: SUPPORTED_PROTOCOL_VERSIONS[0],
    transport: 'streamable-http-stateless',
    endpoint: MCP_SERVER_INFO.endpoint,
    generationConfigured: isGenerationConfigured(),
    generationStatus: isGenerationConfigured()
      ? 'configured'
      : 'not_configured_pending_keys',
    capabilities: {
      tools: { listChanged: false },
    },
    discovery: {
      openapi: `${SITE_ORIGIN}/openapi.json`,
      mcp: `${SITE_ORIGIN}/mcp.json`,
      llms: `${SITE_ORIGIN}/llms.txt`,
    },
    tools: MCP_TOOLS.map((tool) => ({
      name: tool.name,
      description: tool.description,
    })),
  };
}
