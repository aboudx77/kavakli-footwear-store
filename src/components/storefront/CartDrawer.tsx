'use client';

import { ShoppingBag, X } from 'lucide-react';
import { useCart } from '@/lib/cart/context';
import { useOverlayDialog } from '@/lib/hooks/useOverlayDialog';
import { useI18n } from '@/lib/i18n/context';
import { CartContent } from './CartContent';

export function CartDrawer() {
  const { dict } = useI18n();
  const { totalCount, isBagOpen, closeBag } = useCart();

  useOverlayDialog(isBagOpen, closeBag);

  return (
    <div
      inert={!isBagOpen}
      aria-hidden={!isBagOpen}
      role="dialog"
      aria-modal="true"
      aria-label={dict.cart.title}
      className={`fixed inset-0 z-[var(--z-drawer)] transition-opacity ${
        isBagOpen
          ? 'duration-[280ms] opacity-100 pointer-events-auto'
          : 'duration-[210ms] opacity-0 pointer-events-none'
      }`}
    >
      <div
        onClick={closeBag}
        className="absolute inset-0 bg-[#1A1918]/35 backdrop-blur-[2px]"
      />
      <aside
        className={`fixed top-0 right-0 h-full w-[min(100vw,440px)] bg-canvas border-l border-[var(--border-hairline)] flex flex-col transition-transform ${
          isBagOpen
            ? 'duration-[280ms] ease-[var(--ease-enter)] translate-x-0'
            : 'duration-[210ms] ease-[var(--ease-exit)] translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border-hairline)] shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag
              size={18}
              strokeWidth={1.5}
              className="text-ink"
              aria-hidden="true"
            />
            <h2 className="font-display text-2xl font-medium text-ink">
              {dict.cart.title}
            </h2>
            <span className="text-xs text-muted tabular-nums">
              ({totalCount})
            </span>
          </div>
          <button
            type="button"
            onClick={closeBag}
            aria-label={dict.cart.close}
            className="min-h-[44px] min-w-[44px] rounded-full border border-[#E6E2DA] bg-[#F2EFE9]/70 inline-flex items-center justify-center text-ink hover:border-[#181816] hover:text-cognac transition-colors duration-150 cursor-pointer"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <CartContent mode="drawer" onNavigate={closeBag} />
      </aside>
    </div>
  );
}
