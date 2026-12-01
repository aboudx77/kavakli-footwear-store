'use client';

import Image from 'next/image';
import { Check, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useCart } from '@/lib/cart/context';
import { useOverlayDialog } from '@/lib/hooks/useOverlayDialog';
import { useI18n } from '@/lib/i18n/context';
import {
  getEffectivePrice,
  getLocalizedProductName,
  type ColorwayGroup,
} from '@/lib/utils/catalog-helpers';
import { formatPrice } from '@/lib/utils/pricing';
import type { ProductVariant, ProductWithVariants } from '@/types/catalog';

interface MobileQuickSizeSheetProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly product: ProductWithVariants;
  readonly colorway: ColorwayGroup;
}

export function MobileQuickSizeSheet({
  isOpen,
  onClose,
  product,
  colorway,
}: MobileQuickSizeSheetProps) {
  const { locale, dict } = useI18n();
  const { addItem } = useCart();
  const [confirmedVariantId, setConfirmedVariantId] = useState<string | null>(
    null
  );
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setConfirmedVariantId(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useOverlayDialog(isOpen, handleClose);

  const productName = getLocalizedProductName(product, locale);
  const colorName = locale === 'en' ? colorway.colorEn : colorway.colorTr;
  const displayImage = colorway.images[0] ?? product.featured_image;

  const handleSelectVariant = (variant: ProductVariant) => {
    if (variant.stock_quantity <= 0) return;
    addItem({
      variantId: variant.id,
      productId: product.id,
      slugTr: product.slug_tr,
      slugEn: product.slug_en,
      nameTr: product.name_tr,
      nameEn: product.name_en,
      colorTr: colorway.colorTr,
      colorEn: colorway.colorEn,
      size: variant.size,
      unitPrice: getEffectivePrice(product, variant),
      image: displayImage,
      maxStock: variant.stock_quantity,
    });
    setConfirmedVariantId(variant.id);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setConfirmedVariantId(null);
      onClose();
    }, 380);
  };

  return (
    <div
      inert={!isOpen}
      aria-hidden={!isOpen}
      role="dialog"
      aria-modal="true"
      aria-label={`${productName} - ${dict.bestsellers.selectSize}`}
      className={`fixed inset-0 z-[var(--z-drawer)] transition-opacity duration-200 ${
        isOpen
          ? 'opacity-100 pointer-events-auto'
          : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        onClick={handleClose}
        className="absolute inset-0 bg-[#1A1918]/40 backdrop-blur-[2px]"
      />
      <div
        className={`fixed bottom-0 left-0 right-0 bg-canvas border-t border-[#E6E2DA] rounded-t-3xl p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] transition-transform duration-280 ease-[var(--ease-enter)] ${
          isOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E6E2DA]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-14 aspect-[4/5] bg-sand rounded-xl overflow-hidden shrink-0">
              <Image
                src={displayImage}
                alt={productName}
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink truncate">
                {productName}
              </p>
              <p className="text-xs text-secondary mt-0.5">{colorName}</p>
              <p className="text-sm font-medium text-ink tabular-nums mt-0.5">
                {formatPrice(
                  getEffectivePrice(product, colorway.variants[0]),
                  locale
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label={dict.cart.close}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-ink cursor-pointer"
          >
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        <p className="text-xs font-medium text-muted uppercase tracking-[0.06em] mt-4 mb-3">
          {dict.bestsellers.selectSize} (EU)
        </p>

        <div className="grid grid-cols-5 gap-2">
          {colorway.variants.map((variant) => {
            const soldOut = variant.stock_quantity <= 0;
            const lowStock =
              variant.stock_quantity > 0 && variant.stock_quantity <= 2;
            const isConfirmed = confirmedVariantId === variant.id;

            return (
              <button
                key={variant.id}
                type="button"
                disabled={soldOut}
                onClick={() => handleSelectVariant(variant)}
                className={`min-h-[48px] flex flex-col items-center justify-center border rounded-xl tabular-nums transition-[background-color,color,border-color,transform] duration-[180ms] ease-[var(--ease-silk)] ${
                  soldOut
                    ? 'border-[#E6E2DA] text-muted/45 line-through cursor-not-allowed bg-sand/50'
                    : isConfirmed
                      ? 'border-[#15803D] bg-[#15803D] text-[#FAF9F6] active:scale-[0.96] cursor-pointer'
                      : 'border-[var(--border-strong)] text-ink bg-canvas hover:bg-[#181816] hover:text-[#FAF9F6] active:scale-[0.96] cursor-pointer'
                }`}
              >
                {isConfirmed ? (
                  <Check
                    size={16}
                    strokeWidth={2}
                    className="animate-check-draw"
                    aria-hidden="true"
                  />
                ) : (
                  <>
                    <span className="text-sm font-medium">{variant.size}</span>
                    {lowStock && (
                      <span className="text-[10px] text-cognac leading-none mt-0.5">
                        {dict.bestsellers.lowStockPrefix} {variant.stock_quantity}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
