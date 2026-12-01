import { describe, expect, it } from 'vitest';
import {
  applyAddCartItem,
  applyUpdateCartQuantity,
  parseStoredCartJson,
  reconcileCartItems,
  type AddToCartPayload,
} from '@/lib/cart/utils';

const samplePayload: AddToCartPayload = {
  variantId: 'var-1',
  productId: 'prod-1',
  slugTr: 'kavakli-oxford-konyak',
  slugEn: 'kavakli-oxford-cognac',
  nameTr: 'Kavaklı Oxford',
  nameEn: 'Kavakli Oxford',
  colorTr: 'Konyak',
  colorEn: 'Cognac',
  size: '42',
  unitPrice: 3490,
  image: '/images/products/m_oxford_cognac_1.webp',
  maxStock: 3,
};

describe('cart storage & stock-capping helpers', () => {
  it('caps repeated addItem calls at maxStock', () => {
    let items = applyAddCartItem([], samplePayload).nextItems;
    items = applyAddCartItem(items, samplePayload).nextItems;
    items = applyAddCartItem(items, samplePayload).nextItems;
    items = applyAddCartItem(items, samplePayload).nextItems;

    expect(items).toHaveLength(1);
    expect(items[0]?.quantity).toBe(3);
  });

  it('ignores out-of-stock payloads (maxStock <= 0)', () => {
    const result = applyAddCartItem([], { ...samplePayload, maxStock: 0 });
    expect(result.nextItems).toHaveLength(0);
    expect(result.addedSnapshot).toBeNull();
  });

  it('caps manual quantity updates and removes item when quantity <= 0', () => {
    const initial = applyAddCartItem([], samplePayload).nextItems;

    const capped = applyUpdateCartQuantity(initial, 'var-1', 10);
    expect(capped[0]?.quantity).toBe(3);

    const fractional = applyUpdateCartQuantity(initial, 'var-1', 2.9);
    expect(fractional[0]?.quantity).toBe(2);

    const removed = applyUpdateCartQuantity(fractional, 'var-1', 0);
    expect(removed).toHaveLength(0);
  });

  it('recovers gracefully from corrupted or partially valid localStorage JSON', () => {
    expect(parseStoredCartJson(null)).toEqual([]);
    expect(parseStoredCartJson('{invalid json')).toEqual([]);
    expect(parseStoredCartJson('{"not":"an array"}')).toEqual([]);

    const mixedRaw = JSON.stringify([
      {
        ...samplePayload,
        quantity: 99, // exceeds maxStock (3)
      },
      {
        variantId: 'broken-item',
        quantity: Number.POSITIVE_INFINITY,
      },
      {
        variantId: 'missing-price',
        size: '42',
        quantity: 1,
      },
    ]);

    const parsed = parseStoredCartJson(mixedRaw);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.variantId).toBe('var-1');
    expect(parsed[0]?.quantity).toBe(3);
  });

  it('reconciles client items against live stock limits without crashing on stale variants', () => {
    let items = applyAddCartItem([], { ...samplePayload, quantity: 3 }).nextItems;
    items = applyAddCartItem(items, {
      ...samplePayload,
      variantId: 'stale-var',
      maxStock: 5,
      quantity: 2,
    }).nextItems;

    const { nextItems, changed, adjustedOrRemoved } = reconcileCartItems(items, [
      {
        variantId: 'var-1',
        available: true,
        stockQuantity: 2,
        unitPrice: 3690,
      },
      {
        variantId: 'stale-var',
        available: false,
        stockQuantity: 0,
      },
    ]);

    expect(changed).toBe(true);
    expect(adjustedOrRemoved).toBe(true);
    expect(nextItems).toHaveLength(1);
    expect(nextItems[0]?.quantity).toBe(2);
    expect(nextItems[0]?.maxStock).toBe(2);
    expect(nextItems[0]?.unitPrice).toBe(3690);
  });
});
