import { beforeEach, describe, expect, it } from 'vitest';
import { POST as reconcileCartPost } from '@/app/api/cart/reconcile/route';
import { POST as createOrderPost } from '@/app/api/orders/route';
import { POST as trackOrderPost } from '@/app/api/orders/track/route';
import { POST as sandboxAuthorizePost } from '@/app/api/payment/sandbox-authorize/route';
import { POST as webhookPost } from '@/app/api/payment/webhook/route';
import { resetLocalStore } from '@/lib/repositories/local/catalog';
import { getCatalogRepository, getOrderRepository } from '@/lib/repositories';
import {
  signWebhookPayload,
  verifyPaymentWebhookSignature,
} from '@/lib/payment/adapter';
import { resetRateLimits } from '@/lib/utils/rate-limit';
import { checkoutSchema } from '@/lib/validations/checkout';

async function getSampleInStockVariant() {
  const catalog = getCatalogRepository();
  const products = await catalog.getProducts({ locale: 'tr' });
  for (const product of products) {
    const variant = product.variants.find((v) => v.stock_quantity >= 3);
    if (variant) {
      return { product, variant };
    }
  }
  throw new Error('Expected seeded catalog to contain an in-stock variant');
}

function buildValidCheckoutPayload(
  variantId: string,
  paymentMethod: 'online_card' | 'cash_on_delivery' = 'cash_on_delivery'
) {
  return {
    customerName: 'Mehmet Yılmaz',
    customerPhone: '0532 123 45 67',
    customerEmail: 'mehmet@example.com',
    shippingAddress: {
      city: 'İstanbul',
      district: 'Kadıköy',
      neighborhood: 'Moda Mahallesi',
      postal_code: '34710',
      address_line: 'Bahariye Caddesi No: 24 Daire: 5',
    },
    notes: 'Kapı ziline basınız',
    paymentMethod,
    locale: 'tr' as const,
    acceptPreInfo: true as const,
    acceptDistanceSales: true as const,
    acceptKvkk: true as const,
    items: [{ variantId, quantity: 1 }],
  };
}

