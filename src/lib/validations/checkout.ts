import { z } from 'zod';
import { getDistrictsByCity, TURKEY_PROVINCES } from '@/lib/data/turkey-locations';
import { validateTurkishPhone } from '@/lib/utils/turkish';

const VALID_PROVINCE_NAMES = new Set<string>(
  TURKEY_PROVINCES.map((p) => p.name)
);

export const shippingAddressSchema = z
  .object({
    city: z
      .string()
      .trim()
      .refine((val) => VALID_PROVINCE_NAMES.has(val), {
        message: 'INVALID_CITY',
      }),
    district: z.string().trim().min(2).max(80),
    neighborhood: z.string().trim().min(2).max(100),
    postal_code: z
      .string()
      .trim()
      .regex(/^\d{5}$/, 'INVALID_POSTAL_CODE'),
    address_line: z.string().trim().min(8).max(300),
  })
  .superRefine((val, ctx) => {
    const validDistricts = getDistrictsByCity(val.city);
    if (!validDistricts.includes(val.district)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['district'],
        message: 'INVALID_DISTRICT',
      });
    }
  });

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(3).max(100),
  customerPhone: z
    .string()
    .trim()
    .transform((val) => validateTurkishPhone(val))
    .refine((val): val is string => val !== null, {
      message: 'INVALID_PHONE',
    }),
  customerEmail: z
    .string()
    .trim()
    .email()
    .max(120)
    .optional()
    .or(z.literal(''))
    .nullable(),
  shippingAddress: shippingAddressSchema,
  notes: z.string().trim().max(300).optional().or(z.literal('')).nullable(),
  paymentMethod: z.enum(['online_card', 'cash_on_delivery']),
  locale: z.enum(['tr', 'en']).default('tr'),
  acceptPreInfo: z.literal(true),
  acceptDistanceSales: z.literal(true),
  acceptKvkk: z.literal(true),
  items: z
    .array(
      z.object({
        variantId: z.string().trim().min(1).max(128),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1)
    .max(30),
});

export type ValidatedCheckoutPayload = z.infer<typeof checkoutSchema>;

export const orderTrackingSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .min(5)
    .max(40)
    .transform((val) => val.toUpperCase()),
  phone: z
    .string()
    .trim()
    .transform((val) => validateTurkishPhone(val))
    .refine((val): val is string => val !== null, {
      message: 'INVALID_PHONE',
    }),
});

/**
 * Formats valid Turkish mobile numbers into canonical "05XX XXX XX XX" on blur.
 */
export function formatTurkishPhoneDisplay(raw: string): string {
  const normalized = validateTurkishPhone(raw);
  if (!normalized) return raw.trim();
  const digits = `0${normalized.slice(3)}`; // 05XXXXXXXXX (11 chars)
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9, 11)}`;
}
