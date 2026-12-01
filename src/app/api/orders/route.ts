import { NextResponse } from 'next/server';
import {
  createSandboxAuthorizeToken,
  getActivePaymentProvider,
} from '@/lib/payment/adapter';
import { getDataProvider, getOrderRepository } from '@/lib/repositories';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  checkRateLimit,
  getClientIp,
  getRetryAfterSeconds,
} from '@/lib/utils/rate-limit';
import { checkoutSchema } from '@/lib/validations/checkout';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`orders:${ip}`, {
    limit: 15,
    windowMs: 60_000,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'RATE_LIMITED', message: 'Too many requests' },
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

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'VALIDATION_ERROR',
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  let userId: string | null = null;

  if (getDataProvider() === 'supabase') {
    try {
      const supabase = await createSupabaseServerClient();
      const { data } = await supabase.auth.getUser();
      userId = data.user?.id ?? null;
    } catch {
      userId = null;
    }
  }

  const orderRepo = getOrderRepository();
  const result = await orderRepo.createOrder({
    userId,
    paymentMethod: input.paymentMethod,
    locale: input.locale,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    customerEmail: input.customerEmail || null,
    shippingAddress: input.shippingAddress,
    notes: input.notes || null,
    items: input.items,
  });

  if (!result.success) {
    const status = result.code === 'OUT_OF_STOCK' ? 409 : 400;
    return NextResponse.json(
      {
        error: result.code,
        message: result.message,
        variantId: result.variantId,
      },
      { status }
    );
  }

  const { order } = result;
  const provider = getActivePaymentProvider();
  const isLocalSandbox =
    order.payment_method === 'online_card' && getDataProvider() === 'local';

  return NextResponse.json(
    {
      order: {
        id: order.id,
        order_number: order.order_number,
        status: order.status,
        payment_method: order.payment_method,
        payment_status: order.payment_status,
        subtotal: order.subtotal,
        shipping_fee: order.shipping_fee,
        cod_fee: order.cod_fee,
        total_amount: order.total_amount,
        currency: order.currency,
        locale: order.locale,
        items: order.items,
      },
      nextAction:
        order.payment_method === 'cash_on_delivery'
          ? 'complete'
          : isLocalSandbox
            ? '3ds_sandbox'
            : 'provider_redirect',
      paymentProvider: provider,
      sandboxToken: isLocalSandbox
        ? createSandboxAuthorizeToken(order.id, order.order_number)
        : undefined,
    },
    { status: 201 }
  );
}
