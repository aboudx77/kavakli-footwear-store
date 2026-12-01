import {
  buildInitialCatalogCategories,
  buildInitialCatalogProducts,
} from '@/data/catalog';
import { normalizeTurkishSearch } from '@/lib/utils/turkish';
import type {
  Category,
  Locale,
  Product,
  ProductFilters,
  ProductVariant,
  ProductWithVariants,
} from '@/types/catalog';
import type { Order } from '@/types/order';
import type { ICatalogRepository, UpsertProductPayload } from '../types';

export interface LocalMemoryStore {
  categories: Category[];
  products: ProductWithVariants[];
  orders: Order[];
  orderSeq: number;
}

const globalForStore = globalThis as unknown as {
  __kavakliLocalStore?: LocalMemoryStore;
};

function createSeedStore(): LocalMemoryStore {
  return {
    categories: buildInitialCatalogCategories(),
    products: buildInitialCatalogProducts(),
    orders: [],
    orderSeq: 1001,
  };
}

export function getLocalStore(): LocalMemoryStore {
  if (!globalForStore.__kavakliLocalStore) {
    globalForStore.__kavakliLocalStore = createSeedStore();
  }
  return globalForStore.__kavakliLocalStore;
}

export function resetLocalStore(): void {
  globalForStore.__kavakliLocalStore = createSeedStore();
}

export function cloneCategory(category: Category): Category {
  return { ...category };
}

export function cloneVariant(variant: ProductVariant): ProductVariant {
  return {
    ...variant,
    images: [...variant.images],
  };
}

export function cloneProduct(product: Product): Product {
  return {
    ...product,
    images: [...product.images],
  };
}

export function cloneProductWithVariants(
  product: ProductWithVariants,
  category?: Category
): ProductWithVariants {
  return {
    ...product,
    images: [...product.images],
    category: category ? cloneCategory(category) : product.category ? cloneCategory(product.category) : undefined,
    variants: product.variants.map(cloneVariant),
  };
}

/**
 * Internal mutable lookup shared exclusively between LocalCatalogRepository
 * and LocalOrderRepository inside the same module boundary.
 */
export function getMutableVariantRef(
  variantId: string
): { product: ProductWithVariants; variant: ProductVariant } | null {
  const store = getLocalStore();
  for (const product of store.products) {
    const variant = product.variants.find((v) => v.id === variantId);
    if (variant) {
      return { product, variant };
    }
  }
  return null;
}

export function getEffectiveVariantPrice(
  product: Product,
  variant: ProductVariant
): number {
  return variant.price_override ?? product.discount_price ?? product.base_price;
}

function getProductDisplayPrice(product: Product): number {
  return product.discount_price ?? product.base_price;
}

export class LocalCatalogRepository implements ICatalogRepository {
  async getCategories(): Promise<readonly Category[]> {
    const store = getLocalStore();
    return store.categories
      .filter((c) => c.is_active)
      .sort((a, b) => a.display_order - b.display_order)
      .map(cloneCategory);
  }

  async getCategoryBySlug(
    slug: string,
    locale: Locale
  ): Promise<Category | null> {
    const store = getLocalStore();
    const found = store.categories.find((c) => {
      if (!c.is_active) return false;
      return locale === 'en'
        ? c.slug_en === slug || c.slug_tr === slug
        : c.slug_tr === slug || c.slug_en === slug;
    });
    return found ? cloneCategory(found) : null;
  }

