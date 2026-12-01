'use client';

import Link from 'next/link';
import { PackageSearch, X } from 'lucide-react';
import { useOverlayDialog } from '@/lib/hooks/useOverlayDialog';
import { useI18n } from '@/lib/i18n/context';
import {
  getLocalizedCategoryName,
  getLocalizedCategorySlug,
} from '@/lib/utils/catalog-helpers';
import type { Category } from '@/types/catalog';
import { LanguageToggle } from './LanguageToggle';

interface MobileNavDrawerProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly categories: readonly Category[];
}

export function MobileNavDrawer({
  isOpen,
  onClose,
  categories,
}: MobileNavDrawerProps) {
  const { locale, dict } = useI18n();

  useOverlayDialog(isOpen, onClose);

  return (
    <div
      inert={!isOpen}
      aria-hidden={!isOpen}
      role="dialog"
      aria-modal="true"
      aria-label={dict.nav.openMenu}
      className={`fixed inset-0 z-[var(--z-drawer)] transition-opacity duration-200 ${
        isOpen
          ? 'opacity-100 pointer-events-auto'
          : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#1A1918]/35 backdrop-blur-[2px]"
      />
      <nav
        className={`relative h-full w-[min(86vw,360px)] bg-canvas border-r border-[var(--border-hairline)] flex flex-col justify-between p-6 transition-transform duration-300 ease-[var(--ease-enter)] ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between pb-5 border-b border-[#E6E2DA]">
            <span className="font-display text-2xl font-medium tracking-[0.12em] text-ink">
              {dict.brand.name}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={dict.nav.closeMenu}
              className="min-h-[44px] min-w-[44px] rounded-full border border-[#E6E2DA] bg-[#F2EFE9]/70 inline-flex items-center justify-center text-ink hover:text-cognac transition-colors duration-150 cursor-pointer"
            >
              <X size={18} strokeWidth={1.5} />
            </button>
          </div>

          <ul className="mt-6 space-y-1">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={`/${getLocalizedCategorySlug(category, locale)}`}
                  onClick={onClose}
                  className="min-h-[44px] flex items-center justify-between text-[16px] font-medium text-ink hover:text-cognac transition-colors duration-150"
                >
                  {getLocalizedCategoryName(category, locale)}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/tum-urunler"
                onClick={onClose}
                className="min-h-[44px] flex items-center text-[16px] text-secondary hover:text-cognac transition-colors duration-150"
              >
                {dict.nav.allProducts}
              </Link>
            </li>
          </ul>

          <div className="mt-6 pt-6 border-t border-[var(--border-hairline)]">
            <Link
              href="/siparis-takip"
              onClick={onClose}
              className="min-h-[44px] inline-flex items-center gap-2.5 text-[15px] text-ink hover:text-cognac transition-colors duration-150"
            >
              <PackageSearch size={18} strokeWidth={1.5} />
              <span>{dict.nav.orderTracking}</span>
            </Link>
          </div>
        </div>

        <div className="pt-5 border-t border-[var(--border-hairline)] flex items-center justify-between">
          <span className="text-xs text-muted">{dict.brand.cityDistrict}</span>
          <LanguageToggle />
        </div>
      </nav>
    </div>
  );
}
