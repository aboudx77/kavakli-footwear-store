import {
  calculateLineTotal,
  calculateOrderTotals,
} from '@/lib/utils/pricing';
import { validateTurkishPhone } from '@/lib/utils/turkish';
import type { Product, ProductVariant } from '@/types/catalog';
import type {
  CreateOrderInput,
  CreateOrderResult,
  Order,
  OrderFilters,
  OrderItem,
} from '@/types/order';
import type { IOrderRepository } from '../types';
import {
  getEffectiveVariantPrice,
  getLocalStore,
  getMutableVariantRef,
} from './catalog';

function cloneOrder(order: Order): Order {
  return {
    ...order,
    shipping_address: { ...order.shipping_address },
    items: order.items.map((item) => ({ ...item })),
  };
}

export class LocalOrderRepository implements IOrderRepository {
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

    const resolvedLines: Array<{
      product: Product;
      variant: ProductVariant;
      unitPrice: number;
      quantity: number;
      totalPrice: number;
    }> = [];

    // Aggregate quantities per variant to prevent split-line oversell bypass
    const requestedPerVariant = new Map<string, number>();
    for (const reqItem of input.items) {
      if (!Number.isInteger(reqItem.quantity) || reqItem.quantity <= 0) {
        return {
          success: false,
          code: 'VALIDATION_ERROR',
          message: 'Item quantity must be a positive integer.',
          variantId: reqItem.variantId,
        };
      }
      requestedPerVariant.set(
        reqItem.variantId,
        (requestedPerVariant.get(reqItem.variantId) ?? 0) + reqItem.quantity
      );
    }

    for (const [variantId, totalQty] of requestedPerVariant.entries()) {
      const found = getMutableVariantRef(variantId);
      if (!found || !found.product.is_active) {
        return {
          success: false,
          code: 'INVALID_VARIANT',
          message: `Variant ${variantId} not found.`,
          variantId,
        };
      }
      if (found.variant.stock_quantity < totalQty) {
        return {
          success: false,
          code: 'OUT_OF_STOCK',
          message: `Insufficient stock for ${found.variant.sku}.`,
          variantId: found.variant.id,
        };
      }
    }

    for (const reqItem of input.items) {
      const found = getMutableVariantRef(reqItem.variantId)!;
      const unitPrice = getEffectiveVariantPrice(found.product, found.variant);
      resolvedLines.push({
        product: found.product,
        variant: found.variant,
        unitPrice,
        quantity: reqItem.quantity,
        totalPrice: calculateLineTotal(unitPrice, reqItem.quantity),
      });
    }

    const totals = calculateOrderTotals(
      resolvedLines.map((l) => ({
        unitPrice: l.unitPrice,
        quantity: l.quantity,
      })),
      input.paymentMethod
    );

    const store = getLocalStore();
    const orderId = crypto.randomUUID();
    const orderNumber = `AYK-2026-${store.orderSeq++}`;

    // Cash on delivery decrements immediately; online_card waits for verified webhook
    if (input.paymentMethod === 'cash_on_delivery') {
      for (const line of resolvedLines) {
        line.variant.stock_quantity -= line.quantity;
      }
    }

    const orderItems: OrderItem[] = resolvedLines.map((line) => ({
      id: crypto.randomUUID(),
      order_id: orderId,
      variant_id: line.variant.id,
      product_name_tr: line.product.name_tr,
      product_name_en: line.product.name_en,
      color_tr: line.variant.color_tr,
      color_en: line.variant.color_en,
      size: line.variant.size,
      unit_price: line.unitPrice,
      quantity: line.quantity,
      total_price: line.totalPrice,
    }));

    const newOrder: Order = {
      id: orderId,
      order_number: orderNumber,
      user_id: input.userId ?? null,
      status:
        input.paymentMethod === 'cash_on_delivery' ? 'preparing' : 'pending',
      payment_method: input.paymentMethod,
      payment_status: 'pending',
      payment_provider_id: null,
      subtotal: totals.subtotal,
      shipping_fee: totals.shippingFee,
      cod_fee: totals.codFee,
      total_amount: totals.totalAmount,
      currency: 'TRY',
      locale: input.locale,
      tracking_number: null,
      shipping_carrier: 'aras',
      aras_export_status: false,
      shipped_at: null,
      customer_name: input.customerName.trim(),
      customer_phone: normalizedPhone,
      customer_email: input.customerEmail?.trim() || null,
      shipping_address: { ...input.shippingAddress },
      notes: input.notes?.trim() || null,
      created_at: new Date().toISOString(),
      items: orderItems,
    };

