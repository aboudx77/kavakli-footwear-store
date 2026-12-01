'use client';

import { useI18n } from '@/lib/i18n/context';
import type { EuShoeSize, ProductFilters } from '@/types/catalog';

export interface ColorOption {
  readonly colorTr: string;
  readonly colorEn: string;
  readonly colorCode: string;
}

interface FilterControlsProps {
  readonly availableSizes: readonly EuShoeSize[];
  readonly availableColors: readonly ColorOption[];
  readonly activeFilters: ProductFilters;
  readonly onUpdateFilter: (patch: Partial<{
    beden: string | null;
    renk: string | null;
    stok: string | null;
    minFiyat: string | null;
    maxFiyat: string | null;
  }>) => void;
  readonly onReset: () => void;
}

export function FilterControls({
  availableSizes,
  availableColors,
  activeFilters,
  onUpdateFilter,
  onReset,
}: FilterControlsProps) {
  const { locale, dict } = useI18n();

  const priceBuckets = [
    {
      id: 'under-1000',
      label: locale === 'en' ? 'Under 1,000 ₺' : '1.000 ₺ Altı',
      min: undefined,
      max: 1000,
    },
    {
      id: '1000-3200',
      label: locale === 'en' ? '1,000 – 3,200 ₺' : '1.000 – 3.200 ₺',
      min: 1000,
      max: 3200,
    },
    {
      id: 'over-3200',
      label: locale === 'en' ? '3,200 ₺ & Above' : '3.200 ₺ ve Üzeri',
      min: 3200,
      max: undefined,
    },
  ];

  return (
    <div className="space-y-7">
      {/* In-Stock Toggle */}
      <div className="pb-5 border-b border-[var(--border-hairline)]">
        <label className="flex items-center justify-between gap-3 min-h-[40px] cursor-pointer">
          <span className="text-sm font-medium text-ink">
            {dict.plp.inStockOnly}
          </span>
          <input
            type="checkbox"
            checked={Boolean(activeFilters.inStockOnly)}
            onChange={(e) =>
              onUpdateFilter({ stok: e.target.checked ? '1' : null })
            }
            className="w-4 h-4 accent-[#1A1918] cursor-pointer"
          />
        </label>
      </div>

      {/* EU Shoe Size Pills */}
      <div className="pb-6 border-b border-[var(--border-hairline)]">
        <h3 className="text-xs font-medium uppercase tracking-[0.08em] text-muted mb-3">
          {dict.plp.sizeLabel}
        </h3>
        <div className="grid grid-cols-4 gap-1.5">
          {availableSizes.map((size) => {
            const isSelected = activeFilters.size === size;
            return (
              <button
                key={size}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  onUpdateFilter({ beden: isSelected ? null : size })
                }
                className={`min-h-[44px] lg:min-h-[40px] text-xs font-medium rounded-full border tabular-nums transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-[#181816] text-[#FAF9F6] border-[#181816]'
                    : 'bg-canvas text-ink border-[#E6E2DA] hover:border-ink'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* Color Swatch List */}
      <div className="pb-6 border-b border-[var(--border-hairline)]">
        <h3 className="text-xs font-medium uppercase tracking-[0.08em] text-muted mb-3">
          {dict.plp.colorLabel}
        </h3>
        <div className="space-y-1">
          {availableColors.map((color) => {
            const label = locale === 'en' ? color.colorEn : color.colorTr;
            const isSelected =
              activeFilters.color === color.colorTr ||
              activeFilters.color === color.colorEn;

            return (
              <button
                key={color.colorTr}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  onUpdateFilter({ renk: isSelected ? null : color.colorTr })
                }
                className={`w-full min-h-[44px] lg:min-h-[38px] px-3 flex items-center gap-2.5 rounded-full text-left text-sm font-medium transition-[background-color,color] duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-sand text-ink'
                    : 'text-secondary hover:bg-sand/60 hover:text-ink'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: color.colorCode }}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Tiers */}
      <div className="pb-4">
        <h3 className="text-xs font-medium uppercase tracking-[0.08em] text-muted mb-3">
          {locale === 'en' ? 'Price Range' : 'Fiyat Aralığı'}
        </h3>
        <div className="space-y-1.5">
          {priceBuckets.map((bucket) => {
            const isSelected =
              activeFilters.minPrice === bucket.min &&
              activeFilters.maxPrice === bucket.max;
            return (
              <button
                key={bucket.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  onUpdateFilter({
                    minFiyat: isSelected
                      ? null
                      : bucket.min !== undefined
                      ? String(bucket.min)
                      : null,
                    maxFiyat: isSelected
                      ? null
                      : bucket.max !== undefined
                      ? String(bucket.max)
                      : null,
                  })
                }
                className={`w-full min-h-[44px] lg:min-h-[38px] px-3 flex items-center rounded-full text-left text-sm font-medium tabular-nums transition-[background-color,color] duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-sand text-ink'
                    : 'text-secondary hover:bg-sand/60 hover:text-ink'
                }`}
              >
                {bucket.label}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={onReset}
        className="w-full min-h-[44px] border border-[#E6E2DA] bg-sand/50 rounded-full text-xs font-medium text-ink hover:border-ink hover:bg-sand transition-colors duration-150 cursor-pointer"
      >
        {dict.plp.resetCta}
      </button>
    </div>
  );
}
