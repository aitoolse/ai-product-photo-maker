export const ALLOWED_PRESETS = new Set(['studio', 'lifestyle', 'marble', 'nature']);
export const ALLOWED_SCENE_LABELS = ['Studio', 'Lifestyle', 'Marble', 'Nature'];
export const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const ALLOWED_MIME_LIST = ['image/jpeg', 'image/png', 'image/webp'];

export const ASPECT_DIMENSIONS = {
  '1:1': { width: 1024, height: 1024, label: 'Square 1:1' },
  '4:5': { width: 1024, height: 1280, label: 'Portrait 4:5' },
  '16:9': { width: 1280, height: 720, label: 'Landscape 16:9' },
};

export const SCENE_LABEL_BY_ID = {
  studio: 'Studio',
  lifestyle: 'Lifestyle',
  marble: 'Marble',
  nature: 'Nature',
};

export const SCENE_ID_BY_LABEL = {
  studio: 'studio',
  lifestyle: 'lifestyle',
  marble: 'marble',
  nature: 'nature',
};

export const ASPECT_ID_BY_ALIAS = {
  '1:1': '1:1',
  'square 1:1': '1:1',
  square: '1:1',
  '4:5': '4:5',
  'portrait 4:5': '4:5',
  portrait: '4:5',
  '16:9': '16:9',
  'landscape 16:9': '16:9',
  landscape: '16:9',
};

export const MAX_DECODED_BYTES = 4.5 * 1024 * 1024;
export const MAX_BASE64_LENGTH = Math.ceil((MAX_DECODED_BYTES * 4) / 3) + 4;
export const MAX_REQUEST_BODY_BYTES = 6 * 1024 * 1024;
export const MAX_DIMENSION_PX = 1024;
export const TOTAL_BUDGET_MS = 52000;
export const PER_ATTEMPT_TIMEOUT_MS = 45000;

export const SITE_ORIGIN = 'https://productphoto.aitoolse.com';

let roundRobinCounter = Math.floor(Math.random() * 10000);

export function parseCloudflareAccounts() {
  const accounts = [];
  const rawMulti = (process.env.CLOUDFLARE_ACCOUNTS || '').trim();

  if (rawMulti) {
    const entries = rawMulti.split(/[\s,;]+/).filter(Boolean);
    for (const entry of entries) {
      const sepIndex = entry.indexOf(':');
      if (sepIndex <= 0 || sepIndex === entry.length - 1) continue;
      const accountId = entry.slice(0, sepIndex).trim();
      const apiToken = entry.slice(sepIndex + 1).trim();
      if (accountId && apiToken) {
        accounts.push({ accountId, apiToken });
      }
    }
  }

  if (accounts.length === 0) {
    const singleId = (process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
    const singleToken = (process.env.CLOUDFLARE_API_TOKEN || '').trim();
    if (singleId && singleToken) {
      accounts.push({ accountId: singleId, apiToken: singleToken });
    }
  }

  return accounts;
}

export function isGenerationConfigured() {
  return parseCloudflareAccounts().length > 0;
}

export function sanitizeText(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeErrorMessage(message, accounts = []) {
  let clean = String(message || 'Upstream generation failed.');
  for (const acc of accounts) {
    if (acc.apiToken) {
      clean = clean.split(acc.apiToken).join('[redacted]');
    }
    if (acc.accountId) {
      clean = clean.split(acc.accountId).join('[account]');
    }
  }
  clean = clean.replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, 'Bearer [redacted]');
  return clean.slice(0, 400);
}

export function detectImageMimeType(buffer, fallbackMime = 'image/png') {
  if (!buffer || buffer.length < 12) return fallbackMime;
  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'image/webp';
  }
  return fallbackMime;
}

export function isValidImageBuffer(buffer, declaredMime) {
  if (!buffer || buffer.length < 12) return false;
  const detected = detectImageMimeType(buffer, '');
  if (!detected) return false;
  return detected === declaredMime || ALLOWED_MIME_TYPES.has(detected);
}

export function normalizeScene(value) {
  if (value === undefined || value === null || value === '') {
    return { ok: true, id: 'studio', label: 'Studio' };
  }
  if (typeof value !== 'string') {
    return { ok: false, error: 'Scene must be a string: Studio, Lifestyle, Marble, or Nature.' };
  }
  const key = value.trim().toLowerCase();
  const id = SCENE_ID_BY_LABEL[key];
  if (!id) {
    return {
      ok: false,
      error: 'Invalid scene. Allowed values: Studio, Lifestyle, Marble, Nature.',
    };
  }
  return { ok: true, id, label: SCENE_LABEL_BY_ID[id] };
}

