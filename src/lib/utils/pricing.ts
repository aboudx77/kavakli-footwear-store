import type { Locale } from '@/types/catalog';
import type { PaymentMethod } from '@/types/order';

export const FREE_SHIPPING_THRESHOLD_TRY = 750;
export const SHIPPING_FEE_TRY = 59.9;
export const COD_FEE_TRY = 49.0;

export interface PricedLineInput {
  readonly unitPrice: number;
  readonly quantity: number;
}

export interface CalculatedOrderTotals {
  readonly subtotal: number;
  readonly shippingFee: number;
  readonly codFee: number;
  readonly totalAmount: number;
}

/**
 * Converts a TRY amount into integer kuruş to eliminate IEEE-754 floating-point drift.
 */
export function toKurus(tryAmount: number): number {
  return Math.round(tryAmount * 100);
}

/**
 * Converts integer kuruş back to exact 2-decimal TRY number.
 */
export function fromKurus(kurus: number): number {
  return Math.round(kurus) / 100;
}

export function roundCurrency(value: number): number {
  return fromKurus(toKurus(value));
}

export function calculateLineTotal(
  unitPrice: number,
  quantity: number
): number {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error('ORDER_INVALID_QUANTITY');
  }
  if (!Number.isFinite(unitPrice) || unitPrice < 0) {
    throw new Error('ORDER_INVALID_UNIT_PRICE');
  }
  return fromKurus(toKurus(unitPrice) * quantity);
}

/**
 * Authoritative order pricing engine using integer kuruş arithmetic.
 */
export function calculateOrderTotals(
  items: readonly PricedLineInput[],
  paymentMethod: PaymentMethod
): CalculatedOrderTotals {
  if (items.length === 0) {
    throw new Error('ORDER_EMPTY_ITEMS');
  }

  let subtotalKurus = 0;
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error('ORDER_INVALID_QUANTITY');
    }
    if (!Number.isFinite(item.unitPrice) || item.unitPrice < 0) {
      throw new Error('ORDER_INVALID_UNIT_PRICE');
    }
    subtotalKurus += toKurus(item.unitPrice) * item.quantity;
  }

  const thresholdKurus = toKurus(FREE_SHIPPING_THRESHOLD_TRY);
  const shippingFeeKurus =
    subtotalKurus >= thresholdKurus ? 0 : toKurus(SHIPPING_FEE_TRY);
  const codFeeKurus =
    paymentMethod === 'cash_on_delivery' ? toKurus(COD_FEE_TRY) : 0;
  const totalKurus = subtotalKurus + shippingFeeKurus + codFeeKurus;

  return {
    subtotal: fromKurus(subtotalKurus),
    shippingFee: fromKurus(shippingFeeKurus),
    codFee: fromKurus(codFeeKurus),
    totalAmount: fromKurus(totalKurus),
  };
}

/**
 * Formats Turkish Lira values according to active storefront locale.
 */
export function formatPrice(amount: number, locale: Locale = 'tr'): string {
  return new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
