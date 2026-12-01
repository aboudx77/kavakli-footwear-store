import type { EuShoeSize, Locale } from './catalog';

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'online_card' | 'cash_on_delivery';

export type PaymentStatus = 'pending' | 'paid' | 'failed';

export interface ShippingAddress {
  readonly city: string;
  readonly district: string;
  readonly neighborhood: string;
  readonly postal_code: string;
  readonly address_line: string;
}

export interface OrderItem {
  readonly id: string;
  readonly order_id: string;
  readonly variant_id: string;
  readonly product_name_tr: string;
  readonly product_name_en: string;
  readonly color_tr: string;
  readonly color_en: string;
  readonly size: EuShoeSize;
  readonly unit_price: number;
  readonly quantity: number;
  readonly total_price: number;
}

export interface Order {
  readonly id: string;
  readonly order_number: string;
  readonly user_id: string | null;
  status: OrderStatus;
  readonly payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_provider_id: string | null;
  readonly subtotal: number;
  readonly shipping_fee: number;
  readonly cod_fee: number;
  readonly total_amount: number;
  readonly currency: 'TRY';
  readonly locale: Locale;
  tracking_number: string | null;
  readonly shipping_carrier: 'aras';
  aras_export_status: boolean;
  shipped_at: string | null;
  readonly customer_name: string;
  readonly customer_phone: string;
  readonly customer_email: string | null;
  readonly shipping_address: ShippingAddress;
  readonly notes: string | null;
  readonly created_at: string;
  readonly items: readonly OrderItem[];
}

export interface CheckoutLineRequest {
  readonly variantId: string;
  readonly quantity: number;
}

export interface CreateOrderInput {
  readonly userId?: string | null;
  readonly paymentMethod: PaymentMethod;
  readonly locale: Locale;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly customerEmail?: string | null;
  readonly shippingAddress: ShippingAddress;
  readonly notes?: string | null;
  readonly items: readonly CheckoutLineRequest[];
}

export type CreateOrderResult =
  | {
      readonly success: true;
      readonly order: Order;
    }
  | {
      readonly success: false;
      readonly code: 'OUT_OF_STOCK' | 'INVALID_VARIANT' | 'VALIDATION_ERROR';
      readonly message: string;
      readonly variantId?: string;
    };

export interface OrderFilters {
  readonly status?: OrderStatus;
  readonly limit?: number;
}
