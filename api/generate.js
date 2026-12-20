import {
  ALLOWED_PRESETS,
  ASPECT_DIMENSIONS,
  isGenerationConfigured,
  runProductPhotoGeneration,
  sanitizeText,
  validateAndDecodeImage,
} from '../lib/product-photo-core.js';

export const config = {
  maxDuration: 60,
};

async function readJsonBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return req.body;
    }
    if (typeof req.body === 'string') {
      return JSON.parse(req.body);
    }
    if (Buffer.isBuffer(req.body)) {
      return JSON.parse(req.body.toString('utf8'));
    }
  }

  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > 7 * 1024 * 1024) {
      throw new Error('Request payload too large.');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  if (!isGenerationConfigured()) {
    return res.status(503).json({
      error:
        'Cloudflare Workers AI credentials are not configured. Set CLOUDFLARE_ACCOUNTS or CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in your environment variables.',
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return res.status(400).json({
      error: err?.message === 'Request payload too large.' ? err.message : 'Invalid JSON request body.',
    });
  }

  const { imageBase64, mimeType, preset, aspectRatio, productName, details } = body || {};

  if (!ALLOWED_PRESETS.has(preset)) {
    return res.status(400).json({
      error: 'Invalid scene preset. Allowed values: studio, lifestyle, marble, nature.',
    });
  }

  const dimensions = ASPECT_DIMENSIONS[aspectRatio];
  if (!dimensions) {
    return res.status(400).json({
      error: 'Invalid aspect ratio. Allowed values: 1:1, 4:5, 16:9.',
    });
  }

  const imageCheck = validateAndDecodeImage({ imageBase64, mimeType });
  if (!imageCheck.ok) {
    return res.status(400).json({ error: imageCheck.error });
  }

  const cleanProductName = sanitizeText(productName, 80);
  const cleanDetails = sanitizeText(details, 240);

  const result = await runProductPhotoGeneration({
    imageBuffer: imageCheck.imageBuffer,
    mimeType: imageCheck.mimeType,
    preset,
    dimensions,
    productName: cleanProductName,
    details: cleanDetails,
  });

  if (result.ok) {
    return res.status(200).json({
      imageBase64: result.imageBase64,
      mimeType: result.mimeType,
    });
  }

  return res.status(result.status).json({
    error: result.legacyMessage || result.message,
  });
}
