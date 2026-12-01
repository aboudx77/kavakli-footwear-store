import { beforeEach, describe, expect, it } from 'vitest';
import { GET as exportArasGet } from '@/app/api/export/aras/route';
import { PATCH as trackingPatch } from '@/app/api/admin/orders/[id]/tracking/route';
import { POST as cancelOrderPost } from '@/app/api/admin/orders/[id]/cancel/route';
import {
  ADMIN_SESSION_COOKIE,
  createLocalAdminSessionToken,
} from '@/lib/auth/admin';
import { getCatalogRepository, getOrderRepository } from '@/lib/repositories';
import { resetLocalStore } from '@/lib/repositories/local/catalog';
import {
  ARAS_CSV_COLUMNS,
  escapeCsvCell,
  generateArasKargoCsv,
} from '@/lib/shipping/aras-csv';
import type { Order } from '@/types/order';

function makeOrderFixture(overrides: Partial<Order> = {}): Order {
  return {
    id: 'ord-test-1',
    order_number: 'AYK-2026-1001',
    user_id: null,
    status: 'preparing',
    payment_method: 'cash_on_delivery',
    payment_status: 'pending',
    payment_provider_id: null,
    subtotal: 2990,
    shipping_fee: 0,
    cod_fee: 49,
    total_amount: 3039,
    currency: 'TRY',
    locale: 'tr',
    tracking_number: null,
    shipping_carrier: 'aras',
    aras_export_status: false,
    shipped_at: null,
    customer_name: 'Ayşe Yılmaz',
    customer_phone: '+905321234567',
    customer_email: null,
    shipping_address: {
      city: 'İstanbul',
      district: 'Kadıköy',
      neighborhood: 'Moda',
      postal_code: '34710',
      address_line: 'Bahariye Cad. No: 12',
    },
    notes: null,
    created_at: '2026-11-28T10:00:00.000Z',
    items: [
      {
        id: 'item-1',
        order_id: 'ord-test-1',
        variant_id: 'var-1',
        product_name_tr: 'Galata Oxford',
        product_name_en: 'Galata Oxford',
        color_tr: 'Konyak',
        color_en: 'Cognac',
        size: '42',
        unit_price: 2990,
        quantity: 1,
        total_price: 2990,
      },
    ],
    ...overrides,
  };
}

