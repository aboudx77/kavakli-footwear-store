import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { Suspense } from 'react';
import { CatalogListingSection } from '@/components/storefront/CatalogListingSection';
import { parseLocale } from '@/lib/i18n';
import type { RawSearchParams } from '@/lib/utils/plp-params';

interface AllProductsPageProps {
  readonly searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = parseLocale(cookieStore.get('locale')?.value);
  return {
    title:
      locale === 'en'
        ? 'All Footwear | ATÖLYE ADIM'
        : 'Tüm Koleksiyon | ATÖLYE ADIM',
  };
}

function AllProductsSkeleton() {
  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-12">
      <div className="h-10 w-64 bg-sand rounded-full mb-8" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="space-y-3">
            <div className="aspect-[4/5] bg-sand rounded-2xl" />
            <div className="h-4 w-3/4 bg-sand rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AllProductsPage({ searchParams }: AllProductsPageProps) {
  return (
    <Suspense fallback={<AllProductsSkeleton />}>
      <CatalogListingSection
        category={null}
        searchParamsPromise={searchParams}
      />
    </Suspense>
  );
}
