import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { normalizeTurkishSearch } from '@/lib/utils/turkish';
import type {
  Category,
  Locale,
  Product,
  ProductFilters,
  ProductVariant,
  ProductWithVariants,
} from '@/types/catalog';
import type { ICatalogRepository, UpsertProductPayload } from '../types';

const SAFE_SLUG_PATTERN = /^[a-z0-9-]+$/;

const PUBLIC_CATEGORY_COLS =
  'id, name_tr, name_en, slug_tr, slug_en, image_url, display_order, is_active';

const PUBLIC_VARIANT_COLS =
  'id, product_id, color_tr, color_en, color_code, size, sku, barcode, stock_quantity, price_override, images';

const PUBLIC_PRODUCT_SELECT = `
  id, category_id, name_tr, name_en, slug_tr, slug_en,
  description_tr, description_en, material_tr, material_en,
  base_price, discount_price, featured_image, images,
  is_bestseller, is_active, created_at,
  category:categories(${PUBLIC_CATEGORY_COLS}),
  variants:product_variants(${PUBLIC_VARIANT_COLS})
`;

function mapPublicProduct(row: Record<string, unknown>): ProductWithVariants {
  const rawVariants = (row.variants as Array<Record<string, unknown>> | undefined) ?? [];
  return {
    ...(row as unknown as Omit<ProductWithVariants, 'purchase_price' | 'variants'>),
    purchase_price: 0,
    variants: rawVariants.map((v) => ({
      ...(v as unknown as Omit<ProductVariant, 'purchase_price'>),
      purchase_price: 0,
    })),
  };
}

