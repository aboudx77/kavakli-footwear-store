'use client';

import { Check } from 'lucide-react';
import type { EuShoeSize } from '@/types/catalog';

interface MobileStickyBarProps {
  visible: boolean;
  productName: string;
  colorName: string;
  selectedSize: EuShoeSize | null;
  priceLabel: string;
  ctaLabel: string;
  isAddedFeedback: boolean;
  isSoldOut: boolean;
  onAction: () => void;
}

export function MobileStickyBar({
  visible,
  productName,
  colorName,
  selectedSize,
  priceLabel,
  ctaLabel,
  isAddedFeedback,
  isSoldOut,
  onAction,
}: MobileStickyBarProps) {
  return (
    <div
      inert={!visible}
      aria-hidden={!visible}
      className={`md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[#1A1918]/12 bg-[#FAF9F6]/95 backdrop-blur-md px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-300 ease-out ${
        visible
          ? "translate-y-0 pointer-events-auto"
          : "translate-y-full pointer-events-none"
      }`}
    >
      <div className="mx-auto flex max-w-screen-sm items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-[#1A1918]">
            {productName}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#1A1918]/65">
            <span className="truncate">
              {colorName}
              {selectedSize !== null ? ` · EU ${selectedSize}` : ""}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-medium text-[#1A1918]">
              {priceLabel}
            </span>
          </p>
        </div>

        <button
          type="button"
          disabled={isSoldOut}
          onClick={onAction}
          className={`flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full px-5 text-xs uppercase tracking-[0.14em] font-medium transition-[background-color,transform] duration-[180ms] ease-[var(--ease-silk)] ${
            isSoldOut
              ? 'bg-[#181816]/20 text-[#181816]/45 cursor-not-allowed'
              : isAddedFeedback
                ? 'bg-[#15803D] text-white active:scale-[0.97] cursor-pointer'
                : 'bg-[#D4451E] text-white hover:bg-[#B83714] active:scale-[0.97] cursor-pointer'
          }`}
        >
          {isAddedFeedback ? (
            <Check
              className="h-3.5 w-3.5 animate-check-draw"
              strokeWidth={2}
              aria-hidden="true"
            />
          ) : null}
          <span>{ctaLabel}</span>
        </button>
      </div>
    </div>
  );
}
