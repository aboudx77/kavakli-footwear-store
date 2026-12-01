import { NextResponse } from 'next/server';
import { getOrderRepository } from '@/lib/repositories';
import {
  checkRateLimit,
  getClientIp,
  getRetryAfterSeconds,
} from '@/lib/utils/rate-limit';
import { orderTrackingSchema } from '@/lib/validations/checkout';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`track:${ip}`, {
    limit: 12,
    windowMs: 60_000,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'RATE_LIMITED' },
      {
        status: 429,
        headers: { 'Retry-After': String(getRetryAfterSeconds(limit.resetAt)) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = orderTrackingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'VALIDATION_ERROR' }, { status: 400 });
  }

  const order = await getOrderRepository().getOrderByTracking(
    parsed.data.orderNumber,
    parsed.data.phone
  );

  // Generic 404 prevents order number enumeration or phone probing
  if (!order) {
    return NextResponse.json({ error: 'ORDER_NOT_FOUND' }, { status: 404 });
  }

  return NextResponse.json({
    order: {
      orderNumber: order.order_number,
      status: order.status,
      paymentMethod: order.payment_method,
      paymentStatus: order.payment_status,
      subtotal: order.subtotal,
      shippingFee: order.shipping_fee,
      codFee: order.cod_fee,
      totalAmount: order.total_amount,
      currency: order.currency,
      locale: order.locale,
      shippingCarrier: order.shipping_carrier,
      trackingNumber: order.tracking_number,
      shippedAt: order.shipped_at,
      createdAt: order.created_at,
      shippingCity: order.shipping_address.city,
      shippingDistrict: order.shipping_address.district,
      items: order.items.map((item) => ({
        id: item.id,
        productNameTr: item.product_name_tr,
        productNameEn: item.product_name_en,
        colorTr: item.color_tr,
        colorEn: item.color_en,
        size: item.size,
        unitPrice: item.unit_price,
        quantity: item.quantity,
        totalPrice: item.total_price,
      })),
    },
  });
}
