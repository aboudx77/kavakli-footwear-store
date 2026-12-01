'use client';

import type { EuShoeSize } from '@/types/catalog';

export interface SizeMatrixVariant {
  id: string;
  size: EuShoeSize;
  stock_quantity: number;
}

interface SizeMatrixProps {
  variants: readonly SizeMatrixVariant[];
  selectedVariantId: string | null;
  onSelect: (variantId: string) => void;
  lowStockPrefix: string;
  lowStockSuffix: string;
  outOfStockLabel: string;
  groupLabel: string;
  hasError?: boolean;
}

export function SizeMatrix({
  variants,
  selectedVariantId,
  onSelect,
  lowStockPrefix,
  lowStockSuffix,
  outOfStockLabel,
  groupLabel,
  hasError = false,
}: SizeMatrixProps) {
  const sortedVariants = [...variants].sort(
    (a, b) => Number(a.size) - Number(b.size)
  );

  return (
    <div
      role="radiogroup"
      aria-label={groupLabel}
      className={`grid grid-cols-4 sm:grid-cols-5 gap-2.5 ${hasError ? "animate-shake" : ""}`}
    >
      {sortedVariants.map((variant) => {
        const isSoldOut = variant.stock_quantity <= 0;
        const isLowStock = !isSoldOut && variant.stock_quantity <= 2;
        const isSelected = selectedVariantId === variant.id;

        return (
          <button
            key={variant.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={isSoldOut}
            title={isSoldOut ? outOfStockLabel : undefined}
            onClick={() => {
              if (!isSoldOut) {
                onSelect(variant.id);
              }
            }}
            className={`relative flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-[background-color,color,border-color,transform] duration-150 ease-[var(--ease-silk)] ${
              isSoldOut
                ? "border-[#E6E2DA] bg-[#F2EFE9]/55 text-[#181816]/30 cursor-not-allowed"
                : isSelected
                  ? "border-[#181816] bg-[#181816] text-[#FAF9F6] active:scale-[0.97] cursor-pointer"
                  : isLowStock
                    ? "border-[#9A5B2C]/60 bg-transparent text-[#181816] hover:border-[#181816] active:scale-[0.97] cursor-pointer"
                    : "border-[#E6E2DA] bg-[#FAF9F6] text-[#181816] hover:border-[#181816] active:scale-[0.97] cursor-pointer"
            }`}
          >
            <span
              className={`tabular-nums text-sm font-medium leading-none ${
                isSoldOut ? "line-through" : ""
              }`}
            >
              {variant.size}
            </span>
            {isLowStock ? (
              <span
                className={`mt-1 text-[10px] font-medium leading-none tracking-[0.02em] ${
                  isSelected ? 'text-[#F2EFE9]/90' : 'text-[#854D22]'
                }`}
              >
                {lowStockPrefix} {variant.stock_quantity} {lowStockSuffix}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