describe('Checkout validation, price authority & HMAC webhook', () => {
  beforeEach(() => {
    resetLocalStore();
    resetRateLimits();
  });

  it('rejects invalid Turkish phone, invalid city/district, and missing legal consents', () => {
    const valid = buildValidCheckoutPayload('dummy-variant');

    const badPhone = checkoutSchema.safeParse({
      ...valid,
      customerPhone: '12345',
    });
    expect(badPhone.success).toBe(false);

    const badDistrict = checkoutSchema.safeParse({
      ...valid,
      shippingAddress: {
        ...valid.shippingAddress,
        city: 'İstanbul',
        district: 'Çankaya', // Ankara district, invalid under İstanbul
      },
    });
    expect(badDistrict.success).toBe(false);

    const missingConsent = checkoutSchema.safeParse({
      ...valid,
      acceptDistanceSales: false,
    });
    expect(missingConsent.success).toBe(false);
  });

  it('ignores client-spoofed prices & cod_fee and calculates authoritative server totals', async () => {
    const { product, variant } = await getSampleInStockVariant();
    const expectedUnitPrice =
      variant.price_override ?? product.discount_price ?? product.base_price;

    const spoofedBody = {
      ...buildValidCheckoutPayload(variant.id, 'cash_on_delivery'),
      subtotal: 1,
      shippingFee: 0,
      codFee: 0,
      totalAmount: 1,
      unitPrice: 1,
      items: [{ variantId: variant.id, quantity: 1, unitPrice: 1, price: 1 }],
    };

    const req = new Request('http://localhost:3000/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.1' },
      body: JSON.stringify(spoofedBody),
    });

    const res = await createOrderPost(req);
    expect(res.status).toBe(201);

    const data = (await res.json()) as {
      order: {
        order_number: string;
        subtotal: number;
        cod_fee: number;
        total_amount: number;
      };
    };

    expect(data.order.subtotal).toBe(expectedUnitPrice);
    expect(data.order.cod_fee).toBe(49);
    expect(data.order.total_amount).toBeGreaterThanOrEqual(expectedUnitPrice + 49);
  });

  it('rejects forged or missing HMAC-SHA256 webhook signatures with HTTP 401', async () => {
    const rawBody = JSON.stringify({
      orderId: '00000000-0000-0000-0000-000000000001',
      providerId: 'tx-forged',
      status: 'success',
    });

    const missingHeaderReq = new Request(
      'http://localhost:3000/api/payment/webhook',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: rawBody,
      }
    );
    const missingRes = await webhookPost(missingHeaderReq);
    expect(missingRes.status).toBe(401);

    const forgedReq = new Request(
      'http://localhost:3000/api/payment/webhook',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-payment-signature': 'deadbeef'.repeat(8),
        },
        body: rawBody,
      }
    );
    const forgedRes = await webhookPost(forgedReq);
    expect(forgedRes.status).toBe(401);

    // Malformed short & oversized lengths must never throw RangeError (500) in timingSafeEqual
    for (const badSig of ['short', 'x'.repeat(200), '   ']) {
      const malformedRes = await webhookPost(
        new Request('http://localhost:3000/api/payment/webhook', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-payment-signature': badSig,
          },
          body: rawBody,
        })
      );
      expect(malformedRes.status).toBe(401);
    }

    // Fail-closed secret check when DATA_PROVIDER=supabase and webhook secrets are missing
    const prevProvider = process.env.DATA_PROVIDER;
    const prevIyzicoSecret = process.env.IYZICO_SECRET_KEY;
    const prevWebhookSecret = process.env.IYZICO_WEBHOOK_SECRET;
    try {
      process.env.DATA_PROVIDER = 'supabase';
      delete process.env.IYZICO_SECRET_KEY;
      delete process.env.IYZICO_WEBHOOK_SECRET;
      expect(
        verifyPaymentWebhookSignature(rawBody, '0'.repeat(64), 'iyzico')
      ).toBe(false);
    } finally {
      process.env.DATA_PROVIDER = prevProvider;
      if (prevIyzicoSecret !== undefined) process.env.IYZICO_SECRET_KEY = prevIyzicoSecret;
      if (prevWebhookSecret !== undefined) process.env.IYZICO_WEBHOOK_SECRET = prevWebhookSecret;
    }
  });

  it('confirms online_card order on valid HMAC signature and is idempotent on duplicate callbacks', async () => {
    const { variant } = await getSampleInStockVariant();
    const initialStock = variant.stock_quantity;

    const createReq = new Request('http://localhost:3000/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.2' },
      body: JSON.stringify(buildValidCheckoutPayload(variant.id, 'online_card')),
    });
    const createRes = await createOrderPost(createReq);
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      order: { id: string; order_number: string; status: string };
    };

    // Stock must remain untouched before webhook confirms online payment
    const beforeWebhook = await getCatalogRepository().getVariantById(variant.id);
    expect(beforeWebhook?.variant.stock_quantity).toBe(initialStock);

    const rawWebhookBody = JSON.stringify({
      orderId: created.order.id,
      providerId: 'iyzico-tx-998877',
      status: 'success',
    });
    const signature = signWebhookPayload(rawWebhookBody);

    const firstWebhook = await webhookPost(
      new Request('http://localhost:3000/api/payment/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-payment-signature': signature,
        },
        body: rawWebhookBody,
      })
    );
    expect(firstWebhook.status).toBe(200);
    const firstJson = (await firstWebhook.json()) as { confirmed: boolean };
    expect(firstJson.confirmed).toBe(true);

    const afterFirst = await getCatalogRepository().getVariantById(variant.id);
    expect(afterFirst?.variant.stock_quantity).toBe(initialStock - 1);

    // Duplicate callback must remain idempotent and NOT decrement stock twice
    const duplicateWebhook = await webhookPost(
      new Request('http://localhost:3000/api/payment/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-payment-signature': signature,
        },
        body: rawWebhookBody,
      })
    );
    expect(duplicateWebhook.status).toBe(200);
    const dupJson = (await duplicateWebhook.json()) as {
      alreadyConfirmed?: boolean;
    };
    expect(dupJson.alreadyConfirmed).toBe(true);

    const afterDup = await getCatalogRepository().getVariantById(variant.id);
    expect(afterDup?.variant.stock_quantity).toBe(initialStock - 1);

    // Verify order tracking denies wrong phone and returns sanitized record on match
    const badTrack = await trackOrderPost(
      new Request('http://localhost:3000/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.2' },
        body: JSON.stringify({
          orderNumber: created.order.order_number,
          phone: '05559998877',
        }),
      })
    );
    expect(badTrack.status).toBe(404);

    const goodTrack = await trackOrderPost(
      new Request('http://localhost:3000/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.2' },
        body: JSON.stringify({
          orderNumber: created.order.order_number,
          phone: '0532 123 45 67',
        }),
      })
    );
    expect(goodTrack.status).toBe(200);
    const trackedOrder = (await goodTrack.json()) as {
      order: { status: string; orderNumber: string };
    };
    expect(trackedOrder.order.orderNumber).toBe(created.order.order_number);
    expect(trackedOrder.order.status).toBe('paid');

    // Clean check via repository
    const repoOrder = await getOrderRepository().getOrderById(created.order.id);
    expect(repoOrder?.payment_provider_id).toBe('iyzico-tx-998877');
  });

  it('authorizes online_card sandbox orders through signed webhook and enforces tracking rate limit', async () => {
    const { variant } = await getSampleInStockVariant();
    const initialStock = variant.stock_quantity;

    const createReq = new Request('http://localhost:3000/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.5' },
      body: JSON.stringify(buildValidCheckoutPayload(variant.id, 'online_card')),
    });
    const createRes = await createOrderPost(createReq);
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      order: { id: string; order_number: string };
      nextAction: string;
      sandboxToken?: string;
    };
    expect(created.nextAction).toBe('3ds_sandbox');
    expect(created.sandboxToken).toBeTruthy();

    // Tampered sandboxToken must fail cleanly with 401
    const badSandboxRes = await sandboxAuthorizePost(
      new Request('http://localhost:3000/api/payment/sandbox-authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.5' },
        body: JSON.stringify({
          orderId: created.order.id,
          orderNumber: created.order.order_number,
          sandboxToken: '0'.repeat(64),
          action: 'approve',
        }),
      })
    );
    expect(badSandboxRes.status).toBe(401);

    // Valid sandbox token completes payment and decrements stock once
    const goodSandboxRes = await sandboxAuthorizePost(
      new Request('http://localhost:3000/api/payment/sandbox-authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.5' },
        body: JSON.stringify({
          orderId: created.order.id,
          orderNumber: created.order.order_number,
          sandboxToken: created.sandboxToken,
          action: 'approve',
        }),
      })
    );
    expect(goodSandboxRes.status).toBe(200);
    const updatedVar = await getCatalogRepository().getVariantById(variant.id);
    expect(updatedVar?.variant.stock_quantity).toBe(initialStock - 1);

    // Rate-limit enforcement on /api/orders/track after 12 requests per minute
    for (let i = 0; i < 12; i++) {
      await trackOrderPost(
        new Request('http://localhost:3000/api/orders/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.99' },
          body: JSON.stringify({
            orderNumber: 'AYK-2026-9999',
            phone: '0532 000 00 00',
          }),
        })
      );
    }
    const throttled = await trackOrderPost(
      new Request('http://localhost:3000/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.99' },
        body: JSON.stringify({
          orderNumber: 'AYK-2026-9999',
          phone: '0532 000 00 00',
        }),
      })
    );
    expect(throttled.status).toBe(429);
    expect(Number(throttled.headers.get('Retry-After'))).toBeGreaterThanOrEqual(1);
  });

  it('enforces Zod bounds & public-only output on /api/cart/reconcile', async () => {
    const { variant } = await getSampleInStockVariant();

    const oversized = await reconcileCartPost(
      new Request('http://localhost:3000/api/cart/reconcile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.77' },
        body: JSON.stringify({
          variantIds: Array.from({ length: 55 }, (_, i) => `var-${i}`),
        }),
      })
    );
    expect(oversized.status).toBe(400);

    const validReconcile = await reconcileCartPost(
      new Request('http://localhost:3000/api/cart/reconcile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.77' },
        body: JSON.stringify({
          variantIds: [variant.id, variant.id, 'non-existent-id'],
        }),
      })
    );
    expect(validReconcile.status).toBe(200);
    const json = (await validReconcile.json()) as {
      snapshots: Array<{ variantId: string; available: boolean }>;
    };
    expect(json.snapshots).toHaveLength(2); // deduplicated
    expect(JSON.stringify(json)).not.toContain('purchase_price');
  });
});