describe('Aras Kargo CSV Exporter & Order Dispatch APIs', () => {
  beforeEach(() => {
    resetLocalStore();
  });

  it('includes UTF-8 BOM and exact 9 corporate columns with correct COD vs online_card Tahsilat Tutarı', () => {
    const codOrder = makeOrderFixture({
      order_number: 'AYK-2026-1001',
      payment_method: 'cash_on_delivery',
      total_amount: 3039,
    });
    const cardOrder = makeOrderFixture({
      id: 'ord-test-2',
      order_number: 'AYK-2026-1002',
      payment_method: 'online_card',
      status: 'paid',
      payment_status: 'paid',
      cod_fee: 0,
      total_amount: 2990,
    });

    const csv = generateArasKargoCsv([codOrder, cardOrder]);
    expect(csv.startsWith('\uFEFF')).toBe(true);

    const lines = csv.slice(1).trim().split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(ARAS_CSV_COLUMNS.join(','));

    // COD row has total_amount "3039.00"; online_card row has "0"
    expect(lines[1]).toContain('05321234567');
    expect(lines[1]).toContain('3039.00');
    expect(lines[2]).toContain(',0,');
  });

  it('neutralizes CSV formula injection payloads (=, +, -, @, tab, CR, leading spaces) and quotes special chars', () => {
    expect(escapeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(escapeCsvCell('+1+2')).toBe("'+1+2");
    expect(escapeCsvCell('-2+3')).toBe("'-2+3");
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(escapeCsvCell('\t=1+1')).toBe("'\t=1+1");
    expect(escapeCsvCell(' =HYPERLINK("evil")')).toBe('"\' =HYPERLINK(""evil"")"');
    expect(escapeCsvCell('\t+1')).toBe("'\t+1");
    expect(escapeCsvCell(' \t=1')).toBe("' \t=1");
    expect(escapeCsvCell('Normal, "Address"')).toBe('"Normal, ""Address"""');
  });

  it('enforces admin auth on /api/export/aras, tracking PATCH, and order cancel with stock restoration', async () => {
    const catalog = getCatalogRepository();
    const products = await catalog.getProducts({ locale: 'tr' });
    const variant = products[0]!.variants.find((v) => v.stock_quantity >= 3)!;
    const initialStock = variant.stock_quantity;

    const orderRepo = getOrderRepository();
    const created = await orderRepo.createOrder({
      paymentMethod: 'cash_on_delivery',
      locale: 'tr',
      customerName: '=Malicious Name',
      customerPhone: '05321112233',
      shippingAddress: {
        city: 'İstanbul',
        district: 'Fatih',
        neighborhood: 'Gedikpaşa',
        postal_code: '34126',
        address_line: 'Tiyatro Cad No 10',
      },
      items: [{ variantId: variant.id, quantity: 2 }],
    });
    expect(created.success).toBe(true);
    if (!created.success) return;

    const order = created.order;
    const afterOrderVar = await catalog.getVariantById(variant.id);
    expect(afterOrderVar?.variant.stock_quantity).toBe(initialStock - 2);

    // Unauthenticated export blocked with 401
    const unauthExport = await exportArasGet(
      new Request('http://localhost:3000/api/export/aras')
    );
    expect(unauthExport.status).toBe(401);

    // Authenticated Aras export marks aras_export_status and emits escaped CSV
    const token = createLocalAdminSessionToken('admin@kavakli.tr');
    const authExport = await exportArasGet(
      new Request('http://localhost:3000/api/export/aras', {
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=${token}` },
      })
    );
    expect(authExport.status).toBe(200);
    expect(authExport.headers.get('Cache-Control')).toBe('no-store, private');
    const csvText = await authExport.text();
    expect(csvText).toContain("'=Malicious Name");

    const marked = await orderRepo.getOrderById(order.id);
    expect(marked?.aras_export_status).toBe(true);

    // Invalid tracking characters rejected with 400
    const badTrackRes = await trackingPatch(
      new Request(`http://localhost:3000/api/admin/orders/${order.id}/tracking`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
        },
        body: JSON.stringify({ trackingNumber: '<script>alert(1)</script>' }),
      }),
      { params: Promise.resolve({ id: order.id }) }
    );
    expect(badTrackRes.status).toBe(400);

    // Tracking update moves order to shipped
    const trackRes = await trackingPatch(
      new Request(`http://localhost:3000/api/admin/orders/${order.id}/tracking`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
        },
        body: JSON.stringify({ trackingNumber: 'ARS-99887766' }),
      }),
      { params: Promise.resolve({ id: order.id }) }
    );
    expect(trackRes.status).toBe(200);
    const shippedOrder = await orderRepo.getOrderById(order.id);
    expect(shippedOrder?.status).toBe('shipped');
    expect(shippedOrder?.tracking_number).toBe('ARS-99887766');

    // Reject cancelling already shipped orders with 409 Conflict
    const cancelShippedRes = await cancelOrderPost(
      new Request(`http://localhost:3000/api/admin/orders/${order.id}/cancel`, {
        method: 'POST',
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=${token}` },
      }),
      { params: Promise.resolve({ id: order.id }) }
    );
    expect(cancelShippedRes.status).toBe(409);

    // Second order cancelled restores preparing stock cleanly (and blocks repeat cancel)
    const second = await orderRepo.createOrder({
      paymentMethod: 'cash_on_delivery',
      locale: 'tr',
      customerName: 'Kemal Kaya',
      customerPhone: '05324445566',
      shippingAddress: {
        city: 'Ankara',
        district: 'Çankaya',
        neighborhood: 'Bahçelievler',
        postal_code: '06490',
        address_line: '7. Cadde No 5',
      },
      items: [{ variantId: variant.id, quantity: 1 }],
    });
    if (!second.success) return;

    const cancelRes = await cancelOrderPost(
      new Request(`http://localhost:3000/api/admin/orders/${second.order.id}/cancel`, {
        method: 'POST',
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=${token}` },
      }),
      { params: Promise.resolve({ id: second.order.id }) }
    );
    expect(cancelRes.status).toBe(200);
    const repeatCancelRes = await cancelOrderPost(
      new Request(`http://localhost:3000/api/admin/orders/${second.order.id}/cancel`, {
        method: 'POST',
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=${token}` },
      }),
      { params: Promise.resolve({ id: second.order.id }) }
    );
    expect(repeatCancelRes.status).toBe(409);
    const restoredVar = await catalog.getVariantById(variant.id);
    expect(restoredVar?.variant.stock_quantity).toBe(initialStock - 2);
  });
});