export function normalizeAspectRatio(value) {
  if (value === undefined || value === null || value === '') {
    return { ok: true, id: '1:1', ...ASPECT_DIMENSIONS['1:1'] };
  }
  if (typeof value !== 'string') {
    return { ok: false, error: 'Aspect ratio must be a string: 1:1, 4:5, or 16:9.' };
  }
  const key = value.trim().toLowerCase().replace(/\s+/g, ' ');
  const id = ASPECT_ID_BY_ALIAS[key];
  if (!id) {
    return {
      ok: false,
      error: 'Invalid aspect ratio. Allowed values: 1:1 (Square 1:1), 4:5 (Portrait 4:5), 16:9 (Landscape 16:9).',
    };
  }
  return { ok: true, id, ...ASPECT_DIMENSIONS[id] };
}

export function buildPrompt({ preset, productName, details }) {
  const preservation =
    'Keep the exact product from input_image_0 completely unchanged: preserve its exact shape, proportions, structure, brand logo, label text, typography, materials, finishes, and TRUE natural colour without colour shifts or re-tinting. Only change the background, surface, and environmental lighting around the product. Do not add extra products, duplicate items, people, hands, fingers, added text, badges, or watermarks. Photorealistic commercial e-commerce product photography, sharp focus across the entire product.';

  const sceneByPreset = {
    studio:
      'Place the product on a clean, seamless warm-neutral studio cyclorama tabletop backdrop with soft diffused overhead key lighting, smooth tonal gradient, and a natural gentle contact shadow underneath the product.',
    lifestyle:
      'Place the product in a bright, sunlit real-life interior setting appropriate to the product, resting naturally on an authentic surface with soft natural window daylight, realistic shadows, and a tasteful out-of-focus real-world background.',
    marble:
      'Place the product on an elegant natural veined marble surface with soft directional architectural window light, subtle stone texture, natural contact shadow, and refined commercial clarity.',
    nature:
      'Place the product outdoors on a clean natural stone or weathered wood surface surrounded by soft natural garden greenery, dappled open daylight, authentic natural bokeh, and true-to-life daylight colour balance.',
  };

  const parts = [preservation, sceneByPreset[preset]];
  if (productName) {
    parts.push(`Product subject: ${productName}.`);
  }
  if (details) {
    parts.push(`Additional scene details: ${details}.`);
  }
  return parts.join(' ');
}

export function buildDeepLinkUrl({ sceneId, aspectRatio, productName, extraSceneDetails }) {
  const params = new URLSearchParams();
  params.set('scene', sceneId || 'studio');
  params.set('aspect', aspectRatio || '1:1');
  if (productName) {
    params.set('product', productName);
  }
  if (extraSceneDetails) {
    params.set('details', extraSceneDetails);
  }
  return `${SITE_ORIGIN}/?${params.toString()}`;
}

export function validateAndDecodeImage({ imageBase64, mimeType }) {
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return {
      ok: false,
      code: 'INVALID_MIME_TYPE',
      error: 'Unsupported image MIME type. Allowed values: image/jpeg, image/png, image/webp.',
    };
  }

  if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
    return {
      ok: false,
      code: 'MISSING_IMAGE',
      error: 'Product image data is required.',
    };
  }

  const normalizedBase64 = imageBase64
    .replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '')
    .replace(/\s+/g, '');

  if (!normalizedBase64 || normalizedBase64.length > MAX_BASE64_LENGTH) {
    return {
      ok: false,
      code: 'IMAGE_TOO_LARGE',
      error: 'Image size must be greater than 0 bytes and under 4.5 MB.',
    };
  }

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalizedBase64)) {
    return {
      ok: false,
      code: 'INVALID_BASE64',
      error: 'Invalid base64 image encoding.',
    };
  }

  const imageBuffer = Buffer.from(normalizedBase64, 'base64');
  if (imageBuffer.length === 0 || imageBuffer.length > MAX_DECODED_BYTES) {
    return {
      ok: false,
      code: 'IMAGE_TOO_LARGE',
      error: 'Image size must be greater than 0 bytes and under 4.5 MB.',
    };
  }

  if (!isValidImageBuffer(imageBuffer, mimeType)) {
    return {
      ok: false,
      code: 'INVALID_IMAGE_BYTES',
      error: 'Uploaded file does not match a valid JPG, PNG, or WebP image.',
    };
  }

  return { ok: true, imageBuffer, mimeType };
}

