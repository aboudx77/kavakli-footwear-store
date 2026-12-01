'use client';

import { ArrowRight, Check, X } from 'lucide-react';
import { useCart } from '@/lib/cart/context';
import { useI18n } from '@/lib/i18n/context';
import { CartDrawer } from './CartDrawer';

export function CartToastAndSheet() {
  const { dict } = useI18n();
  const { totalCount, isBagOpen, toastItem, openBag, dismissToast } = useCart();

  return (
    <>
      {toastItem && !isBagOpen && (
        <div
          key={`${toastItem.variantId}-${totalCount}`}
          role="status"
          aria-live="polite"
          className="animate-toast-enter fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:bottom-6 md:right-6 z-[var(--z-modal)] w-max max-w-[calc(100vw-2rem)] bg-[#181816] text-[#FAF9F6] border border-white/15 rounded-full py-1.5 pl-3.5 pr-1.5 flex items-center gap-2.5"
        >
          <span
            aria-hidden="true"
            className="w-6 h-6 rounded-full bg-[#15803D] text-[#FAF9F6] inline-flex items-center justify-center shrink-0"
          >
            <Check
              size={13}
              strokeWidth={2}
              className="animate-check-draw"
            />
          </span>

          <p className="text-xs sm:text-[13px] font-medium text-[#FAF9F6] truncate tabular-nums">
            {dict.pdp.addedFeedback} · EU {toastItem.size}
          </p>

          <button
            type="button"
            onClick={openBag}
            className="group shrink-0 min-h-[34px] px-3.5 rounded-full bg-[#9A5B2C] hover:bg-[#7C4720] text-[#FAF9F6] text-xs font-medium inline-flex items-center gap-1 active:scale-[0.96] transition-[background-color,transform] duration-150 cursor-pointer"
          >
            <span>{dict.cart.viewBagShort}</span>
            <ArrowRight
              size={12}
              strokeWidth={1.75}
              aria-hidden="true"
              className="transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </button>

          <button
            type="button"
            onClick={dismissToast}
            aria-label={dict.cart.close}
            className="min-h-[36px] min-w-[36px] -ml-1 rounded-full inline-flex items-center justify-center text-[#FAF9F6]/65 hover:text-[#FAF9F6] transition-colors cursor-pointer shrink-0"
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        </div>
      )}

      <CartDrawer />
    </>
  );
}
