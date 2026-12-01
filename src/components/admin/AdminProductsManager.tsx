'use client';

import Image from 'next/image';
import { ChevronDown, Search } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import {
  getLocalizedCategoryName,
  getLocalizedProductName,
} from '@/lib/utils/catalog-helpers';
import { formatPrice } from '@/lib/utils/pricing';
import { normalizeTurkishSearch } from '@/lib/utils/turkish';
import type { Category, ProductWithVariants } from '@/types/catalog';
import { ExcelBulkImporter } from './ExcelBulkImporter';

interface AdminProductsManagerProps {
  readonly categories: readonly Category[];
  readonly products: readonly ProductWithVariants[];
}

export function AdminProductsManager({
  categories,
  products,
}: AdminProductsManagerProps) {
  const { locale, dict } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedProductId, setExpandedProductId] = useState<string | null>(
    products[0]?.id ?? null
  );
  const [draftStocks, setDraftStocks] = useState<Record<string, number>>({});
  const [savingVariantId, setSavingVariantId] = useState<string | null>(null);
  const [savedVariantId, setSavedVariantId] = useState<string | null>(null);
  const [liveStocks, setLiveStocks] = useState<Record<string, number>>({});

  const normalizedSearch = normalizeTurkishSearch(searchQuery);
  const filteredProducts = normalizedSearch
    ? products.filter((p) => {
        const hay = normalizeTurkishSearch(
          [
            p.name_tr,
            p.name_en,
            ...p.variants.map((v) => `${v.sku} ${v.color_tr} ${v.color_en}`),
          ].join(' ')
        );
        return hay.includes(normalizedSearch);
      })
    : products;

  const handleSaveVariantStock = async (variantId: string, fallbackQty: number) => {
    const nextQty = draftStocks[variantId] ?? liveStocks[variantId] ?? fallbackQty;
    if (!Number.isInteger(nextQty) || nextQty < 0 || savingVariantId) return;

    setSavingVariantId(variantId);
    setSavedVariantId(null);
    try {
      const res = await fetch('/api/admin/products/stock', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId, stockQuantity: nextQty }),
      });
      if (res.ok) {
        setLiveStocks((prev) => ({ ...prev, [variantId]: nextQty }));
        setSavedVariantId(variantId);
      }
    } finally {
      setSavingVariantId(null);
    }
  };

  return (
    <div className="space-y-8">
      <header className="pb-5 border-b border-[var(--border-hairline)]">
        <p className="text-xs uppercase tracking-[0.12em] text-cognac font-medium">
          {dict.brand.name}
        </p>
        <h1 className="font-display text-3xl md:text-4xl font-medium text-ink mt-1">
          {dict.admin.products}
        </h1>
      </header>

      <ExcelBulkImporter categories={categories} />

      {/* Searchable Catalog & Variant Stock Editor */}
      <section className="space-y-4">
        <div className="relative max-w-md">
          <Search
            size={16}
            strokeWidth={1.5}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={dict.admin.searchProductsPlaceholder}
            className="w-full min-h-[46px] pl-10 pr-4 bg-canvas border border-[#E6E2DA] rounded-full text-base md:text-sm text-ink focus:outline-none focus:border-ink"
          />
        </div>

        <div className="space-y-3">
          {filteredProducts.map((product) => {
            const isExpanded = expandedProductId === product.id;
            const name = getLocalizedProductName(product, locale);
            const categoryName = product.category
              ? getLocalizedCategoryName(product.category, locale)
              : '';

            return (
              <div
                key={product.id}
                className="bg-canvas border border-[#E6E2DA] rounded-2xl overflow-hidden"
              >
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative w-12 aspect-[4/5] bg-sand rounded-xl overflow-hidden shrink-0">
                      <Image
                        src={product.featured_image}
                        alt={name}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">{name}</p>
                      <p className="text-xs text-muted mt-0.5 tabular-nums">
                        {categoryName} · {formatPrice(product.base_price, locale)} ·{' '}
                        {product.variants.length} {dict.admin.variantsCountSuffix}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedProductId(isExpanded ? null : product.id)
                    }
                    className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 border border-[#E6E2DA] bg-sand/50 rounded-full text-xs font-medium text-ink hover:border-ink hover:bg-sand transition-colors cursor-pointer shrink-0"
                  >
                    <span>
                      {isExpanded
                        ? dict.admin.collapseSizes
                        : dict.admin.expandSizes}
                    </span>
                    <ChevronDown
                      size={15}
                      strokeWidth={1.5}
                      className={`transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>

                {isExpanded && (
                  <div className="border-t border-[var(--border-hairline)] bg-sand/40 p-4 overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] uppercase tracking-[0.06em] text-muted">
                          <th className="py-2 px-3 font-medium">{dict.admin.skuLabel}</th>
                          <th className="py-2 px-3 font-medium">{dict.pdp.colorLabel}</th>
                          <th className="py-2 px-3 font-medium">{dict.pdp.sizeLabel}</th>
                          <th className="py-2 px-3 font-medium">{dict.admin.stockLabel}</th>
                          <th className="py-2 px-3 font-medium">{dict.admin.actionsCol}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {product.variants.map((variant) => {
                          const currentStock =
                            draftStocks[variant.id] ??
                            liveStocks[variant.id] ??
                            variant.stock_quantity;
                          const isSaving = savingVariantId === variant.id;
                          const isSaved = savedVariantId === variant.id;

                          return (
                            <tr key={variant.id}>
                              <td className="py-2.5 px-3 tabular-nums font-medium text-ink">
                                {variant.sku}
                              </td>
                              <td className="py-2.5 px-3 text-secondary">
                                {locale === 'en'
                                  ? variant.color_en
                                  : variant.color_tr}
                              </td>
                              <td className="py-2.5 px-3 tabular-nums">
                                EU {variant.size}
                              </td>
                              <td className="py-2.5 px-3">
                                <input
                                  type="number"
                                  min={0}
                                  max={99999}
                                  aria-label={`${variant.sku} ${dict.admin.stockLabel}`}
                                  value={currentStock}
                                  onChange={(e) => {
                                    const parsed = Number.parseInt(
                                      e.target.value || '0',
                                      10
                                    );
                                    setDraftStocks((prev) => ({
                                      ...prev,
                                      [variant.id]: Number.isNaN(parsed)
                                        ? 0
                                        : Math.max(0, parsed),
                                    }));
                                  }}
                                  className="w-24 min-h-[44px] md:min-h-[40px] px-3 bg-canvas border border-[#E6E2DA] rounded-full text-base md:text-xs tabular-nums text-ink focus:outline-none focus:border-ink text-center"
                                />
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="flex items-center gap-2.5">
                                  <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() =>
                                      void handleSaveVariantStock(
                                        variant.id,
                                        variant.stock_quantity
                                      )
                                    }
                                    className="min-h-[44px] px-4 bg-[#181816] text-[#FAF9F6] rounded-full text-xs font-medium hover:bg-[#9A5B2C] disabled:opacity-50 transition-colors cursor-pointer"
                                  >
                                    {dict.admin.saveStock}
                                  </button>
                                  {isSaved && (
                                    <span className="text-[11px] font-medium text-[var(--status-success)]">
                                      {dict.admin.stockSaved}
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
