import crypto from 'crypto';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  calculateLineTotal,
  calculateOrderTotals,
} from '@/lib/utils/pricing';
import { validateTurkishPhone } from '@/lib/utils/turkish';
import type {
  CreateOrderInput,
  CreateOrderResult,
  Order,
  OrderFilters,
} from '@/types/order';
import type { IOrderRepository } from '../types';
import { SupabaseCatalogRepository } from './catalog';

export class SupabaseOrderRepository implements IOrderRepository {
  private readonly catalog = new SupabaseCatalogRepository();

  async createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
    if (input.items.length === 0) {
      return {
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Order must contain at least one item.',
      };
    }

    const normalizedPhone = validateTurkishPhone(input.customerPhone);
    if (!normalizedPhone) {
      return {
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Invalid Turkish phone number.',
      };
    }

    const resolvedItems: Array<{
      variant_id: string;
      product_name_tr: string;
      product_name_en: string;
      color_tr: string;
      color_en: string;
      size: string;
      unit_price: number;
      quantity: number;
      total_price: number;
    }> = [];

    for (const reqItem of input.items) {
      if (!Number.isInteger(reqItem.quantity) || reqItem.quantity <= 0) {
        return {
          success: false,
          code: 'VALIDATION_ERROR',
          message: 'Item quantity must be a positive integer.',
          variantId: reqItem.variantId,
        };
      }

      const found = await this.catalog.getVariantById(reqItem.variantId);
      if (!found || !found.product.is_active) {
        return {
          success: false,
          code: 'INVALID_VARIANT',
          message: `Variant ${reqItem.variantId} not found.`,
          variantId: reqItem.variantId,
        };
      }

      const unitPrice =
        found.variant.price_override ??
        found.product.discount_price ??
        found.product.base_price;

      resolvedItems.push({
        variant_id: found.variant.id,
        product_name_tr: found.product.name_tr,
        product_name_en: found.product.name_en,
        color_tr: found.variant.color_tr,
        color_en: found.variant.color_en,
        size: found.variant.size,
        unit_price: unitPrice,
        quantity: reqItem.quantity,
        total_price: calculateLineTotal(unitPrice, reqItem.quantity),
      });
    }

    const totals = calculateOrderTotals(
      resolvedItems.map((i) => ({
        unitPrice: i.unit_price,
        quantity: i.quantity,
      })),
      input.paymentMethod
    );

    const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
    const orderNumber = `AYK-${new Date().getFullYear()}-${randomCode}`;

    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase.rpc('create_order_atomic', {
      p_order_data: {
        order_number: orderNumber,
        user_id: input.userId ?? '',
        payment_method: input.paymentMethod,
        subtotal: totals.subtotal,
        shipping_fee: totals.shippingFee,
        cod_fee: totals.codFee,
        total_amount: totals.totalAmount,
        currency: 'TRY',
        locale: input.locale,
        customer_name: input.customerName.trim(),
        customer_phone: normalizedPhone,
        customer_email: input.customerEmail?.trim() ?? '',
        shipping_address: input.shippingAddress,
        notes: input.notes?.trim() ?? '',
      },
      p_items: resolvedItems,
    });

    if (error) {
      if (error.message.includes('INSUFFICIENT_STOCK')) {
        return {
          success: false,
          code: 'OUT_OF_STOCK',
          message: error.message,
        };
      }
      throw new Error(error.message);
    }

    const createdId = (data as { order_id: string }).order_id;
    const createdOrder = await this.getOrderById(createdId);
    if (!createdOrder) {
      throw new Error('Failed to load newly created order.');
    }

    return { success: true, order: createdOrder };
  }

  async confirmOnlinePayment(
    orderId: string,
    providerId?: string
  ): Promise<boolean> {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase.rpc('confirm_online_order_atomic', {
      p_order_id: orderId,
      p_provider_id: providerId ?? null,
    });
    if (error) {
      if (error.message.includes('STOCK_EXHAUSTED_BEFORE_PAYMENT')) {
        return false;
      }
      throw new Error(error.message);
    }
    return Boolean(data);
  }

  async getOrderById(id: string): Promise<Order | null> {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return (data as Order | null) ?? null;
  }

  async getOrderByNumber(orderNumber: string): Promise<Order | null> {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .eq('order_number', orderNumber.trim().toUpperCase())
      .maybeSingle();

    if (error) throw new Error(error.message);
    return (data as Order | null) ?? null;
  }

  async getOrderByTracking(
    orderNumber: string,
    phone: string
  ): Promise<Order | null> {
    const normalizedPhone = validateTurkishPhone(phone);
    if (!normalizedPhone) return null;

    const order = await this.getOrderByNumber(orderNumber);
    if (!order || order.customer_phone !== normalizedPhone) return null;
    return order;
  }

  async listOrders(filters?: OrderFilters): Promise<readonly Order[]> {
    const supabase = createSupabaseAdminClient();
    let query = supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .order('created_at', { ascending: false });

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as Order[];
  }

  async updateTrackingNumber(
    orderId: string,
    trackingNumber: string
  ): Promise<boolean> {
    const cleaned = trackingNumber.trim();
    if (!cleaned) return false;

    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from('orders')
      .update({
        tracking_number: cleaned,
        status: 'shipped',
        shipped_at: new Date().toISOString(),
      })
      .eq('id', orderId)
      .neq('status', 'cancelled')
      .neq('status', 'delivered')
      .select('id')
      .maybeSingle();

    if (error) throw new Error(error.message);
    return Boolean(data);
  }

  async markArasExported(orderIds: readonly string[]): Promise<void> {
    if (orderIds.length === 0) return;
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase
      .from('orders')
      .update({ aras_export_status: true })
      .in('id', [...orderIds]);

    if (error) throw new Error(error.message);
  }

  async cancelOrder(orderId: string): Promise<boolean> {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase.rpc('restore_order_stock', {
      p_order_id: orderId,
    });
    if (error) throw new Error(error.message);
    return Boolean(data);
  }
}
