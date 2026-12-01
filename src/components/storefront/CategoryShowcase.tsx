'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';
import {
  getLocalizedCategoryName,
  getLocalizedCategorySlug,
} from '@/lib/utils/catalog-helpers';
import type { Category } from '@/types/catalog';

interface CategoryShowcaseProps {
  readonly categories: readonly Category[];
}

function getCategoryCue(
  slugTr: string,
  dict: ReturnType<typeof useI18n>['dict']
): string {
  switch (slugTr) {
    case 'erkek-ayakkabi':
      return dict.categories.cueErkek;
    case 'kadin-ayakkabi':
      return dict.categories.cueKadin;
    case 'sneaker-spor':
      return dict.categories.cueSneaker;
    default:
      return dict.categories.explore;
  }
}

export function CategoryShowcase({ categories }: CategoryShowcaseProps) {
  const { locale, dict } = useI18n();

  return (
    <section id="collections-section" className="scroll-mt-24 py-16 md:py-24">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-[32px] md:text-[40px] font-medium text-ink leading-[1.12] tracking-[-0.02em]">
              {dict.categories.sectionTitle}
            </h2>
            <p className="text-[15px] text-secondary mt-2">
              {dict.categories.sectionSubtitle}
            </p>
          </div>
          <Link
            href="/tum-urunler"
            className="text-sm font-medium text-ink underline underline-offset-4 hover:text-cognac transition-colors duration-150"
          >
            {dict.nav.allProducts}
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {categories.map((category) => {
            const name = getLocalizedCategoryName(category, locale);
            const slug = getLocalizedCategorySlug(category, locale);
            const silhouetteCue = getCategoryCue(category.slug_tr, dict);

            return (
              <Link
                key={category.id}
                href={`/${slug}`}
                className="group relative block aspect-[4/5] rounded-2xl overflow-hidden border border-[#E6E2DA]/70 bg-sand focus:outline-none active:scale-[0.99] transition-transform duration-200 ease-[var(--ease-silk)]"
              >
                <Image
                  src={category.image_url}
                  alt={name}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover editorial-image-zoom"
                />

                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#181816]/82 via-[#181816]/20 to-transparent pointer-events-none"
                />

                <div className="absolute inset-x-0 bottom-0 p-6 md:p-7 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#FAF9F6]/80 font-medium">
                      {silhouetteCue}
                    </p>
                    <h3 className="mt-1 font-display text-3xl sm:text-4xl font-normal text-[#FAF9F6] leading-[1.08]">
                      {name}
                    </h3>
                  </div>

                  <span
                    aria-hidden="true"
                    className="w-10 h-10 rounded-full border border-white/35 text-[#FAF9F6] inline-flex items-center justify-center shrink-0 group-hover:bg-[#9A5B2C] group-hover:border-[#9A5B2C] group-hover:text-[#FAF9F6] transition-colors duration-200 ease-[var(--ease-silk)]"
                  >
                    <ArrowUpRight
                      size={18}
                      strokeWidth={1.5}
                      className="transition-transform duration-200 ease-[var(--ease-silk)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
