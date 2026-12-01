'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Check, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '@/lib/cart/context';
import { useI18n } from '@/lib/i18n/context';
import {
  getEffectivePrice,
  getLocalizedProductName,
  getLocalizedProductSlug,
  groupVariantsByColor,
} from '@/lib/utils/catalog-helpers';
import { formatPrice } from '@/lib/utils/pricing';
import type { ProductVariant, ProductWithVariants } from '@/types/catalog';
import { MobileQuickSizeSheet } from './MobileQuickSizeSheet';

interface ProductCardProps {
  readonly product: ProductWithVariants;
  readonly priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { locale, dict } = useI18n();
  const { addItem } = useCart();
  const colorways = groupVariantsByColor(product.variants, product.images);
  const [activeColorIdx, setActiveColorIdx] = useState(0);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);
  const [confirmedVariantId, setConfirmedVariantId] = useState<string | null>(
    null
  );
  const confirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
    };
  }, []);

  const activeColorway = colorways[activeColorIdx] ?? colorways[0];
  if (!activeColorway) return null;

  const productName = getLocalizedProductName(product, locale);
  const productSlug = getLocalizedProductSlug(product, locale);
  const displayImage = activeColorway.images[0] ?? product.featured_image;
  const effectivePrice = getEffectivePrice(product, activeColorway.variants[0]);
  const hasDiscount =
    product.discount_price !== null &&
    product.discount_price < product.base_price;

  const activeColorName =
    locale === 'en' ? activeColorway.colorEn : activeColorway.colorTr;
  const positiveStocks = activeColorway.variants
    .map((v) => v.stock_quantity)
    .filter((qty) => qty > 0);
  const minPositiveStock =
    positiveStocks.length > 0 ? Math.min(...positiveStocks) : null;
  const lowStockBadgeText =
    minPositiveStock !== null && minPositiveStock <= 2
      ? `${dict.bestsellers.lowStockPrefix} ${minPositiveStock} ${dict.bestsellers.lowStockSuffix}`
      : null;

  const handleDesktopQuickAdd = (variant: ProductVariant) => {
    if (variant.stock_quantity <= 0) return;
    addItem({
      variantId: variant.id,
      productId: product.id,
      slugTr: product.slug_tr,
      slugEn: product.slug_en,
      nameTr: product.name_tr,
      nameEn: product.name_en,
      colorTr: activeColorway.colorTr,
      colorEn: activeColorway.colorEn,
      size: variant.size,
      unitPrice: getEffectivePrice(product, variant),
      image: displayImage,
      maxStock: variant.stock_quantity,
    });
    setConfirmedVariantId(variant.id);
    if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
    confirmTimerRef.current = setTimeout(() => {
      setConfirmedVariantId(null);
    }, 1200);
  };

  return (
    <article className="flex flex-col">
      <div className="group relative aspect-[4/5] bg-sand rounded-2xl border border-[#E6E2DA]/70 overflow-hidden">
        <Link
          href={`/urun/${productSlug}`}
          className="block relative w-full h-full focus:outline-none"
        >
          <Image
            key={displayImage}
            src={displayImage}
            alt={productName}
            fill
            priority={priority}
            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover editorial-image-zoom animate-crossfade-in"
          />
        </Link>

        {lowStockBadgeText && (
          <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-[#FAF9F6]/90 backdrop-blur-sm border border-[#E6E2DA] px-3 py-1 text-[11px] font-medium text-[#854D22] tabular-nums">
            {lowStockBadgeText}
          </span>
        )}

        {/* Desktop Hover/Focus-Within EU Size Matrix (strictly fine pointer) */}
        <div className="product-hover-tray absolute inset-x-3 bottom-3 bg-[#FAF9F6]/95 backdrop-blur-md border border-[#E6E2DA] rounded-xl p-2.5 translate-y-[calc(100%+18px)] group-hover:translate-y-0 group-focus-within:translate-y-0 transition-transform duration-200 ease-[var(--ease-silk)]">
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] mb-1.5 flex items-center gap-1.5">
            {confirmedVariantId ? (
              <span className="inline-flex items-center gap-1 text-[#15803D]">
                <Check
                  size={12}
                  strokeWidth={2}
                  className="animate-check-draw"
                  aria-hidden="true"
                />
                <span>{dict.bestsellers.addedShort}</span>
              </span>
            ) : (
              <span className="text-muted">{dict.bestsellers.quickAdd}</span>
            )}
          </p>
          <div className="grid grid-cols-4 gap-1">
            {activeColorway.variants.map((variant) => {
              const soldOut = variant.stock_quantity <= 0;
              const isConfirmed = confirmedVariantId === variant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  disabled={soldOut}
                  onClick={() => handleDesktopQuickAdd(variant)}
                  title={
                    soldOut
                      ? dict.bestsellers.outOfStock
                      : `EU ${variant.size}`
                  }
                  className={`min-h-[34px] text-xs font-medium rounded-lg tabular-nums inline-flex items-center justify-center transition-[background-color,color,transform] duration-[180ms] ease-[var(--ease-silk)] ${
                    soldOut
                      ? 'text-muted/40 line-through cursor-not-allowed'
                      : isConfirmed
                        ? 'bg-[#15803D] text-[#FAF9F6] active:scale-[0.96] cursor-pointer'
                        : 'text-[#181816] hover:bg-[#181816] hover:text-[#FAF9F6] active:scale-[0.96] cursor-pointer'
                  }`}
                >
                  {isConfirmed ? (
                    <Check
                      size={13}
                      strokeWidth={2}
                      className="animate-check-draw"
                      aria-hidden="true"
                    />
                  ) : (
                    variant.size
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Swatches + Color Name + Title + Pricing */}
      <div className="mt-3.5 flex flex-col gap-1.5 flex-1">
        {colorways.length > 0 && (
          <div className="flex items-center justify-between gap-2 min-h-[28px]">
            <div className="flex items-center gap-2">
              {colorways.map((cw, idx) => {
                const isSelected = idx === activeColorIdx;
                const label = locale === 'en' ? cw.colorEn : cw.colorTr;
                return (
                  <button
                    key={cw.colorTr}
                    type="button"
                    onClick={() => setActiveColorIdx(idx)}
                    aria-label={label}
                    aria-pressed={isSelected}
                    className="w-11 h-11 lg:w-6 lg:h-6 rounded-full inline-flex items-center justify-center cursor-pointer"
                  >
                    <span
                      className={`w-4 h-4 rounded-full border border-black/15 transition-shadow duration-150 ${
                        isSelected
                          ? 'ring-1 ring-offset-2 ring-[#181816]'
                          : 'hover:ring-1 hover:ring-offset-1 hover:ring-[#57534E]'
                      }`}
                      style={{ backgroundColor: cw.colorCode }}
                    />
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] text-[#57534E] truncate">
              {activeColorName}
            </span>
          </div>
        )}

        <Link
          href={`/urun/${productSlug}`}
          className="text-[15px] font-medium text-[#181816] leading-snug hover:text-[#9A5B2C] transition-colors duration-150"
        >
          {productName}
        </Link>

        <div className="flex items-baseline gap-2 tabular-nums">
          <span className="text-[14px] font-medium text-[#181816]">
            {formatPrice(effectivePrice, locale)}
          </span>
          {hasDiscount && product.discount_price !== null && (
            <span className="text-[12px] text-muted line-through">
              {formatPrice(product.base_price, locale)}
            </span>
          )}
        </div>

        {/* Mobile / Tablet / Touch Quick Add Trigger */}
        <button
          type="button"
          onClick={() => setIsMobileSheetOpen(true)}
          className="product-touch-quick-add mt-2 min-h-[44px] w-full items-center justify-center gap-1.5 border border-[#181816]/20 rounded-full text-xs font-medium text-[#181816] hover:bg-sand active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer"
        >
          <Plus size={14} strokeWidth={1.5} />
          <span>{dict.bestsellers.quickAdd}</span>
        </button>
      </div>

      <MobileQuickSizeSheet
        isOpen={isMobileSheetOpen}
        onClose={() => setIsMobileSheetOpen(false)}
        product={product}
        colorway={activeColorway}
      />
    </article>
  );
}
