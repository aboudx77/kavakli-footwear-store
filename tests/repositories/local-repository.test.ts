import fs from 'fs';
import path from 'path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  LocalCatalogRepository,
  resetLocalStore,
} from '@/lib/repositories/local/catalog';
import { LocalOrderRepository } from '@/lib/repositories/local/order';

describe('LocalCatalogRepository & Catalog Data Integrity', () => {
  beforeEach(() => {
    resetLocalStore();
  });

  it('provides 3 main footwear categories and at least 150 SKU variants', async () => {
    const catalogRepo = new LocalCatalogRepository();
    const categories = await catalogRepo.getCategories();
    const products = await catalogRepo.getProducts();

    expect(categories).toHaveLength(3);
    expect(categories.map((c) => c.slug_tr)).toEqual([
      'erkek-ayakkabi',
      'kadin-ayakkabi',
      'sneaker-spor',
    ]);

    const totalVariants = products.reduce(
      (sum, product) => sum + product.variants.length,
      0
    );
    expect(products.length).toBeGreaterThanOrEqual(18);
    expect(totalVariants).toBeGreaterThanOrEqual(150);
  });

  it('returns defensive clones so external mutations cannot corrupt the internal store', async () => {
    const catalogRepo = new LocalCatalogRepository();
    const products = await catalogRepo.getProducts();
    const originalStock = products[0].variants[0].stock_quantity;
    const originalSlug = products[0].slug_tr;

    // Attempt mutating returned clone directly
    products[0].variants[0].stock_quantity = 9999;

    const freshProduct = await catalogRepo.getProductBySlug(originalSlug, 'tr');
    expect(freshProduct?.variants[0].stock_quantity).toBe(originalStock);
  });

  it('verifies every category, product, and variant image exists on disk in public/', async () => {
    const catalogRepo = new LocalCatalogRepository();
    const categories = await catalogRepo.getCategories();
    const products = await catalogRepo.getProducts();

    const publicDir = path.resolve(process.cwd(), 'public');
    const pathsToVerify = new Set<string>();

    for (const cat of categories) {
      pathsToVerify.add(cat.image_url);
    }
    for (const prod of products) {
      pathsToVerify.add(prod.featured_image);
      for (const img of prod.images) pathsToVerify.add(img);
      for (const variant of prod.variants) {
        for (const img of variant.images) pathsToVerify.add(img);
      }
    }

    for (const imgUrl of pathsToVerify) {
      expect(imgUrl.startsWith('/images/')).toBe(true);
      const diskPath = path.join(publicDir, imgUrl.replace(/^\//, ''));
      expect(fs.existsSync(diskPath), `Missing image on disk: ${diskPath}`).toBe(
        true
      );
    }
  });

  it('filters products accurately by bilingual category slug, EU size, and in-stock status', async () => {
    const catalogRepo = new LocalCatalogRepository();
    const mensEn = await catalogRepo.getProducts({
      categorySlug: 'mens-shoes',
      locale: 'en',
      size: '42',
      inStockOnly: true,
    });

    expect(mensEn.length).toBeGreaterThan(0);
    for (const product of mensEn) {
      expect(product.category?.slug_en).toBe('mens-shoes');
      const hasInStock42 = product.variants.some(
        (v) => v.size === '42' && v.stock_quantity > 0
      );
      expect(hasInStock42).toBe(true);
    }
  });

  it('supports Turkish-normalized search across product names and materials', async () => {
    const catalogRepo = new LocalCatalogRepository();
    const suedeResults = await catalogRepo.searchProducts('SÜET', 'tr');
    expect(suedeResults.length).toBeGreaterThan(0);

    const oxfordEn = await catalogRepo.searchProducts('oxford', 'en');
    expect(oxfordEn.length).toBeGreaterThan(0);
  });
});

describe('LocalOrderRepository Atomic Stock & Cross-Repository Sync', () => {
  beforeEach(() => {
    resetLocalStore();
  });

  it('immediately decrements stock for cash_on_delivery and reflects across catalog reads', async () => {
    const catalogRepo = new LocalCatalogRepository();
    const orderRepo = new LocalOrderRepository();

    const products = await catalogRepo.getProducts();
    const targetProduct = products[0];
    const inStockVariant = targetProduct.variants.find(
      (v) => v.stock_quantity >= 3
    )!;
    const initialStock = inStockVariant.stock_quantity;
    const unitPrice =
      inStockVariant.price_override ??
      targetProduct.discount_price ??
      targetProduct.base_price;

    const result = await orderRepo.createOrder({
      paymentMethod: 'cash_on_delivery',
      locale: 'tr',
      customerName: 'Mehmet Yılmaz',
      customerPhone: '0532 444 55 66',
      customerEmail: 'mehmet@example.com',
      shippingAddress: {
        city: 'İstanbul',
        district: 'Kadıköy',
        neighborhood: 'Moda',
        postal_code: '34710',
        address_line: 'Bahariye Cad. No: 12 D: 4',
      },
      items: [{ variantId: inStockVariant.id, quantity: 2 }],
    });

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.order.status).toBe('preparing');
    expect(result.order.cod_fee).toBe(49);
    expect(result.order.subtotal).toBe(Number((unitPrice * 2).toFixed(2)));

    const refreshed = await catalogRepo.getProductBySlug(
      targetProduct.slug_tr,
      'tr'
    );
    const updatedVariant = refreshed!.variants.find(
      (v) => v.id === inStockVariant.id
    )!;
    expect(updatedVariant.stock_quantity).toBe(initialStock - 2);
  });

  it('prevents split-line overselling and rolls back without partial stock loss', async () => {
    const catalogRepo = new LocalCatalogRepository();
    const orderRepo = new LocalOrderRepository();

    const products = await catalogRepo.getProducts();
    const allVariants = products.flatMap((p) => p.variants);
    const vPlenty = allVariants.find((v) => v.stock_quantity >= 4)!;
    const vLow = allVariants.find(
      (v) => v.id !== vPlenty.id && v.stock_quantity === 2
    )!;

    const plentyBefore = vPlenty.stock_quantity;
    const lowBefore = vLow.stock_quantity;

    // Duplicate vLow lines summing to 3 > stock 2
    const result = await orderRepo.createOrder({
      paymentMethod: 'cash_on_delivery',
      locale: 'tr',
      customerName: 'Ayşe Demir',
      customerPhone: '+905331112233',
      shippingAddress: {
        city: 'Ankara',
        district: 'Çankaya',
        neighborhood: 'Kızılay',
        postal_code: '06420',
        address_line: 'Atatürk Bulvarı No: 8',
      },
      items: [
        { variantId: vPlenty.id, quantity: 2 },
        { variantId: vLow.id, quantity: 1 },
        { variantId: vLow.id, quantity: 2 },
      ],
    });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.code).toBe('OUT_OF_STOCK');

    // Re-query catalog to verify ZERO partial deduction occurred
    const checkPlenty = await catalogRepo.getVariantById(vPlenty.id);
    const checkLow = await catalogRepo.getVariantById(vLow.id);
    expect(checkPlenty?.variant.stock_quantity).toBe(plentyBefore);
    expect(checkLow?.variant.stock_quantity).toBe(lowBefore);
  });

  it('defers stock deduction for online_card until webhook confirmation and guards against double restoration', async () => {
    const catalogRepo = new LocalCatalogRepository();
    const orderRepo = new LocalOrderRepository();

    const products = await catalogRepo.getProducts();
    const targetProduct = products[0];
    const variant = targetProduct.variants.find((v) => v.stock_quantity >= 3)!;
    const initialStock = variant.stock_quantity;

    const pendingOrderRes = await orderRepo.createOrder({
      paymentMethod: 'online_card',
      locale: 'en',
      customerName: 'Can Kaya',
      customerPhone: '05429998877',
      shippingAddress: {
        city: 'İzmir',
        district: 'Konak',
        neighborhood: 'Alsancak',
        postal_code: '35220',
        address_line: 'Kıbrıs Şehitleri Cad. No: 22',
      },
      items: [{ variantId: variant.id, quantity: 1 }],
    });

    expect(pendingOrderRes.success).toBe(true);
    if (!pendingOrderRes.success) return;
    const order = pendingOrderRes.order;

    expect(order.status).toBe('pending');
    expect(order.cod_fee).toBe(0);
    expect(
      (await catalogRepo.getVariantById(variant.id))?.variant.stock_quantity
    ).toBe(initialStock);

    // Webhook confirms payment -> decrements stock once
    const confirmedFirst = await orderRepo.confirmOnlinePayment(order.id);
    const confirmedSecond = await orderRepo.confirmOnlinePayment(order.id);
    expect(confirmedFirst).toBe(true);
    expect(confirmedSecond).toBe(false);
    expect(
      (await catalogRepo.getProductBySlug(targetProduct.slug_tr, 'en'))?.variants.find(
        (v) => v.id === variant.id
      )?.stock_quantity
    ).toBe(initialStock - 1);

    // Cancelling paid order restores stock once; second cancel does NOT inflate stock
    const restoredFirst = await orderRepo.cancelOrder(order.id);
    const restoredSecond = await orderRepo.cancelOrder(order.id);
    expect(restoredFirst).toBe(true);
    expect(restoredSecond).toBe(false);
    expect(
      (await catalogRepo.getVariantById(variant.id))?.variant.stock_quantity
    ).toBe(initialStock);

    const tracked = await orderRepo.getOrderByTracking(
      order.order_number,
      '+90 (542) 999 88 77'
    );
    expect(tracked?.id).toBe(order.id);
  });

  it('does not inflate stock when cancelling an unpaid pending online_card order', async () => {
    const catalogRepo = new LocalCatalogRepository();
    const orderRepo = new LocalOrderRepository();
    const products = await catalogRepo.getProducts();
    const variant = products[0].variants.find((v) => v.stock_quantity >= 2)!;
    const initialStock = variant.stock_quantity;

    const res = await orderRepo.createOrder({
      paymentMethod: 'online_card',
      locale: 'tr',
      customerName: 'Elif Şahin',
      customerPhone: '05551234567',
      shippingAddress: {
        city: 'Bursa',
        district: 'Nilüfer',
        neighborhood: 'Özlüce',
        postal_code: '16120',
        address_line: 'Ahmet Taner Kışlalı Blv. No: 5',
      },
      items: [{ variantId: variant.id, quantity: 1 }],
    });
    expect(res.success).toBe(true);
    if (!res.success) return;

    const restored = await orderRepo.cancelOrder(res.order.id);
    expect(restored).toBe(false);
    expect(
      (await catalogRepo.getVariantById(variant.id))?.variant.stock_quantity
    ).toBe(initialStock);
    const fetched = await orderRepo.getOrderById(res.order.id);
    expect(fetched?.status).toBe('cancelled');
  });
});
