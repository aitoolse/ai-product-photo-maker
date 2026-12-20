import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ASPECT_RATIOS,
  SCENE_PRESETS,
  type AspectRatioId,
  type GeneratedResult,
  type PresetId,
  type UploadedProduct,
} from '../types/studio';
import {
  downloadBase64Image,
  formatKilobytes,
  processUploadedProductFile,
} from '../utils/imageProcessor';
import { BeforeAfterCompare } from './BeforeAfterCompare';

const SCENE_QUERY_MAP: Record<string, PresetId> = {
  studio: 'studio',
  lifestyle: 'lifestyle',
  marble: 'marble',
  nature: 'nature',
};

const ASPECT_QUERY_MAP: Record<string, AspectRatioId> = {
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

export function ProductPhotoTool() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploaded, setUploaded] = useState<UploadedProduct | null>(null);
  const [preset, setPreset] = useState<PresetId>('studio');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioId>('1:1');
  const [productName, setProductName] = useState<string>('');
  const [details, setDetails] = useState<string>('');

  const [isDragging, setIsDragging] = useState(false);
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedResult | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sceneParam = params.get('scene')?.trim().toLowerCase();
    if (sceneParam && SCENE_QUERY_MAP[sceneParam]) {
      setPreset(SCENE_QUERY_MAP[sceneParam]);
    }

    const aspectParam = params.get('aspect')?.trim().toLowerCase().replace(/\s+/g, ' ');
    if (aspectParam && ASPECT_QUERY_MAP[aspectParam]) {
      setAspectRatio(ASPECT_QUERY_MAP[aspectParam]);
    }

    const productParam = params.get('product');
    if (productParam) {
      setProductName(productParam.trim().slice(0, 80));
    }

    const detailsParam = params.get('details');
    if (detailsParam) {
      setDetails(detailsParam.trim().slice(0, 240));
    }
  }, []);

  const activePresetMeta = SCENE_PRESETS.find((p) => p.id === preset) ?? SCENE_PRESETS[0];
  const activeRatioMeta = ASPECT_RATIOS.find((r) => r.id === aspectRatio) ?? ASPECT_RATIOS[0];

  async function handleFileSelection(file: File | undefined) {
    if (!file) return;
    setErrorMessage(null);
    setIsProcessingUpload(true);

    try {
      const processed = await processUploadedProductFile(file);
      setUploaded(processed);
      setResult(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to process the selected image.'
      );
    } finally {
      setIsProcessingUpload(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function handleRemoveUpload() {
    setUploaded(null);
    setResult(null);
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleGenerate() {
    if (!uploaded || isGenerating) return;

    setErrorMessage(null);
    setIsGenerating(true);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageBase64: uploaded.imageBase64,
          mimeType: uploaded.mimeType,
          preset,
          aspectRatio,
          productName: productName.trim(),
          details: details.trim(),
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      let payload: { imageBase64?: string; mimeType?: string; error?: string } | null = null;

      if (contentType.includes('application/json')) {
        payload = await response.json().catch(() => null);
      } else {
        const text = await response.text().catch(() => '');
        if (!response.ok) {
          throw new Error(text || `Server returned HTTP ${response.status}.`);
        }
      }

      if (!response.ok) {
        throw new Error(
          payload?.error || `Generation failed with HTTP ${response.status}.`
        );
      }

      if (!payload?.imageBase64) {
        throw new Error('The server responded without a generated image.');
      }

      const outMime = payload.mimeType || 'image/png';
      const dataUrl = `data:${outMime};base64,${payload.imageBase64}`;

      setResult({
        imageBase64: payload.imageBase64,
        mimeType: outMime,
        dataUrl,
        preset,
        aspectRatio,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Failed to generate product photo. Please try again.'
      );
    } finally {
      setIsGenerating(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const baseName = productName.trim()
      ? `${productName.trim()}-${result.preset}`
      : `product-photo-${result.preset}-${result.aspectRatio.replace(':', 'x')}`;
    downloadBase64Image(result.imageBase64, result.mimeType, baseName);
  }

  return (
    <section aria-labelledby="tool-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 sm:pt-9 pb-12">
      {/* Tool-First Heading Directly Below Header */}
      <div className="max-w-3xl mb-6 sm:mb-8">
        <h1
          id="tool-heading"
          className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1A1917] balance-text"
        >
          AI Product Photo Maker
        </h1>
        <p className="mt-2 text-base text-[#524E48] leading-relaxed">
          Upload one product photo to generate clean studio, lifestyle, marble, or outdoor natural shots while preserving your product&apos;s exact shape, label text, and true colour.
        </p>
      </div>

      {/* Main Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Column: Upload & Configuration Controls */}
        <div className="lg:col-span-5 bg-white border border-[#E6E2DA] rounded-2xl p-5 sm:p-6 flex flex-col gap-6">
          {/* 1. Product Image Upload */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="product-file-input"
                className="text-sm font-semibold text-[#1A1917]"
              >
                1. Product Photo
              </label>
              <span className="text-xs text-[#6B665F]">JPG, PNG, or WebP</span>
            </div>

            <input
              ref={fileInputRef}
              id="product-file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => handleFileSelection(e.target.files?.[0])}
            />

            {!uploaded ? (
              <div
                role="button"
                tabIndex={0}
                aria-label="Upload product photo by clicking or dragging a file here"
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFileSelection(e.dataTransfer.files?.[0]);
                }}
                className={`border-2 border-dashed rounded-xl px-5 py-8 text-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4E46] ${
                  isDragging
                    ? 'border-[#1F4E46] bg-[#1F4E46]/5'
                    : 'border-[#D8D3C8] bg-[#FAF9F6] hover:border-[#A8A295] hover:bg-[#F5F3EE]'
                }`}
              >
                <div className="mx-auto w-11 h-11 rounded-xl bg-white border border-[#E6E2DA] flex items-center justify-center text-[#1F4E46] mb-3">
                  {isProcessingUpload ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Upload className="w-5 h-5" />
                  )}
                </div>
                <p className="text-sm font-medium text-[#1A1917]">
                  {isProcessingUpload
                    ? 'Preparing product photo...'
                    : 'Drop your product photo here, or click to browse'}
                </p>
                <p className="mt-1 text-xs text-[#6B665F]">
                  Automatically optimized to max 1024px JPEG for fast upload
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-3 flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-lg border border-[#E6E2DA] bg-white overflow-hidden shrink-0">
                  <img
                    src={uploaded.previewUrl}
                    alt={`Uploaded ${uploaded.fileName}`}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#1A1917] truncate">
                    {uploaded.fileName}
                  </p>
                  <p className="text-xs text-[#6B665F] mt-0.5 tabular-nums">
                    {uploaded.width} × {uploaded.height}px · {formatKilobytes(uploaded.compressedBytes)}
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isGenerating}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F4E46] hover:underline disabled:opacity-50"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveUpload}
                      disabled={isGenerating}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A322E] hover:underline disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. Scene Preset Cards (Exactly 4) */}
          <div>
            <span className="block text-sm font-semibold text-[#1A1917] mb-2">
              2. Scene Preset
            </span>
            <div
              role="radiogroup"
              aria-label="Scene preset"
              className="grid grid-cols-2 gap-3"
            >
              {SCENE_PRESETS.map((item) => {
                const selected = preset === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setPreset(item.id)}
                    className={`group text-left rounded-xl border p-2.5 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4E46] ${
                      selected
                        ? 'border-[#1F4E46] bg-[#FAF9F6] ring-1 ring-[#1F4E46]'
                        : 'border-[#E6E2DA] bg-white hover:border-[#C5BFB2]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#F2EFE9] mb-2">
                      <img
                        src={item.previewImage}
                        alt={`${item.label} backdrop preview`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {selected && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#1F4E46] text-white flex items-center justify-center shadow-xs"
                        >
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <div className="font-display text-sm font-semibold text-[#1A1917]">
                      {item.label}
                    </div>
                    <p className="text-xs text-[#5C5852] leading-snug mt-0.5 line-clamp-2">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Aspect Ratio */}
          <div>
            <span className="block text-sm font-semibold text-[#1A1917] mb-2">
              3. Aspect Ratio
            </span>
            <div
              role="radiogroup"
              aria-label="Output aspect ratio"
              className="grid grid-cols-3 gap-2.5"
            >
              {ASPECT_RATIOS.map((ratio) => {
                const selected = aspectRatio === ratio.id;
                return (
                  <button
                    key={ratio.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setAspectRatio(ratio.id)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4E46] ${
                      selected
                        ? 'border-[#1F4E46] bg-[#FAF9F6] ring-1 ring-[#1F4E46]'
                        : 'border-[#E6E2DA] bg-white hover:border-[#C5BFB2]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#1A1917] whitespace-nowrap">
                      {ratio.label}
                    </div>
                    <div className="font-mono text-[11px] text-[#6B665F] mt-0.5 tabular-nums whitespace-nowrap">
                      {ratio.dimensions}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Optional Product Name & Extra Scene Details */}
          <div className="flex flex-col gap-3.5">
            <div>
              <label
                htmlFor="product-name-input"
                className="block text-sm font-semibold text-[#1A1917] mb-1.5"
              >
                Product Name <span className="font-normal text-[#6B665F]">(optional)</span>
              </label>
              <input
                id="product-name-input"
                type="text"
                maxLength={80}
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g., Amber glass facial serum bottle"
                className="w-full rounded-xl border border-[#DDD8CE] bg-white px-3.5 py-2.5 text-sm text-[#1A1917] placeholder:text-[#8E8980] focus:border-[#1F4E46] focus:outline-none focus:ring-1 focus:ring-[#1F4E46]"
              />
            </div>

            <div>
              <label
                htmlFor="scene-details-input"
                className="block text-sm font-semibold text-[#1A1917] mb-1.5"
              >
                Extra Scene Details <span className="font-normal text-[#6B665F]">(optional)</span>
              </label>
              <textarea
                id="scene-details-input"
                rows={2}
                maxLength={240}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="e.g., Soft morning sunlight from the left, subtle stone shadow"
                className="w-full rounded-xl border border-[#DDD8CE] bg-white px-3.5 py-2.5 text-sm text-[#1A1917] placeholder:text-[#8E8980] focus:border-[#1F4E46] focus:outline-none focus:ring-1 focus:ring-[#1F4E46] resize-none"
              />
            </div>
          </div>

          {/* Primary Generate Button */}
          <button
            type="button"
            onClick={handleGenerate}
            disabled={!uploaded || isGenerating || isProcessingUpload}
            className="w-full min-h-12 px-6 py-3 rounded-xl bg-[#1F4E46] hover:bg-[#173B35] active:bg-[#122F2A] text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4E46]"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating {activePresetMeta.label} Photo...</span>
              </>
            ) : (
              <span>Generate Product Photo</span>
            )}
          </button>
        </div>

        {/* Right Column: Live Stage, Honest Errors, Before/After & Download */}
        <div className="lg:col-span-7 bg-white border border-[#E6E2DA] rounded-2xl p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE5] pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#1A1917]">
                Studio Output Preview
              </h2>
              <p className="text-xs text-[#6B665F] mt-0.5 tabular-nums">
                {activePresetMeta.label} scene · {activeRatioMeta.label} ({activeRatioMeta.dimensions})
              </p>
            </div>

            {result && (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={isGenerating || !uploaded}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#D8D3C8] bg-white hover:bg-[#FAF9F6] text-xs font-semibold text-[#1A1917] whitespace-nowrap shrink-0 disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-[#1F4E46]"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                  Regenerate
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={isGenerating}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1F4E46] hover:bg-[#173B35] text-xs font-semibold text-white whitespace-nowrap shrink-0 disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-[#1F4E46]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Result
                </button>
              </div>
            )}
          </div>

          {/* Honest Server / Validation Error Alert */}
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-[#DFB9B5] bg-[#FDF4F3] px-4 py-3.5 flex items-start gap-3 text-[#7A2720]"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-sm leading-relaxed">
                <p className="font-semibold">Generation could not be completed</p>
                <p className="mt-0.5 text-[#5E221D]">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Stage States */}
          {!uploaded && !result && (
            <div className="rounded-xl border border-[#ECE8E0] bg-[#FAF9F6] min-h-[380px] sm:min-h-[440px] flex flex-col items-center justify-center text-center px-6 py-12">
              <div className="w-14 h-14 rounded-2xl bg-white border border-[#E6E2DA] flex items-center justify-center text-[#5C5852] mb-4">
                <ImagePlus className="w-6 h-6" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#1A1917]">
                Your polished product photo will appear here
              </h3>
              <p className="mt-2 text-sm text-[#5C5852] max-w-md leading-relaxed">
                Upload a clear photo of your product on the left, choose one of the four scenes, and generate a clean commercial image ready for your store listing.
              </p>
            </div>
          )}

          {uploaded && !result && (
            <div className="relative rounded-xl border border-[#E6E2DA] bg-[#F5F3EE] min-h-[380px] sm:min-h-[440px] flex items-center justify-center overflow-hidden p-4">
              <img
                src={uploaded.previewUrl}
                alt={`Original ${productName || uploaded.fileName}`}
                className={`max-h-[440px] w-auto object-contain rounded-lg transition-opacity duration-200 ${
                  isGenerating ? 'opacity-40' : 'opacity-100'
                }`}
              />

              {isGenerating && (
                <div
                  aria-live="polite"
                  className="absolute inset-0 bg-[#FAF9F6]/75 backdrop-blur-[2px] flex flex-col items-center justify-center px-6 text-center"
                >
                  <Loader2 className="w-8 h-8 text-[#1F4E46] animate-spin mb-3" />
                  <p className="font-display text-sm font-semibold text-[#1A1917]">
                    Rendering your {activePresetMeta.label.toLowerCase()} scene...
                  </p>
                  <p className="text-xs text-[#5C5852] mt-1 max-w-xs">
                    Preserving product geometry, label details, and true natural colours.
                  </p>
                </div>
              )}
            </div>
          )}

          {uploaded && result && (
            <div className="relative">
              <BeforeAfterCompare
                beforeUrl={uploaded.previewUrl}
                afterUrl={result.dataUrl}
                aspectRatio={result.aspectRatio}
                productName={productName.trim() || undefined}
              />

              {isGenerating && (
                <div
                  aria-live="polite"
                  className="absolute inset-0 rounded-xl bg-[#FAF9F6]/80 backdrop-blur-[2px] flex flex-col items-center justify-center px-6 text-center z-10"
                >
                  <Loader2 className="w-8 h-8 text-[#1F4E46] animate-spin mb-3" />
                  <p className="font-display text-sm font-semibold text-[#1A1917]">
                    Regenerating {activePresetMeta.label.toLowerCase()} scene...
                  </p>
                </div>
              )}
            </div>
          )}

          <p className="text-xs text-[#6B665F] leading-relaxed">
            Tip: Compare the Before / After slider closely to verify label lettering and true surface colours before downloading for your listing.
          </p>
        </div>
      </div>
    </section>
  );
}
