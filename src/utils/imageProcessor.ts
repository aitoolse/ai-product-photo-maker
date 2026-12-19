import type { UploadedProduct } from '../types/studio';

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RAW_FILE_BYTES = 20 * 1024 * 1024; // 20 MB client guard before downscaling
const MAX_DIMENSION_PX = 1024;
const JPEG_QUALITY = 0.9;

function inferMimeType(file: File): string {
  if (file.type && ACCEPTED_TYPES.has(file.type.toLowerCase())) {
    return file.type.toLowerCase();
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return '';
}

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read the selected image file.'));
    img.src = objectUrl;
  });
}

export async function processUploadedProductFile(file: File): Promise<UploadedProduct> {
  const mime = inferMimeType(file);
  if (!ACCEPTED_TYPES.has(mime)) {
    throw new Error('Please upload a JPG, PNG, or WebP product image.');
  }

  if (file.size === 0) {
    throw new Error('The selected file is empty.');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('File is too large (max 20 MB). Please choose a smaller image.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const naturalWidth = img.naturalWidth || img.width;
    const naturalHeight = img.naturalHeight || img.height;

    if (!naturalWidth || !naturalHeight) {
      throw new Error('Image dimensions could not be determined.');
    }

    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(naturalWidth, naturalHeight));
    const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable for image resizing.');
    }

    // Fill transparent PNG/WebP areas with clean white before encoding JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    const base64Marker = 'base64,';
    const markerIndex = dataUrl.indexOf(base64Marker);
    if (markerIndex === -1) {
      throw new Error('Failed to encode resized JPEG image.');
    }

    const imageBase64 = dataUrl.slice(markerIndex + base64Marker.length);
    const compressedBytes = Math.floor((imageBase64.length * 3) / 4);

    if (compressedBytes > 4.2 * 1024 * 1024) {
      throw new Error('Compressed image still exceeds upload limits. Please try a smaller photo.');
    }

    return {
      fileName: file.name,
      previewUrl: dataUrl,
      imageBase64,
      mimeType: 'image/jpeg',
      width: targetWidth,
      height: targetHeight,
      compressedBytes,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatKilobytes(bytes: number): string {
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} KB`;
}

export function downloadBase64Image(base64: string, mimeType: string, baseFileName: string): void {
  const byteString = atob(base64);
  const bytes = new Uint8Array(byteString.length);
  for (let i = 0; i < byteString.length; i += 1) {
    bytes[i] = byteString.charCodeAt(i);
  }

  const blob = new Blob([bytes], { type: mimeType || 'image/png' });
  const url = URL.createObjectURL(blob);

  const ext =
    mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/webp' ? 'webp' : 'png';
  const safeBase = baseFileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();

  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeBase || 'product-photo'}.${ext}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
