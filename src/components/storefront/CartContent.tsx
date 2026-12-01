'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { useCart } from '@/lib/cart/context';
import { useI18n } from '@/lib/i18n/context';
import {
  FREE_SHIPPING_THRESHOLD_TRY,
  SHIPPING_FEE_TRY,
  calculateLineTotal,
  formatPrice,
} from '@/lib/utils/pricing';

interface CartContentProps {
  readonly mode?: 'drawer' | 'page';
  readonly onNavigate?: () => void;
}

export function CartContent({
  mode = 'drawer',
  onNavigate,
}: CartContentProps) {
  const { locale, dict } = useI18n();
  const {
    items,
    subtotal,
    stockNotice,
    updateQuantity,
    removeItem,
    reconcileStock,
    dismissStockNotice,
  } = useCart();

  useEffect(() => {
    if (mode === 'page') {
      void reconcileStock();
    }
  }, [mode, reconcileStock]);

  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_TRY - subtotal
  );
  const progressRatio = Math.min(
    1,
    subtotal / FREE_SHIPPING_THRESHOLD_TRY
  );
  const isPage = mode === 'page';

  if (items.length === 0) {
    return (
      <div
        className={
          isPage
            ? 'py-20 px-6 bg-sand border border-[#E6E2DA] rounded-3xl flex flex-col items-center justify-center text-center'
            : 'h-full flex flex-col items-center justify-center text-center px-6 py-12'
        }
      >
        <ShoppingBag
          size={32}
          strokeWidth={1.5}
          className="text-muted mb-3"
          aria-hidden="true"
        />
        <p className="font-display text-2xl md:text-3xl text-ink">
          {dict.cart.emptyTitle}
        </p>
        <p className="text-sm text-secondary mt-2 max-w-xs">
          {dict.cart.emptyDesc}
        </p>
        <Link
          href="/tum-urunler"
          onClick={onNavigate}
          className="mt-6 inline-flex items-center justify-center h-11 px-7 bg-[#181816] text-[#FAF9F6] text-sm font-medium rounded-full hover:bg-[#9A5B2C] transition-colors duration-150"
        >
          {dict.hero.cta}
        </Link>
      </div>
    );
  }

  const shippingBar = (
    <div
      className={
        isPage
          ? 'p-4 md:p-5 bg-sand border border-[#E6E2DA] rounded-2xl'
          : 'px-6 py-3.5 bg-sand border-b border-[#E6E2DA]'
      }
    >
      <p className="text-xs text-ink tabular-nums">
        {remainingForFreeShipping === 0 ? (
          dict.cart.freeShippingUnlocked
        ) : (
          <>
            {dict.cart.freeShippingRemainingPrefix}{' '}
            <span className="font-semibold text-cognac">
              {formatPrice(remainingForFreeShipping, locale)}
            </span>{' '}
            {dict.cart.freeShippingRemainingSuffix}
          </>
        )}
      </p>
      <div className="mt-2 h-1 w-full bg-[#1A1918]/10 overflow-hidden rounded-full">
        <div
          className="h-full w-full bg-cognac origin-left transition-transform duration-300 ease-[var(--ease-editorial)]"
          style={{ transform: `scaleX(${progressRatio})` }}
        />
      </div>
    </div>
  );

  const itemsList = (
    <ul className="divide-y divide-[var(--border-hairline)]">
      {items.map((item) => {
        const itemName = locale === 'en' ? item.nameEn : item.nameTr;
        const itemColor = locale === 'en' ? item.colorEn : item.colorTr;
        const itemSlug = locale === 'en' ? item.slugEn : item.slugTr;
        const lineTotal = calculateLineTotal(item.unitPrice, item.quantity);
        const atStockLimit = item.quantity >= item.maxStock;

        return (
          <li key={item.variantId} className="py-5 flex gap-4">
            <Link
              href={`/urun/${itemSlug}`}
              onClick={onNavigate}
              className={`relative bg-sand rounded-2xl border border-[#E6E2DA] overflow-hidden shrink-0 ${
                isPage ? 'w-24 sm:w-28 aspect-[4/5]' : 'w-20 aspect-[4/5]'
              }`}
            >
              <Image
                src={item.image}
                alt={itemName}
                fill
                sizes={isPage ? '(max-width: 640px) 96px, 112px' : '80px'}
                className="object-cover"
              />
            </Link>
            <div className="flex-1 min-w-0 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/urun/${itemSlug}`}
                    onClick={onNavigate}
                    className="text-sm md:text-[15px] font-medium text-ink hover:text-cognac transition-colors duration-150"
                  >
                    {itemName}
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeItem(item.variantId)}
                    aria-label={dict.cart.remove}
                    className="-mr-2 -mt-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-muted hover:text-[var(--status-error)] transition-colors duration-150 cursor-pointer"
                  >
                    <Trash2 size={15} strokeWidth={1.5} />
                  </button>
                </div>
                <p className="text-xs text-secondary mt-0.5 tabular-nums">
                  {itemColor} · EU {item.size}
                </p>
                {atStockLimit && (
                  <p className="text-[11px] text-cognac mt-1">
                    {dict.cart.maxStockReached}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between mt-3">
                <div className="inline-flex items-center border border-[#E6E2DA] bg-[#FAF9F6] rounded-full overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      updateQuantity(item.variantId, item.quantity - 1)
                    }
                    aria-label={
                      locale === 'en' ? 'Decrease quantity' : 'Adedi azalt'
                    }
                    className="min-h-[44px] min-w-[44px] md:min-h-[36px] md:min-w-[36px] rounded-full inline-flex items-center justify-center text-ink hover:bg-sand transition-colors duration-150 cursor-pointer"
                  >
                    <Minus size={14} strokeWidth={1.5} />
                  </button>
                  <span className="px-2.5 text-xs font-medium tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    disabled={atStockLimit}
                    onClick={() =>
                      updateQuantity(item.variantId, item.quantity + 1)
                    }
                    aria-label={
                      locale === 'en' ? 'Increase quantity' : 'Adedi artır'
                    }
                    className="min-h-[44px] min-w-[44px] md:min-h-[36px] md:min-w-[36px] rounded-full inline-flex items-center justify-center text-ink hover:bg-sand disabled:opacity-35 disabled:cursor-not-allowed transition-colors duration-150 cursor-pointer"
                  >
                    <Plus size={14} strokeWidth={1.5} />
                  </button>
                </div>

                <span className="text-sm font-medium text-ink tabular-nums">
                  {formatPrice(lineTotal, locale)}
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );

  const summaryPanel = (
    <div
      className={
        isPage
          ? 'p-6 bg-sand border border-[#E6E2DA] rounded-2xl space-y-3.5'
          : 'p-6 border-t border-[#E6E2DA] bg-sand space-y-3'
      }
    >
      <div className="flex justify-between text-sm text-secondary">
        <span>{dict.cart.subtotal}</span>
        <span className="font-medium text-ink tabular-nums">
          {formatPrice(subtotal, locale)}
        </span>
      </div>
      <div className="flex justify-between text-sm text-secondary">
        <span>{dict.cart.shipping}</span>
        <span className="tabular-nums">
          {remainingForFreeShipping === 0
            ? dict.cart.free
            : formatPrice(SHIPPING_FEE_TRY, locale)}
        </span>
      </div>
      <p className="text-[12px] text-muted tabular-nums">
        {dict.cart.codPreview}
      </p>
      <div className="pt-2 flex flex-col gap-2">
        <Link
          href="/siparis-tamamla"
          onClick={onNavigate}
          className="group h-12 w-full inline-flex items-center justify-center gap-2 bg-[#D4451E] hover:bg-[#B83714] text-white text-sm font-medium rounded-full active:scale-[0.97] transition-[background-color,transform] duration-200 ease-[var(--ease-silk)]"
        >
          <span>{dict.cart.proceedToCheckout}</span>
          <ArrowRight
            size={15}
            strokeWidth={1.5}
            aria-hidden="true"
            className="transition-transform duration-200 ease-[var(--ease-silk)] group-hover:translate-x-1"
          />
        </Link>
        {isPage ? (
          <Link
            href="/tum-urunler"
            className="min-h-[44px] w-full rounded-full inline-flex items-center justify-center text-xs font-medium text-secondary hover:text-ink transition-colors duration-150"
          >
            {dict.cart.continueShopping}
          </Link>
        ) : (
          <button
            type="button"
            onClick={onNavigate}
            className="min-h-[44px] w-full rounded-full text-xs font-medium text-secondary hover:text-ink transition-colors duration-150 cursor-pointer"
          >
            {dict.cart.continueShopping}
          </button>
        )}
      </div>
    </div>
  );

  const stockWarningBanner = stockNotice ? (
    <div
      role="status"
      className="px-4 py-2.5 bg-sand border border-[#9A5B2C]/40 rounded-xl flex items-center justify-between gap-3 text-xs text-ink"
    >
      <span>
        {locale === 'en'
          ? 'Bag quantities were adjusted to match live atelier stock.'
          : 'Sepet adetleri güncel atölye stok durumuna göre güncellendi.'}
      </span>
      <button
        type="button"
        onClick={dismissStockNotice}
        className="text-muted hover:text-ink underline underline-offset-2 shrink-0 cursor-pointer"
      >
        {dict.cart.close}
      </button>
    </div>
  ) : null;

  if (isPage) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-8 space-y-5">
          {stockWarningBanner}
          {shippingBar}
          <div className="border-t border-[var(--border-hairline)]">
            {itemsList}
          </div>
        </div>
        <div className="lg:col-span-4 lg:sticky lg:top-32">{summaryPanel}</div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {shippingBar}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {stockWarningBanner}
        {itemsList}
      </div>
      {summaryPanel}
    </div>
  );
}