export class SupabaseCatalogRepository implements ICatalogRepository {
  async getCategories(): Promise<readonly Category[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('categories')
      .select(PUBLIC_CATEGORY_COLS)
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []) as Category[];
  }

  async getCategoryBySlug(
    slug: string,
    locale: Locale
  ): Promise<Category | null> {
    if (!SAFE_SLUG_PATTERN.test(slug)) return null;

    const supabase = await createSupabaseServerClient();
    const primary = locale === 'en' ? 'slug_en' : 'slug_tr';
    const fallback = locale === 'en' ? 'slug_tr' : 'slug_en';

    const { data: primaryMatch, error: err1 } = await supabase
      .from('categories')
      .select(PUBLIC_CATEGORY_COLS)
      .eq('is_active', true)
      .eq(primary, slug)
      .maybeSingle();

    if (err1) throw new Error(err1.message);
    if (primaryMatch) return primaryMatch as Category;

    const { data: fallbackMatch, error: err2 } = await supabase
      .from('categories')
      .select(PUBLIC_CATEGORY_COLS)
      .eq('is_active', true)
      .eq(fallback, slug)
      .maybeSingle();

    if (err2) throw new Error(err2.message);
    return (fallbackMatch as Category | null) ?? null;
  }

  async getProducts(
    filters?: ProductFilters
  ): Promise<readonly ProductWithVariants[]> {
    const supabase = await createSupabaseServerClient();
    let query = supabase
      .from('products')
      .select(PUBLIC_PRODUCT_SELECT)
      .eq('is_active', true);

    if (filters?.categorySlug) {
      const cat = await this.getCategoryBySlug(
        filters.categorySlug,
        filters.locale ?? 'tr'
      );
      if (!cat) return [];
      query = query.eq('category_id', cat.id);
    }

    if (filters?.bestsellerOnly) {
      query = query.eq('is_bestseller', true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    let items = ((data ?? []) as Array<Record<string, unknown>>)
      .map(mapPublicProduct)
      .filter((p) => {
        if (filters?.size) {
          const target = filters.size;
          if (
            !p.variants.some((v) =>
              filters.inStockOnly
                ? v.size === target && v.stock_quantity > 0
                : v.size === target
            )
          ) {
            return false;
          }
        } else if (filters?.inStockOnly) {
          if (!p.variants.some((v) => v.stock_quantity > 0)) return false;
        }

        if (filters?.color) {
          const targetColor = normalizeTurkishSearch(filters.color);
          if (
            !p.variants.some(
              (v) =>
                normalizeTurkishSearch(v.color_tr) === targetColor ||
                normalizeTurkishSearch(v.color_en) === targetColor
            )
          ) {
            return false;
          }
        }

        const displayPrice = p.discount_price ?? p.base_price;
        if (filters?.minPrice !== undefined && displayPrice < filters.minPrice) {
          return false;
        }
        if (filters?.maxPrice !== undefined && displayPrice > filters.maxPrice) {
          return false;
        }

        if (filters?.search && filters.search.trim().length > 0) {
          const q = normalizeTurkishSearch(filters.search);
          const haystack = normalizeTurkishSearch(
            [
              p.name_tr,
              p.name_en,
              p.description_tr,
              p.description_en,
              p.material_tr,
              p.material_en,
              ...p.variants.map((v) => `${v.color_tr} ${v.color_en}`),
            ].join(' ')
          );
          if (!haystack.includes(q)) return false;
        }

        return true;
      });

    const sortOption = filters?.sort ?? 'recommended';
    items = [...items].sort((a, b) => {
      const priceA = a.discount_price ?? a.base_price;
      const priceB = b.discount_price ?? b.base_price;
      if (sortOption === 'price_asc') return priceA - priceB;
      if (sortOption === 'price_desc') return priceB - priceA;
      if (sortOption === 'newest') {
        return b.created_at.localeCompare(a.created_at);
      }
      return Number(b.is_bestseller) - Number(a.is_bestseller);
    });

    return items;
  }

  async getProductBySlug(
    slug: string,
    locale: Locale
  ): Promise<ProductWithVariants | null> {
    if (!SAFE_SLUG_PATTERN.test(slug)) return null;

    const supabase = await createSupabaseServerClient();
    const primary = locale === 'en' ? 'slug_en' : 'slug_tr';
    const fallback = locale === 'en' ? 'slug_tr' : 'slug_en';

    const { data: primaryMatch, error: err1 } = await supabase
      .from('products')
      .select(PUBLIC_PRODUCT_SELECT)
      .eq('is_active', true)
      .eq(primary, slug)
      .maybeSingle();

    if (err1) throw new Error(err1.message);
    if (primaryMatch) {
      return mapPublicProduct(primaryMatch as Record<string, unknown>);
    }

    const { data: fallbackMatch, error: err2 } = await supabase
      .from('products')
      .select(PUBLIC_PRODUCT_SELECT)
      .eq('is_active', true)
      .eq(fallback, slug)
      .maybeSingle();

    if (err2) throw new Error(err2.message);
    return fallbackMatch
      ? mapPublicProduct(fallbackMatch as Record<string, unknown>)
      : null;
  }

  async getVariantById(
    variantId: string
  ): Promise<{ product: Product; variant: ProductVariant } | null> {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from('product_variants')
      .select('*, product:products(*)')
      .eq('id', variantId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    const { product, ...variant } = data as ProductVariant & {
      product: Product;
    };
    return { product, variant };
  }

  async searchProducts(
    query: string,
    locale: Locale
  ): Promise<readonly ProductWithVariants[]> {
    return this.getProducts({ search: query, locale });
  }

  async updateVariantStock(
    variantId: string,
    stockQuantity: number
  ): Promise<boolean> {
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      return false;
    }
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from('product_variants')
      .update({ stock_quantity: stockQuantity })
      .eq('id', variantId)
      .select('id')
      .maybeSingle();

    if (error) throw new Error(error.message);
    return Boolean(data);
  }

  async upsertBulkProducts(
    entries: readonly UpsertProductPayload[]
  ): Promise<{ created: number; updated: number }> {
    const supabase = createSupabaseAdminClient();
    let created = 0;
    let updated = 0;

    for (const entry of entries) {
      const { data: existing } = await supabase
        .from('products')
        .select('id')
        .eq('slug_tr', entry.product.slug_tr)
        .maybeSingle();

      let productId = existing?.id as string | undefined;

      if (productId) {
        const { error: updateErr } = await supabase
          .from('products')
          .update(entry.product)
          .eq('id', productId);
        if (updateErr) throw new Error(updateErr.message);
        updated += 1;
      } else {
        const { data: inserted, error: insertErr } = await supabase
          .from('products')
          .insert(entry.product)
          .select('id')
          .single();
        if (insertErr) throw new Error(insertErr.message);
        productId = inserted.id as string;
        created += 1;
      }

      if (entry.variants.length > 0) {
        const variantRows = entry.variants.map((v) => ({
          ...v,
          product_id: productId,
        }));
        const { error: varErr } = await supabase
          .from('product_variants')
          .upsert(variantRows, { onConflict: 'sku' });
        if (varErr) throw new Error(varErr.message);
      }
    }

    return { created, updated };
  }
}
