import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CatalogListingSection } from '@/components/storefront/CatalogListingSection';
import { parseLocale } from '@/lib/i18n';
import { getCatalogRepository } from '@/lib/repositories';
import type { RawSearchParams } from '@/lib/utils/plp-params';

interface CategoryPageProps {
  readonly params: Promise<{ category: string }>;
  readonly searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const [{ category: slug }, cookieStore] = await Promise.all([
    params,
    cookies(),
  ]);
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const cat = await getCatalogRepository().getCategoryBySlug(slug, locale);

  if (!cat) {
    return { title: 'ATÖLYE ADIM' };
  }

  const title = locale === 'en' ? cat.name_en : cat.name_tr;
  return {
    title: `${title} | ATÖLYE ADIM`,
    description:
      locale === 'en'
        ? `Handcrafted Turkish leather ${cat.name_en} collection.`
        : `İstanbul atölyesinden el yapımı hakiki deri ${cat.name_tr} koleksiyonu.`,
  };
}

function PlpLoadingSkeleton() {
  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-12">
      <div className="h-10 w-64 bg-sand rounded-full mb-8" />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((idx) => (
          <div key={idx} className="space-y-3">
            <div className="aspect-[4/5] bg-sand rounded-2xl" />
            <div className="h-4 w-3/4 bg-sand rounded-full" />
            <div className="h-4 w-1/3 bg-sand rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const [{ category: slug }, cookieStore] = await Promise.all([
    params,
    cookies(),
  ]);
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const category = await getCatalogRepository().getCategoryBySlug(slug, locale);

  if (!category) {
    notFound();
  }

  return (
    <Suspense fallback={<PlpLoadingSkeleton />}>
      <CatalogListingSection
        category={category}
        searchParamsPromise={searchParams}
      />
    </Suspense>
  );
}
