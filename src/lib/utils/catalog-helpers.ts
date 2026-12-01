import type {
  Category,
  EuShoeSize,
  Locale,
  Product,
  ProductVariant,
  ProductWithVariants,
} from '@/types/catalog';

export interface ColorwayGroup {
  readonly colorTr: string;
  readonly colorEn: string;
  readonly colorCode: string;
  readonly images: readonly string[];
  readonly variants: readonly ProductVariant[];
}

export function getLocalizedCategoryName(
  category: Pick<Category, 'name_tr' | 'name_en'>,
  locale: Locale
): string {
  return locale === 'en' ? category.name_en : category.name_tr;
}

export function getLocalizedCategorySlug(
  category: Pick<Category, 'slug_tr' | 'slug_en'>,
  locale: Locale
): string {
  return locale === 'en' ? category.slug_en : category.slug_tr;
}

export function getLocalizedProductName(
  product: Pick<Product, 'name_tr' | 'name_en'>,
  locale: Locale
): string {
  return locale === 'en' ? product.name_en : product.name_tr;
}

export function getLocalizedProductSlug(
  product: Pick<Product, 'slug_tr' | 'slug_en'>,
  locale: Locale
): string {
  return locale === 'en' ? product.slug_en : product.slug_tr;
}

export function getLocalizedProductDescription(
  product: Pick<Product, 'description_tr' | 'description_en'>,
  locale: Locale
): string {
  return locale === 'en' ? product.description_en : product.description_tr;
}

export function getLocalizedProductMaterial(
  product: Pick<Product, 'material_tr' | 'material_en'>,
  locale: Locale
): string {
  return locale === 'en' ? product.material_en : product.material_tr;
}

export function getLocalizedColorName(
  variant: Pick<ProductVariant, 'color_tr' | 'color_en'>,
  locale: Locale
): string {
  return locale === 'en' ? variant.color_en : variant.color_tr;
}

export function getEffectivePrice(
  product: Pick<Product, 'base_price' | 'discount_price'>,
  variant?: Pick<ProductVariant, 'price_override'> | null
): number {
  return variant?.price_override ?? product.discount_price ?? product.base_price;
}

/**
 * Groups flat SKU variant rows by color so product cards and PDPs
 * can switch colorways and display size matrices cleanly.
 */
export function groupVariantsByColor(
  variants: readonly ProductVariant[],
  fallbackImages: readonly string[] = []
): ColorwayGroup[] {
  const groups = new Map<
    string,
    {
      colorTr: string;
      colorEn: string;
      colorCode: string;
      images: string[];
      variants: ProductVariant[];
    }
  >();

  for (const variant of variants) {
    const key = variant.color_tr;
    const existing = groups.get(key);
    if (existing) {
      existing.variants.push(variant);
      if (existing.images.length === 0 && variant.images.length > 0) {
        existing.images.push(...variant.images);
      }
    } else {
      groups.set(key, {
        colorTr: variant.color_tr,
        colorEn: variant.color_en,
        colorCode: variant.color_code,
        images:
          variant.images.length > 0
            ? [...variant.images]
            : [...fallbackImages],
        variants: [variant],
      });
    }
  }

  return Array.from(groups.values()).map((g) => ({
    ...g,
    variants: [...g.variants].sort(
      (a, b) => Number(a.size) - Number(b.size)
    ),
  }));
}

export function extractUniqueColors(
  products: readonly ProductWithVariants[]
): Array<{ colorTr: string; colorEn: string; colorCode: string }> {
  const map = new Map<
    string,
    { colorTr: string; colorEn: string; colorCode: string }
  >();
  for (const p of products) {
    for (const v of p.variants) {
      if (!map.has(v.color_tr)) {
        map.set(v.color_tr, {
          colorTr: v.color_tr,
          colorEn: v.color_en,
          colorCode: v.color_code,
        });
      }
    }
  }
  return Array.from(map.values());
}

export function extractAvailableSizes(
  products: readonly ProductWithVariants[]
): EuShoeSize[] {
  const set = new Set<EuShoeSize>();
  for (const p of products) {
    for (const v of p.variants) {
      set.add(v.size);
    }
  }
  return Array.from(set).sort((a, b) => Number(a) - Number(b));
}
