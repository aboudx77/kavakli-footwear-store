import { describe, expect, it } from 'vitest';
import {
  COD_FEE_TRY,
  FREE_SHIPPING_THRESHOLD_TRY,
  SHIPPING_FEE_TRY,
  calculateLineTotal,
  calculateOrderTotals,
  formatPrice,
} from '@/lib/utils/pricing';
import {
  normalizeTurkishSearch,
  slugifyTurkish,
  validateTurkishPhone,
} from '@/lib/utils/turkish';

describe('Turkish string normalization and slugify', () => {
  it('handles Turkish uppercase and lowercase glyphs accurately (İ/ı/Ş/ş/Ğ/ğ/Ü/ü/Ö/ö/Ç/ç)', () => {
    expect(slugifyTurkish('İstanbul Süet Çizme & Şık Öğle')).toBe(
      'istanbul-suet-cizme-sik-ogle'
    );
    expect(slugifyTurkish('KADIN İNCE TOPUKLU AYAKKABI')).toBe(
      'kadin-ince-topuklu-ayakkabi'
    );
    expect(slugifyTurkish('Iğdır Bağcıklı Deri Bot')).toBe(
      'igdir-bagcikli-deri-bot'
    );
  });

  it('normalizes search queries across Turkish character variants', () => {
    expect(normalizeTurkishSearch('İŞTE ŞİŞLİ')).toBe('iste sisli');
    expect(normalizeTurkishSearch('IĞDIR')).toBe('igdir');
    expect(normalizeTurkishSearch('   Çankaya   Özel  ')).toBe('cankaya ozel');
  });

  it('validates and normalizes Turkish mobile phone numbers', () => {
    expect(validateTurkishPhone('0532 123 45 67')).toBe('+905321234567');
    expect(validateTurkishPhone('+90 (532) 123-45-67')).toBe('+905321234567');
    expect(validateTurkishPhone('5321234567')).toBe('+905321234567');
    expect(validateTurkishPhone('0212 123 45 67')).toBeNull();
    expect(validateTurkishPhone('12345')).toBeNull();
  });
});

describe('Authoritative Turkish Lira pricing engine (integer kuruş)', () => {
  it('exports exact threshold and fee constants', () => {
    expect(FREE_SHIPPING_THRESHOLD_TRY).toBe(750);
    expect(SHIPPING_FEE_TRY).toBe(59.9);
    expect(COD_FEE_TRY).toBe(49);
  });

  it('eliminates IEEE-754 floating-point drift across line items and totals', () => {
    expect(calculateLineTotal(19.99, 3)).toBe(59.97);

    const exactThreshold = calculateOrderTotals(
      [
        { unitPrice: 249.99, quantity: 1 },
        { unitPrice: 249.99, quantity: 1 },
        { unitPrice: 250.02, quantity: 1 },
      ],
      'cash_on_delivery'
    );
    expect(exactThreshold).toEqual({
      subtotal: 750,
      shippingFee: 0,
      codFee: 49,
      totalAmount: 799,
    });

    const binaryFractionEdge = calculateOrderTotals(
      [
        { unitPrice: 0.1, quantity: 1 },
        { unitPrice: 0.2, quantity: 1 },
      ],
      'cash_on_delivery'
    );
    expect(binaryFractionEdge).toEqual({
      subtotal: 0.3,
      shippingFee: 59.9,
      codFee: 49,
      totalAmount: 109.2,
    });
  });

  it('charges shipping fee below 750 TRY threshold and zero COD fee for online_card', () => {
    const totals = calculateOrderTotals(
      [{ unitPrice: 650, quantity: 1 }],
      'online_card'
    );
    expect(totals).toEqual({
      subtotal: 650,
      shippingFee: 59.9,
      codFee: 0,
      totalAmount: 709.9,
    });
  });

  it('grants free shipping at or above 750 TRY and applies COD fee for cash_on_delivery', () => {
    const totals = calculateOrderTotals(
      [
        { unitPrice: 400, quantity: 1 },
        { unitPrice: 350, quantity: 1 },
      ],
      'cash_on_delivery'
    );
    expect(totals).toEqual({
      subtotal: 750,
      shippingFee: 0,
      codFee: 49,
      totalAmount: 799,
    });
  });

  it('rejects empty items, zero/negative quantities, and negative unit prices', () => {
    expect(() => calculateOrderTotals([], 'online_card')).toThrow();
    expect(() =>
      calculateOrderTotals([{ unitPrice: 1200, quantity: 0 }], 'online_card')
    ).toThrow();
    expect(() =>
      calculateOrderTotals([{ unitPrice: 1200, quantity: -2 }], 'online_card')
    ).toThrow();
    expect(() =>
      calculateOrderTotals([{ unitPrice: -10, quantity: 1 }], 'online_card')
    ).toThrow();
  });

  it('formats TRY amounts consistently for tr and en locales', () => {
    const trFormatted = formatPrice(1499.9, 'tr');
    const enFormatted = formatPrice(1499.9, 'en');
    expect(trFormatted).toContain('1.499,90');
    expect(trFormatted).toContain('₺');
    expect(enFormatted).toContain('1,499.90');
    expect(enFormatted).toMatch(/TRY|₺/);
  });
});