    store.orders.unshift(newOrder);
    return { success: true, order: cloneOrder(newOrder) };
  }

  async confirmOnlinePayment(
    orderId: string,
    providerId?: string
  ): Promise<boolean> {
    const store = getLocalStore();
    const order = store.orders.find((o) => o.id === orderId);
    if (
      !order ||
      order.payment_method !== 'online_card' ||
      order.payment_status === 'paid' ||
      order.status === 'cancelled'
    ) {
      return false;
    }

    const neededPerVariant = new Map<string, number>();
    for (const item of order.items) {
      neededPerVariant.set(
        item.variant_id,
        (neededPerVariant.get(item.variant_id) ?? 0) + item.quantity
      );
    }

    const resolvedVariants: Array<{ variant: ProductVariant; qty: number }> =
      [];
    for (const [variantId, qty] of neededPerVariant.entries()) {
      const found = getMutableVariantRef(variantId);
      if (!found || found.variant.stock_quantity < qty) {
        return false;
      }
      resolvedVariants.push({ variant: found.variant, qty });
    }

    for (const entry of resolvedVariants) {
      entry.variant.stock_quantity -= entry.qty;
    }

    order.status = 'paid';
    order.payment_status = 'paid';
    if (providerId) {
      order.payment_provider_id = providerId;
    }

    return true;
  }

  async getOrderById(id: string): Promise<Order | null> {
    const store = getLocalStore();
    const found = store.orders.find((o) => o.id === id);
    return found ? cloneOrder(found) : null;
  }

  async getOrderByNumber(orderNumber: string): Promise<Order | null> {
    const store = getLocalStore();
    const normalized = orderNumber.trim().toUpperCase();
    const found = store.orders.find(
      (o) => o.order_number.toUpperCase() === normalized
    );
    return found ? cloneOrder(found) : null;
  }

  async getOrderByTracking(
    orderNumber: string,
    phone: string
  ): Promise<Order | null> {
    const normalizedPhone = validateTurkishPhone(phone);
    if (!normalizedPhone) return null;

    const order = await this.getOrderByNumber(orderNumber);
    if (!order || order.customer_phone !== normalizedPhone) {
      return null;
    }
    return order;
  }

  async listOrders(filters?: OrderFilters): Promise<readonly Order[]> {
    const store = getLocalStore();
    let list = store.orders.map(cloneOrder);
    if (filters?.status) {
      list = list.filter((o) => o.status === filters.status);
    }
    if (filters?.limit) {
      list = list.slice(0, filters.limit);
    }
    return list;
  }

  async updateTrackingNumber(
    orderId: string,
    trackingNumber: string
  ): Promise<boolean> {
    const store = getLocalStore();
    const order = store.orders.find((o) => o.id === orderId);
    const cleaned = trackingNumber.trim();
    if (
      !order ||
      !cleaned ||
      order.status === 'cancelled' ||
      order.status === 'delivered'
    ) {
      return false;
    }

    order.tracking_number = cleaned;
    order.status = 'shipped';
    order.shipped_at = new Date().toISOString();
    return true;
  }

  async markArasExported(orderIds: readonly string[]): Promise<void> {
    const store = getLocalStore();
    const idSet = new Set(orderIds);
    for (const order of store.orders) {
      if (idSet.has(order.id)) {
        order.aras_export_status = true;
      }
    }
  }

  async cancelOrder(orderId: string): Promise<boolean> {
    const store = getLocalStore();
    const order = store.orders.find((o) => o.id === orderId);
    if (!order) return false;

    if (
      order.status === 'shipped' ||
      order.status === 'delivered' ||
      order.status === 'cancelled'
    ) {
      return false;
    }

    if (order.status !== 'paid' && order.status !== 'preparing') {
      order.status = 'cancelled';
      return false;
    }

    for (const item of order.items) {
      const found = getMutableVariantRef(item.variant_id);
      if (found) {
        found.variant.stock_quantity += item.quantity;
      }
    }

    order.status = 'cancelled';
    return true;
  }
}
