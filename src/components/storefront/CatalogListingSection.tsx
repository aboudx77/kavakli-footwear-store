import { cookies } from 'next/headers';
import { parseLocale } from '@/lib/i18n';
import { getCatalogRepository } from '@/lib/repositories';
import {
  extractAvailableSizes,
  extractUniqueColors,
} from '@/lib/utils/catalog-helpers';
import {
  parsePlpSearchParams,
  type RawSearchParams,
} from '@/lib/utils/plp-params';
import type { Category } from '@/types/catalog';
import { PlpShell } from './PlpShell';

interface CatalogListingSectionProps {
  readonly category: Category | null;
  readonly searchParamsPromise: Promise<RawSearchParams>;
}

export async function CatalogListingSection({
  category,
  searchParamsPromise,
}: CatalogListingSectionProps) {
  const [rawParams, cookieStore] = await Promise.all([
    searchParamsPromise,
    cookies(),
  ]);
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const categorySlug = category
    ? locale === 'en'
      ? category.slug_en
      : category.slug_tr
    : undefined;

  const filters = parsePlpSearchParams(rawParams, locale, categorySlug);
  const catalog = getCatalogRepository();

  const [unfilteredScope, filteredProducts] = await Promise.all([
    catalog.getProducts({ categorySlug, locale }),
    catalog.getProducts(filters),
  ]);

  const availableSizes = extractAvailableSizes(unfilteredScope);
  const availableColors = extractUniqueColors(unfilteredScope);

  return (
    <PlpShell
      category={category}
      products={filteredProducts}
      availableSizes={availableSizes}
      availableColors={availableColors}
      activeFilters={filters}
    />
  );
}
