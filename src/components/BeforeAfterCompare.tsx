import { useCallback, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import type { AspectRatioId } from '../types/studio';

interface BeforeAfterCompareProps {
  beforeUrl: string;
  afterUrl: string;
  aspectRatio: AspectRatioId;
  productName?: string;
}

type ViewMode = 'split' | 'after' | 'before';

export function BeforeAfterCompare({
  beforeUrl,
  afterUrl,
  aspectRatio,
  productName,
}: BeforeAfterCompareProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isPointerDragging = useRef(false);

  const aspectClass =
    aspectRatio === '4:5'
      ? 'aspect-[4/5] max-h-[540px]'
      : aspectRatio === '16:9'
        ? 'aspect-video max-h-[460px]'
        : 'aspect-square max-h-[520px]';

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.min(98, Math.max(2, Math.round(pct))));
  }, []);

  const labelTarget = productName ? productName : 'product';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Result comparison mode"
          className="inline-flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-lg border border-[#E6E2DA]"
        >
          {(
            [
              { id: 'split', label: 'Before / After' },
              { id: 'after', label: 'Result Only' },
              { id: 'before', label: 'Original Only' },
            ] as const
          ).map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewMode(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#1F4E46] ${
                  active
                    ? 'bg-white text-[#1A1917] shadow-xs'
                    : 'text-[#5C5852] hover:text-[#1A1917]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {viewMode === 'split' && (
          <span className="text-xs text-[#6B665F] tabular-nums">
            Drag divider to compare ({splitPercent}% original)
          </span>
        )}
      </div>

      <div
        ref={containerRef}
        onPointerDown={(e) => {
          if (viewMode !== 'split') return;
          isPointerDragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!isPointerDragging.current || viewMode !== 'split') return;
          updateFromClientX(e.clientX);
        }}
        onPointerUp={() => {
          isPointerDragging.current = false;
        }}
        onPointerCancel={() => {
          isPointerDragging.current = false;
        }}
        className={`relative w-full mx-auto overflow-hidden rounded-xl border border-[#E6E2DA] bg-[#F5F3EE] select-none ${aspectClass} ${
          viewMode === 'split' ? 'cursor-ew-resize touch-none' : ''
        }`}
      >
        {viewMode === 'before' && (
          <img
            src={beforeUrl}
            alt={`Original uploaded ${labelTarget}`}
            className="w-full h-full object-contain"
          />
        )}

        {viewMode === 'after' && (
          <img
            src={afterUrl}
            alt={`Generated studio ${labelTarget}`}
            className="w-full h-full object-contain"
          />
        )}

        {viewMode === 'split' && (
          <>
            {/* Generated Result (Right / Full Base Layer) */}
            <img
              src={afterUrl}
              alt={`Generated studio ${labelTarget}`}
              draggable={false}
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
            />

            {/* Original Upload (Left Clipped Layer) */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
            >
              <img
                src={beforeUrl}
                alt={`Original uploaded ${labelTarget}`}
                draggable={false}
                className="w-full h-full object-contain bg-[#F5F3EE]"
              />
            </div>

            {/* Vertical Divider Handle */}
            <div
              aria-hidden="true"
              className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(26,25,23,0.2)] pointer-events-none"
              style={{ left: `${splitPercent}%` }}
            >
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white border border-[#D4CFC5] shadow-md flex items-center justify-center text-[#1A1917]">
                <MoveHorizontal className="w-4 h-4" />
              </div>
            </div>

            {/* Corner Labels */}
            <span className="absolute top-3 left-3 px-2 py-1 rounded bg-[#1A1917]/75 text-white text-[11px] font-medium pointer-events-none">
              Before
            </span>
            <span className="absolute top-3 right-3 px-2 py-1 rounded bg-[#1F4E46]/85 text-white text-[11px] font-medium pointer-events-none">
              After
            </span>

            {/* Keyboard-accessible range control */}
            <input
              type="range"
              min={2}
              max={98}
              value={splitPercent}
              onChange={(e) => setSplitPercent(Number(e.target.value))}
              aria-label="Slide to compare before and after product photos"
              className="sr-only"
            />
          </>
        )}
      </div>
    </div>
  );
}
