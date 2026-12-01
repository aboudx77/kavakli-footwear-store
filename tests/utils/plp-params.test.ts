import { describe, expect, it } from 'vitest';
import { parsePlpSearchParams } from '@/lib/utils/plp-params';

describe('parsePlpSearchParams', () => {
  it('parses valid size, color, sort, prices, and stock flag', () => {
    const parsed = parsePlpSearchParams(
      {
        beden: '42',
        renk: '  Konyak ',
        sirala: 'price_asc',
        minFiyat: '1500',
        maxFiyat: '3500',
        stok: '1',
      },
      'tr',
      'erkek-ayakkabi'
    );

    expect(parsed).toEqual({
      categorySlug: 'erkek-ayakkabi',
      locale: 'tr',
      size: '42',
      color: 'Konyak',
      minPrice: 1500,
      maxPrice: 3500,
      inStockOnly: true,
      sort: 'price_asc',
    });
  });

  it('rejects invalid sizes, unknown sorts, negative or NaN prices', () => {
    const parsed = parsePlpSearchParams(
      {
        beden: '99',
        sirala: 'hacked_sort',
        minFiyat: '-250',
        maxFiyat: 'abc',
        stok: 'true',
      },
      'en'
    );

    expect(parsed.size).toBeUndefined();
    expect(parsed.sort).toBe('recommended');
    expect(parsed.minPrice).toBeUndefined();
    expect(parsed.maxPrice).toBeUndefined();
    expect(parsed.inStockOnly).toBe(false);
  });

  it('swaps inverted minFiyat > maxFiyat price bounds cleanly', () => {
    const parsed = parsePlpSearchParams(
      {
        minFiyat: '4500',
        maxFiyat: '1200',
      },
      'tr'
    );

    expect(parsed.minPrice).toBe(1200);
    expect(parsed.maxPrice).toBe(4500);
  });

  it('takes first value of array query params and caps excessively long colors', () => {
    const longColor = 'a'.repeat(120);
    const parsed = parsePlpSearchParams(
      {
        beden: ['40', '44'],
        renk: longColor,
      },
      'tr'
    );

    expect(parsed.size).toBe('40');
    expect(parsed.color).toHaveLength(50);
  });
});
