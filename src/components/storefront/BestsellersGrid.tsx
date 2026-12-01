'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { getLocalizedCategoryName } from '@/lib/utils/catalog-helpers';
import type { Category, ProductWithVariants } from '@/types/catalog';
import { ProductCard } from './ProductCard';

interface BestsellersGridProps {
  readonly products: readonly ProductWithVariants[];
  readonly allProducts?: readonly ProductWithVariants[];
  readonly categories?: readonly Category[];
}

function getTabLabel(category: Category, locale: 'tr' | 'en'): string {
  switch (category.slug_tr) {
    case 'erkek-ayakkabi':
      return locale === 'en' ? 'Men' : 'Erkek';
    case 'kadin-ayakkabi':
      return locale === 'en' ? 'Women' : 'Kadın';
    case 'sneaker-spor':
      return locale === 'en' ? 'Sneakers' : 'Sneaker';
    default:
      return getLocalizedCategoryName(category, locale);
  }
}

export function BestsellersGrid({
  products,
  allProducts,
  categories = [],
}: BestsellersGridProps) {
  const { locale, dict } = useI18n();
  const [activeCategoryId, setActiveCategoryId] = useState<string>('all');

  const visibleProducts = useMemo(() => {
    if (activeCategoryId === 'all') {
      return products.slice(0, 8);
    }
    const source = allProducts && allProducts.length > 0 ? allProducts : products;
    return [...source]
      .filter((p) => p.category_id === activeCategoryId)
      .sort((a, b) => Number(b.is_bestseller) - Number(a.is_bestseller))
      .slice(0, 8);
  }, [activeCategoryId, allProducts, products]);

  return (
    <section className="pb-16 md:pb-24">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14">
        <div className="border-t border-[#E6E2DA] pt-14 md:pt-16 mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-4">
            <h2 className="font-display text-[32px] md:text-[42px] font-medium text-[#181816] leading-[1.1] tracking-[-0.02em]">
              {dict.bestsellers.sectionTitle}
            </h2>

            {categories.length > 0 && (
              <div
                role="tablist"
                aria-label={dict.bestsellers.sectionTitle}
                className="flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeCategoryId === 'all'}
                  onClick={() => setActiveCategoryId('all')}
                  className={`min-h-[44px] md:min-h-[38px] px-4 rounded-full text-xs font-medium border active:scale-[0.96] transition-[background-color,color,border-color,transform] duration-[180ms] ease-[var(--ease-silk)] cursor-pointer ${
                    activeCategoryId === 'all'
                      ? 'bg-[#181816] text-[#FAF9F6] border-[#181816]'
                      : 'bg-[#FAF9F6] text-[#57534E] border-[#E6E2DA] hover:border-[#181816] hover:text-[#181816]'
                  }`}
                >
                  {dict.bestsellers.tabAll}
                </button>
                {categories.slice(0, 3).map((cat) => {
                  const isActive = activeCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveCategoryId(cat.id)}
                      className={`min-h-[44px] md:min-h-[38px] px-4 rounded-full text-xs font-medium border active:scale-[0.96] transition-[background-color,color,border-color,transform] duration-[180ms] ease-[var(--ease-silk)] cursor-pointer ${
                        isActive
                          ? 'bg-[#181816] text-[#FAF9F6] border-[#181816]'
                          : 'bg-[#FAF9F6] text-[#57534E] border-[#E6E2DA] hover:border-[#181816] hover:text-[#181816]'
                      }`}
                    >
                      {getTabLabel(cat, locale)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            href="/tum-urunler"
            className="group min-h-[44px] md:min-h-[38px] px-5 rounded-full border border-[#E6E2DA] bg-[#F2EFE9]/60 inline-flex items-center gap-1.5 text-xs font-medium text-[#181816] hover:border-[#9A5B2C] hover:bg-[#9A5B2C] hover:text-[#FAF9F6] active:scale-[0.97] transition-[background-color,color,border-color,transform] duration-150 shrink-0 self-start lg:self-auto"
          >
            <span>{dict.bestsellers.viewAll}</span>
            <ArrowUpRight
              size={14}
              strokeWidth={1.5}
              aria-hidden="true"
              className="transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
        </div>

        <div
          key={activeCategoryId}
          className="animate-crossfade-in grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-10 lg:gap-x-8 lg:gap-y-12"
        >
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