export async function callCloudflareAttempt({
  account,
  prompt,
  imageBuffer,
  mimeType,
  dimensions,
  timeoutMs,
}) {
  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  const formData = new FormData();
  formData.append('prompt', prompt);
  formData.append('input_image_0', new Blob([imageBuffer], { type: mimeType }), `product.${ext}`);
  formData.append('width', String(dimensions.width));
  formData.append('height', String(dimensions.height));

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
    account.accountId
  )}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${account.apiToken}`,
      },
      body: formData,
      signal: controller.signal,
    });

    const contentType = (response.headers.get('content-type') || '').toLowerCase();

    if (contentType.includes('application/json')) {
      const json = await response.json().catch(() => null);
      if (!response.ok || !json || json.success === false) {
        const upstreamError =
          json?.errors?.map((e) => e?.message).filter(Boolean).join('; ') ||
          json?.error ||
          json?.message ||
          `Cloudflare AI request failed with HTTP ${response.status}.`;
        return { ok: false, status: response.status || 502, message: upstreamError };
      }

      const rawImage =
        json?.result?.image || json?.result?.image_base64 || json?.image || '';
      if (typeof rawImage !== 'string' || !rawImage.trim()) {
        return {
          ok: false,
          status: 502,
          message: 'Cloudflare AI returned JSON without an image payload.',
        };
      }

      const cleanedBase64 = rawImage.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
      const decoded = Buffer.from(cleanedBase64, 'base64');
      if (decoded.length === 0) {
        return {
          ok: false,
          status: 502,
          message: 'Cloudflare AI returned an empty base64 image.',
        };
      }

      const outMime = detectImageMimeType(decoded, 'image/png');
      return { ok: true, imageBase64: cleanedBase64, mimeType: outMime };
    }

    if (
      contentType.startsWith('image/') ||
      contentType.includes('application/octet-stream')
    ) {
      if (!response.ok) {
        const text = await response.text().catch(() => '');
        return {
          ok: false,
          status: response.status || 502,
          message: text || `Cloudflare AI request failed with HTTP ${response.status}.`,
        };
      }

      const arrayBuf = await response.arrayBuffer();
      const outBuffer = Buffer.from(arrayBuf);
      if (outBuffer.length === 0) {
        return {
          ok: false,
          status: 502,
          message: 'Cloudflare AI returned an empty image buffer.',
        };
      }

      const headerMime = contentType.split(';')[0].trim();
      const fallbackMime = ALLOWED_MIME_TYPES.has(headerMime) ? headerMime : 'image/png';
      const outMime = detectImageMimeType(outBuffer, fallbackMime);

      return {
        ok: true,
        imageBase64: outBuffer.toString('base64'),
        mimeType: outMime,
      };
    }

    const fallbackText = await response.text().catch(() => '');
    return {
      ok: false,
      status: response.status || 502,
      message:
        fallbackText ||
        `Unexpected response from Cloudflare AI (HTTP ${response.status}, ${contentType || 'unknown content-type'}).`,
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return {
        ok: false,
        status: 504,
        message: 'Cloudflare Workers AI request timed out.',
      };
    }
    return {
      ok: false,
      status: 502,
      message: err?.message || 'Network error while contacting Cloudflare Workers AI.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export const GENERATION_NOT_CONFIGURED_CODE = 'GENERATION_NOT_CONFIGURED';
export const GENERATION_NOT_CONFIGURED_MESSAGE =
  'Image generation is not configured yet — upstream generation API keys are pending. No image was generated. You can use create_product_photo_spec or POST /api/v1/spec right now to generate the prompt specification and deep link.';

export async function runProductPhotoGeneration({
  imageBuffer,
  mimeType,
  preset,
  dimensions,
  productName,
  details,
}) {
  const accounts = parseCloudflareAccounts();
  if (accounts.length === 0) {
    return {
      ok: false,
      status: 503,
      code: GENERATION_NOT_CONFIGURED_CODE,
      message: GENERATION_NOT_CONFIGURED_MESSAGE,
      legacyMessage:
        'Cloudflare Workers AI credentials are not configured. Set CLOUDFLARE_ACCOUNTS or CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in your environment variables.',
    };
  }

  const prompt = buildPrompt({ preset, productName, details });

  const startIndex = roundRobinCounter % accounts.length;
  roundRobinCounter = (roundRobinCounter + 1) % 1000000;
  const rotatedAccounts = [...accounts.slice(startIndex), ...accounts.slice(0, startIndex)];

  const deadline = Date.now() + TOTAL_BUDGET_MS;
  let lastFailure = { status: 502, message: 'Cloudflare Workers AI request failed.' };

  for (const account of rotatedAccounts) {
    const remainingMs = deadline - Date.now();
    if (remainingMs < 3000) {
      lastFailure = {
        status: 504,
        message: 'Generation timed out before an upstream account succeeded.',
      };
      break;
    }

    const attemptTimeout = Math.min(PER_ATTEMPT_TIMEOUT_MS, remainingMs);
    const result = await callCloudflareAttempt({
      account,
      prompt,
      imageBuffer,
      mimeType,
      dimensions,
      timeoutMs: attemptTimeout,
    });

    if (result.ok) {
      return {
        ok: true,
        status: 200,
        imageBase64: result.imageBase64,
        mimeType: result.mimeType,
        prompt,
      };
    }

    lastFailure = {
      status: result.status,
      message: result.message,
    };
  }

  const safeStatus =
    lastFailure.status >= 400 && lastFailure.status <= 599 ? lastFailure.status : 502;
  const sanitizedMessage = sanitizeErrorMessage(lastFailure.message, accounts);
  return {
    ok: false,
    status: safeStatus,
    code: 'UPSTREAM_GENERATION_FAILED',
    message: sanitizedMessage,
    legacyMessage: sanitizedMessage,
  };
}
