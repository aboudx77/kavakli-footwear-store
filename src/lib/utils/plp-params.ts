import {
  EU_SHOE_SIZES,
  type EuShoeSize,
  type Locale,
  type ProductFilters,
  type ProductSortOption,
} from '@/types/catalog';

export type RawSearchParams = Record<string, string | string[] | undefined>;

const VALID_SIZES = new Set<string>(EU_SHOE_SIZES);
const VALID_SORTS = new Set<string>([
  'recommended',
  'price_asc',
  'price_desc',
  'newest',
]);

function firstString(val: string | string[] | undefined): string | undefined {
  if (Array.isArray(val)) return val[0];
  return val;
}

export function parsePlpSearchParams(
  raw: RawSearchParams,
  locale: Locale,
  categorySlug?: string
): ProductFilters {
  const sizeRaw = firstString(raw.beden)?.trim();
  const size =
    sizeRaw && VALID_SIZES.has(sizeRaw) ? (sizeRaw as EuShoeSize) : undefined;

  const colorRaw = firstString(raw.renk)?.trim();
  const color = colorRaw ? colorRaw.slice(0, 50) : undefined;

  const sortRaw = firstString(raw.sirala)?.trim();
  const sort =
    sortRaw && VALID_SORTS.has(sortRaw)
      ? (sortRaw as ProductSortOption)
      : 'recommended';

  const minRawStr = firstString(raw.minFiyat)?.trim();
  const maxRawStr = firstString(raw.maxFiyat)?.trim();

  const minRaw = minRawStr ? Number(minRawStr) : Number.NaN;
  const maxRaw = maxRawStr ? Number(maxRawStr) : Number.NaN;

  let minPrice = Number.isFinite(minRaw) && minRaw > 0 ? minRaw : undefined;
  let maxPrice = Number.isFinite(maxRaw) && maxRaw > 0 ? maxRaw : undefined;

  if (
    minPrice !== undefined &&
    maxPrice !== undefined &&
    minPrice > maxPrice
  ) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const inStockOnly = firstString(raw.stok) === '1';

  return {
    categorySlug,
    locale,
    size,
    color,
    minPrice,
    maxPrice,
    inStockOnly,
    sort,
  };
}
