'use client';

import { SlidersHorizontal, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useState } from 'react';
import { useOverlayDialog } from '@/lib/hooks/useOverlayDialog';
import { useI18n } from '@/lib/i18n/context';
import { getLocalizedCategoryName } from '@/lib/utils/catalog-helpers';
import { normalizeTurkishSearch } from '@/lib/utils/turkish';
import type {
  Category,
  EuShoeSize,
  ProductFilters,
  ProductWithVariants,
} from '@/types/catalog';
import { FilterControls, type ColorOption } from './FilterControls';
import { ProductCard } from './ProductCard';

interface PlpShellProps {
  readonly category: Category | null;
  readonly products: readonly ProductWithVariants[];
  readonly availableSizes: readonly EuShoeSize[];
  readonly availableColors: readonly ColorOption[];
  readonly activeFilters: ProductFilters;
}

export function PlpShell({
  category,
  products,
  availableSizes,
  availableColors,
  activeFilters,
}: PlpShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { locale, dict } = useI18n();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useOverlayDialog(isDrawerOpen, () => setIsDrawerOpen(false));

  const updateQuery = useCallback(
    (
      patch: Partial<{
        beden: string | null;
        renk: string | null;
        stok: string | null;
        minFiyat: string | null;
        maxFiyat: string | null;
        sirala: string | null;
      }>
    ) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === undefined || value === '') {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      const queryString = params.toString();
      router.push(queryString ? `${pathname}?${queryString}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams]
  );

  const resetAllFilters = useCallback(() => {
    router.push(pathname, { scroll: false });
    setIsDrawerOpen(false);
  }, [pathname, router]);

  const pageTitle = category
    ? getLocalizedCategoryName(category, locale)
    : dict.nav.allProducts;

  const activeChips: Array<{ key: string; label: string; clear: () => void }> =
    [];
  if (activeFilters.size) {
    activeChips.push({
      key: 'size',
      label: `EU ${activeFilters.size}`,
      clear: () => updateQuery({ beden: null }),
    });
  }
  if (activeFilters.color) {
    const normalizedFilterColor = normalizeTurkishSearch(activeFilters.color);
    const matched = availableColors.find(
      (c) =>
        normalizeTurkishSearch(c.colorTr) === normalizedFilterColor ||
        normalizeTurkishSearch(c.colorEn) === normalizedFilterColor
    );
    activeChips.push({
      key: 'color',
      label: matched
        ? locale === 'en'
          ? matched.colorEn
          : matched.colorTr
        : activeFilters.color,
      clear: () => updateQuery({ renk: null }),
    });
  }
  if (activeFilters.inStockOnly) {
    activeChips.push({
      key: 'stock',
      label: dict.plp.inStockOnly,
      clear: () => updateQuery({ stok: null }),
    });
  }
  if (activeFilters.minPrice || activeFilters.maxPrice) {
    activeChips.push({
      key: 'price',
      label: `${activeFilters.minPrice ?? 0}–${activeFilters.maxPrice ?? '∞'} ₺`,
      clear: () => updateQuery({ minFiyat: null, maxFiyat: null }),
    });
  }

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-10 md:py-14">
      {/* Page Header & Sort Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <h1 className="font-display text-[34px] md:text-[44px] font-medium text-ink leading-[1.1] tracking-[-0.02em]">
            {pageTitle}
          </h1>
          <p className="text-sm text-secondary mt-1.5 tabular-nums">
            {products.length} {dict.plp.resultsCount}
          </p>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-3">
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="lg:hidden min-h-[44px] px-4 inline-flex items-center gap-2 border border-[#E6E2DA] bg-sand/60 rounded-full text-sm font-medium text-ink hover:border-ink transition-colors duration-150 cursor-pointer"
          >
            <SlidersHorizontal size={16} strokeWidth={1.5} />
            <span>{dict.plp.filtersTitle}</span>
            {activeChips.length > 0 && (
              <span className="text-xs text-cognac tabular-nums">
                ({activeChips.length})
              </span>
            )}
          </button>

          <label className="inline-flex items-center gap-2 text-sm text-secondary">
            <span className="sr-only">{dict.plp.sortLabel}</span>
            <select
              aria-label={dict.plp.sortLabel}
              value={activeFilters.sort ?? 'recommended'}
              onChange={(e) => updateQuery({ sirala: e.target.value })}
              className="min-h-[44px] px-4 bg-canvas border border-[#E6E2DA] rounded-full text-base md:text-sm text-ink focus:outline-none focus:border-ink cursor-pointer"
            >
              <option value="recommended">{dict.plp.sortRecommended}</option>
              <option value="price_asc">{dict.plp.sortPriceAsc}</option>
              <option value="price_desc">{dict.plp.sortPriceDesc}</option>
              <option value="newest">{dict.plp.sortNewest}</option>
            </select>
          </label>
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-5">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.clear}
              className="min-h-[44px] md:min-h-[34px] px-3.5 inline-flex items-center gap-1.5 bg-sand border border-[#E6E2DA] rounded-full text-xs font-medium text-ink tabular-nums hover:border-ink transition-colors duration-150 cursor-pointer"
            >
              <span>{chip.label}</span>
              <X size={13} strokeWidth={1.5} />
            </button>
          ))}
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs text-muted hover:text-ink underline underline-offset-4 ml-2 cursor-pointer"
          >
            {dict.plp.clearFilters}
          </button>
        </div>
      )}

      {/* Main Split: Desktop Sidebar + Grid */}
      <div className="mt-8 flex items-start gap-10 lg:gap-12">
        <aside className="hidden lg:block w-60 shrink-0 sticky top-32">
          <FilterControls
            availableSizes={availableSizes}
            availableColors={availableColors}
            activeFilters={activeFilters}
            onUpdateFilter={updateQuery}
            onReset={resetAllFilters}
          />
        </aside>

        <div className="flex-1 min-w-0">
          {products.length === 0 ? (
            <div className="py-16 px-6 bg-sand border border-[#E6E2DA] rounded-3xl text-center">
              <h2 className="font-display text-2xl font-medium text-ink">
                {dict.plp.emptyTitle}
              </h2>
              <p className="text-sm text-secondary mt-2 max-w-md mx-auto">
                {dict.plp.emptyDesc}
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-6 h-11 px-7 bg-[#181816] text-[#FAF9F6] text-sm font-medium rounded-full hover:bg-[#9A5B2C] transition-colors duration-150 cursor-pointer"
              >
                {dict.plp.resetCta}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-5 gap-y-10 lg:gap-x-8 lg:gap-y-12">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slide-Over Filter Drawer */}
      <div
        inert={!isDrawerOpen}
        aria-hidden={!isDrawerOpen}
        role="dialog"
        aria-modal="true"
        aria-label={dict.plp.filtersTitle}
        className={`fixed inset-0 z-[var(--z-drawer)] transition-opacity duration-200 ${
          isDrawerOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          onClick={() => setIsDrawerOpen(false)}
          className="absolute inset-0 bg-[#1A1918]/35 backdrop-blur-[2px]"
        />
        <aside
          className={`fixed top-0 left-0 h-full w-[min(88vw,360px)] bg-canvas border-r border-[var(--border-hairline)] flex flex-col transition-transform duration-280 ease-[var(--ease-enter)] ${
            isDrawerOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)]">
            <h2 className="font-display text-2xl font-medium text-ink">
              {dict.plp.filtersTitle}
            </h2>
            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              aria-label={dict.cart.close}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-ink cursor-pointer"
            >
              <X size={20} strokeWidth={1.5} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-5">
            <FilterControls
              availableSizes={availableSizes}
              availableColors={availableColors}
              activeFilters={activeFilters}
              onUpdateFilter={updateQuery}
              onReset={resetAllFilters}
            />
          </div>
          <div className="p-4 border-t border-[#E6E2DA] bg-sand">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              className="w-full h-11 bg-[#181816] text-[#FAF9F6] text-sm font-medium rounded-full cursor-pointer"
            >
              {dict.plp.applyFilters} ({products.length})
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
