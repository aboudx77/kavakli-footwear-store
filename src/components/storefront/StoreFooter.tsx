'use client';

import Link from 'next/link';
import { useI18n } from '@/lib/i18n/context';
import {
  getLocalizedCategoryName,
  getLocalizedCategorySlug,
} from '@/lib/utils/catalog-helpers';
import type { Category } from '@/types/catalog';
import { LanguageToggle } from './LanguageToggle';

interface StoreFooterProps {
  readonly categories: readonly Category[];
}

export function StoreFooter({ categories }: StoreFooterProps) {
  const { locale, dict } = useI18n();

  const paymentPills =
    locale === 'en'
      ? ['iyzico 3D', 'PayTR', 'Cash on Delivery', 'Aras Kargo']
      : ['iyzico 3D', 'PayTR', 'Kapıda Ödeme', 'Aras Kargo'];

  return (
    <footer className="bg-[#F2EFE9]/60 border-t border-[#E6E2DA] text-[#181816]">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-14 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-4 space-y-3">
            <p className="font-display text-3xl font-medium tracking-[0.12em]">
              {dict.brand.name}
            </p>
            <p className="text-sm text-secondary max-w-xs leading-relaxed">
              {dict.brand.tagline}
            </p>
            <p className="text-xs text-muted">
              {dict.footer.workshopLabel}: {dict.brand.cityDistrict}
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
              {dict.footer.colCollections}
            </h3>
            <ul className="space-y-2 text-sm">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/${getLocalizedCategorySlug(cat, locale)}`}
                    className="text-secondary hover:text-ink transition-colors duration-150"
                  >
                    {getLocalizedCategoryName(cat, locale)}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/tum-urunler"
                  className="text-secondary hover:text-ink transition-colors duration-150"
                >
                  {dict.nav.allProducts}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
              {dict.footer.colSupport}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/siparis-takip"
                  className="text-secondary hover:text-ink transition-colors duration-150"
                >
                  {dict.nav.orderTracking}
                </Link>
              </li>
              <li>
                <Link
                  href="/yasal/iade-degisim"
                  className="text-secondary hover:text-ink transition-colors duration-150"
                >
                  {dict.footer.returnPolicy}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
              {dict.footer.colLegal}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/yasal/on-bilgilendirme"
                  className="text-secondary hover:text-ink transition-colors duration-150"
                >
                  {dict.checkout.preInfoTitle}
                </Link>
              </li>
              <li>
                <Link
                  href="/yasal/mesafeli-satis"
                  className="text-secondary hover:text-ink transition-colors duration-150"
                >
                  {dict.checkout.distanceSalesTitle}
                </Link>
              </li>
              <li>
                <Link
                  href="/yasal/kvkk"
                  className="text-secondary hover:text-ink transition-colors duration-150"
                >
                  {dict.checkout.kvkkTitle}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#E6E2DA] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <p className="text-xs text-muted">
            © 2026 {dict.footer.copyright}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {paymentPills.map((pill) => (
              <span
                key={pill}
                className="rounded-full border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-1 text-[11px] font-medium text-[#57534E]"
              >
                {pill}
              </span>
            ))}
          </div>

          <LanguageToggle compact />
        </div>
      </div>
    </footer>
  );
}
