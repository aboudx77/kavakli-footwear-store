"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ProductGalleryProps {
  images: readonly string[];
  productName: string;
  colorName: string;
  badgeLabel?: string | null;
  previousLabel?: string;
  nextLabel?: string;
}

export function ProductGallery({
  images,
  productName,
  colorName,
  badgeLabel,
  previousLabel = "Previous image",
  nextLabel = "Next image",
}: ProductGalleryProps) {
  const safeImages =
    images.length > 0 ? images : ["/images/products/oxford-cognac-1.webp"];
  const [activeIndex, setActiveIndex] = useState(0);
  const mobileCarouselRef = useRef<HTMLDivElement | null>(null);

  const clampedIndex = Math.min(activeIndex, safeImages.length - 1);
  const activeImage = safeImages[clampedIndex] ?? safeImages[0];
  const hasMultiple = safeImages.length > 1;

  const goToIndex = useCallback(
    (index: number) => {
      const normalized = (index + safeImages.length) % safeImages.length;
      setActiveIndex(normalized);
      const container = mobileCarouselRef.current;
      if (container && container.clientWidth > 0) {
        container.scrollTo({
          left: normalized * container.clientWidth,
          behavior: "smooth",
        });
      }
    },
    [safeImages.length],
  );

  const handleMobileScroll = () => {
    const container = mobileCarouselRef.current;
    if (!container || container.clientWidth <= 0) return;
    const nextIdx = Math.round(container.scrollLeft / container.clientWidth);
    if (nextIdx >= 0 && nextIdx < safeImages.length && nextIdx !== clampedIndex) {
      setActiveIndex(nextIdx);
    }
  };

  return (
    <div className="w-full">
      {/* Desktop Gallery: Vertical Thumbnails + 4:5 Main Frame */}
      <div
        className={
          hasMultiple
            ? "hidden md:grid md:grid-cols-[76px_minmax(0,1fr)] md:gap-4"
            : "hidden md:block"
        }
      >
        {hasMultiple ? (
          <div
            className="flex flex-col gap-3"
            role="tablist"
            aria-label={`${productName} ${colorName}`}
          >
            {safeImages.map((src, idx) => {
              const isSelected = idx === clampedIndex;
              return (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`${productName} - ${colorName} (${idx + 1}/${safeImages.length})`}
                  onClick={() => setActiveIndex(idx)}
                  className={`relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#F2EFE9] border transition-[border-color,opacity] duration-150 cursor-pointer ${
                    isSelected
                      ? "border-[#181816] opacity-100"
                      : "border-[#E6E2DA]/70 hover:border-[#181816]/40 opacity-75 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={src}
                    alt={`${productName} - ${colorName} (${idx + 1})`}
                    fill
                    sizes="76px"
                    className="object-cover"
                  />
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="group relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[#E6E2DA]/70 bg-[#F2EFE9]">
          <Image
            key={activeImage}
            src={activeImage}
            alt={`${productName} - ${colorName}`}
            fill
            sizes="(min-width: 1024px) 46vw, 90vw"
            priority
            className="object-cover animate-crossfade-in"
          />

          {badgeLabel ? (
            <span className="pointer-events-none absolute top-4 left-4 rounded-full border border-[#E6E2DA] bg-[#FAF9F6]/92 backdrop-blur-sm px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[#854D22] tabular-nums">
              {badgeLabel}
            </span>
          ) : null}

          {hasMultiple ? (
            <>
              <button
                type="button"
                aria-label={previousLabel}
                onClick={() => goToIndex(clampedIndex - 1)}
                className="absolute top-1/2 left-3 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border border-[#E6E2DA] bg-[#FAF9F6]/90 backdrop-blur-sm text-[#181816] opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#FAF9F6] active:scale-[0.96] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={nextLabel}
                onClick={() => goToIndex(clampedIndex + 1)}
                className="absolute top-1/2 right-3 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border border-[#E6E2DA] bg-[#FAF9F6]/90 backdrop-blur-sm text-[#181816] opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#FAF9F6] active:scale-[0.96] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* Mobile Gallery: Horizontal Snap Carousel + Indicator Dots */}
      <div className="md:hidden">
        <div className="relative overflow-hidden rounded-2xl border border-[#E6E2DA]/70">
          <div
            ref={mobileCarouselRef}
            onScroll={handleMobileScroll}
            className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {safeImages.map((src, idx) => (
              <div
                key={`mobile-${src}-${idx}`}
                className="relative aspect-[4/5] w-full shrink-0 snap-center overflow-hidden bg-[#F2EFE9]"
              >
                <Image
                  src={src}
                  alt={`${productName} - ${colorName} (${idx + 1}/${safeImages.length})`}
                  fill
                  sizes="100vw"
                  priority={idx === 0}
                  className="object-cover"
                />
              </div>
            ))}
          </div>

          {badgeLabel ? (
            <span className="pointer-events-none absolute top-3.5 left-3.5 rounded-full border border-[#E6E2DA] bg-[#FAF9F6]/92 backdrop-blur-sm px-3 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-[#854D22] tabular-nums">
              {badgeLabel}
            </span>
          ) : null}
        </div>

        {hasMultiple ? (
          <div className="mt-1 flex items-center justify-center gap-1">
            {safeImages.map((_, idx) => {
              const isCurrent = idx === clampedIndex;
              return (
                <button
                  key={`dot-${idx}`}
                  type="button"
                  aria-label={`${idx + 1} / ${safeImages.length}`}
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => goToIndex(idx)}
                  className="inline-flex min-h-[44px] min-w-[28px] items-center justify-center cursor-pointer"
                >
                  <span
                    className={`h-1.5 w-5 rounded-full origin-center transition-[transform,background-color] duration-200 ${
                      isCurrent
                        ? "scale-x-100 bg-[#1A1918]"
                        : "scale-x-[0.3] bg-[#1A1918]/25"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
