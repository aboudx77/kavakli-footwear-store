export type Locale = 'tr' | 'en';

export type EuShoeSize =
  | '36'
  | '37'
  | '38'
  | '39'
  | '40'
  | '41'
  | '42'
  | '43'
  | '44'
  | '45';

export const EU_SHOE_SIZES: readonly EuShoeSize[] = [
  '36',
  '37',
  '38',
  '39',
  '40',
  '41',
  '42',
  '43',
  '44',
  '45',
] as const;

export interface Category {
  readonly id: string;
  readonly name_tr: string;
  readonly name_en: string;
  readonly slug_tr: string;
  readonly slug_en: string;
  readonly image_url: string;
  readonly display_order: number;
  readonly is_active: boolean;
}

export interface ProductVariant {
  readonly id: string;
  readonly product_id: string;
  readonly color_tr: string;
  readonly color_en: string;
  readonly color_code: string;
  readonly size: EuShoeSize;
  readonly sku: string;
  readonly barcode: string | null;
  stock_quantity: number;
  readonly purchase_price: number;
  readonly price_override: number | null;
  readonly images: readonly string[];
}

export interface Product {
  readonly id: string;
  readonly category_id: string;
  readonly name_tr: string;
  readonly name_en: string;
  readonly slug_tr: string;
  readonly slug_en: string;
  readonly description_tr: string;
  readonly description_en: string;
  readonly material_tr: string;
  readonly material_en: string;
  readonly purchase_price: number;
  readonly base_price: number;
  readonly discount_price: number | null;
  readonly featured_image: string;
  readonly images: readonly string[];
  readonly is_bestseller: boolean;
  readonly is_active: boolean;
  readonly created_at: string;
}

export interface ProductWithVariants extends Product {
  readonly category?: Category;
  readonly variants: readonly ProductVariant[];
}

export type ProductSortOption =
  | 'recommended'
  | 'price_asc'
  | 'price_desc'
  | 'newest';

export interface ProductFilters {
  readonly categorySlug?: string;
  readonly size?: EuShoeSize;
  readonly color?: string;
  readonly minPrice?: number;
  readonly maxPrice?: number;
  readonly inStockOnly?: boolean;
  readonly bestsellerOnly?: boolean;
  readonly sort?: ProductSortOption;
  readonly search?: string;
  readonly locale?: Locale;
}