  async getProducts(
    filters?: ProductFilters
  ): Promise<readonly ProductWithVariants[]> {
    const store = getLocalStore();
    const categoryMap = new Map(store.categories.map((c) => [c.id, c]));

    let items = store.products
      .filter((p) => p.is_active)
      .map((p) => cloneProductWithVariants(p, categoryMap.get(p.category_id)));

    if (filters?.categorySlug) {
      const targetCat = await this.getCategoryBySlug(
        filters.categorySlug,
        filters.locale ?? 'tr'
      );
      if (!targetCat) return [];
      items = items.filter((p) => p.category_id === targetCat.id);
    }

    if (filters?.bestsellerOnly) {
      items = items.filter((p) => p.is_bestseller);
    }

    if (filters?.size) {
      const targetSize = filters.size;
      items = items.filter((p) =>
        p.variants.some((v) =>
          filters.inStockOnly
            ? v.size === targetSize && v.stock_quantity > 0
            : v.size === targetSize
        )
      );
    } else if (filters?.inStockOnly) {
      items = items.filter((p) => p.variants.some((v) => v.stock_quantity > 0));
    }

    if (filters?.color) {
      const targetColor = normalizeTurkishSearch(filters.color);
      items = items.filter((p) =>
        p.variants.some(
          (v) =>
            normalizeTurkishSearch(v.color_tr) === targetColor ||
            normalizeTurkishSearch(v.color_en) === targetColor
        )
      );
    }

    if (filters?.minPrice !== undefined) {
      const min = filters.minPrice;
      items = items.filter((p) => getProductDisplayPrice(p) >= min);
    }

    if (filters?.maxPrice !== undefined) {
      const max = filters.maxPrice;
      items = items.filter((p) => getProductDisplayPrice(p) <= max);
    }

    if (filters?.search && filters.search.trim().length > 0) {
      const q = normalizeTurkishSearch(filters.search);
      items = items.filter((p) => {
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
        return haystack.includes(q);
      });
    }

    const sortOption = filters?.sort ?? 'recommended';
    items.sort((a, b) => {
      if (sortOption === 'price_asc') {
        return getProductDisplayPrice(a) - getProductDisplayPrice(b);
      }
      if (sortOption === 'price_desc') {
        return getProductDisplayPrice(b) - getProductDisplayPrice(a);
      }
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
    const store = getLocalStore();
    const categoryMap = new Map(store.categories.map((c) => [c.id, c]));
    const found = store.products.find((p) => {
      if (!p.is_active) return false;
      return locale === 'en'
        ? p.slug_en === slug || p.slug_tr === slug
        : p.slug_tr === slug || p.slug_en === slug;
    });
    if (!found) return null;
    return cloneProductWithVariants(found, categoryMap.get(found.category_id));
  }

  async getVariantById(
    variantId: string
  ): Promise<{ product: Product; variant: ProductVariant } | null> {
    const found = getMutableVariantRef(variantId);
    if (!found) return null;
    return {
      product: cloneProduct(found.product),
      variant: cloneVariant(found.variant),
    };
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
    const found = getMutableVariantRef(variantId);
    if (!found) return false;
    found.variant.stock_quantity = stockQuantity;
    return true;
  }

  async upsertBulkProducts(
    entries: readonly UpsertProductPayload[]
  ): Promise<{ created: number; updated: number }> {
    const store = getLocalStore();
    let created = 0;
    let updated = 0;

    for (const entry of entries) {
      const existingIndex = store.products.findIndex(
        (p) => p.slug_tr === entry.product.slug_tr
      );
      if (existingIndex >= 0) {
        const existing = store.products[existingIndex];
        const mergedVariants: ProductVariant[] =
          existing.variants.map(cloneVariant);

        for (const incomingVar of entry.variants) {
          const vIdx = mergedVariants.findIndex(
            (v) => v.sku === incomingVar.sku
          );
          if (vIdx >= 0) {
            mergedVariants[vIdx] = {
              ...mergedVariants[vIdx],
              ...incomingVar,
              images: [...incomingVar.images],
            };
          } else {
            mergedVariants.push({
              ...incomingVar,
              id: incomingVar.id ?? crypto.randomUUID(),
              product_id: existing.id,
              images: [...incomingVar.images],
            });
          }
        }

        store.products[existingIndex] = {
          ...existing,
          ...entry.product,
          id: existing.id,
          images: [...entry.product.images],
          variants: mergedVariants,
        };
        updated += 1;
      } else {
        const productId = entry.product.id ?? crypto.randomUUID();
        const newVariants: ProductVariant[] = entry.variants.map((v) => ({
          ...v,
          id: v.id ?? crypto.randomUUID(),
          product_id: productId,
          images: [...v.images],
        }));

        store.products.push({
          ...entry.product,
          id: productId,
          images: [...entry.product.images],
          created_at: new Date().toISOString(),
          variants: newVariants,
        });
        created += 1;
      }
    }

    return { created, updated };
  }
}
