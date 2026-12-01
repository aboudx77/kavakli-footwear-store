import type {
  Category,
  Locale,
  Product,
  ProductFilters,
  ProductVariant,
  ProductWithVariants,
} from '@/types/catalog';
import type {
  CreateOrderInput,
  CreateOrderResult,
  Order,
  OrderFilters,
} from '@/types/order';

export interface UpsertProductPayload {
  readonly product: Omit<Product, 'id' | 'created_at'> & { id?: string };
  readonly variants: readonly (Omit<ProductVariant, 'id' | 'product_id'> & {
    id?: string;
  })[];
}

export interface ICatalogRepository {
  getCategories(): Promise<readonly Category[]>;
  getCategoryBySlug(slug: string, locale: Locale): Promise<Category | null>;
  getProducts(filters?: ProductFilters): Promise<readonly ProductWithVariants[]>;
  getProductBySlug(
    slug: string,
    locale: Locale
  ): Promise<ProductWithVariants | null>;
  getVariantById(variantId: string): Promise<{
    product: Product;
    variant: ProductVariant;
  } | null>;
  searchProducts(
    query: string,
    locale: Locale
  ): Promise<readonly ProductWithVariants[]>;
  upsertBulkProducts(
    entries: readonly UpsertProductPayload[]
  ): Promise<{ created: number; updated: number }>;
  updateVariantStock(
    variantId: string,
    stockQuantity: number
  ): Promise<boolean>;
}

export interface IOrderRepository {
  createOrder(input: CreateOrderInput): Promise<CreateOrderResult>;
  confirmOnlinePayment(
    orderId: string,
    providerId?: string
  ): Promise<boolean>;
  getOrderById(id: string): Promise<Order | null>;
  getOrderByNumber(orderNumber: string): Promise<Order | null>;
  getOrderByTracking(
    orderNumber: string,
    phone: string
  ): Promise<Order | null>;
  listOrders(filters?: OrderFilters): Promise<readonly Order[]>;
  updateTrackingNumber(
    orderId: string,
    trackingNumber: string
  ): Promise<boolean>;
  markArasExported(orderIds: readonly string[]): Promise<void>;
  cancelOrder(orderId: string): Promise<boolean>;
}
