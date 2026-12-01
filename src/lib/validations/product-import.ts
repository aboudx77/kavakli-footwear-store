import { z } from 'zod';
import { normalizeTurkishSearch } from '@/lib/utils/turkish';
import {
  EU_SHOE_SIZES,
  type Category,
  type EuShoeSize,
} from '@/types/catalog';

export const MAX_IMPORT_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_IMPORT_ROWS = 2000;

export const REQUIRED_IMPORT_HEADERS = [
  'name_tr',
  'name_en',
  'category',
  'color_tr',
  'color_en',
  'size',
  'sku',
  'barcode',
  'purchase_price',
  'base_price',
  'stock_quantity',
] as const;

const ALLOWED_EXTENSIONS = new Set(['.xlsx', '.csv']);
const ALLOWED_MIME_TYPES = new Set([
  '',
  'text/csv',
  'application/csv',
  'text/plain',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/octet-stream',
]);

export function validateImportFileMeta(meta: {
  readonly name: string;
  readonly type: string;
  readonly size: number;
}): { readonly valid: true } | { readonly valid: false; readonly reason: string } {
  const lowerName = meta.name.trim().toLowerCase();
  const dotIdx = lowerName.lastIndexOf('.');
  const ext = dotIdx >= 0 ? lowerName.slice(dotIdx) : '';

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return { valid: false, reason: 'INVALID_EXTENSION' };
  }

  const normalizedMime = meta.type.trim().toLowerCase().split(';')[0] ?? '';
  if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
    return { valid: false, reason: 'INVALID_MIME' };
  }

  if (!Number.isFinite(meta.size) || meta.size <= 0 || meta.size > MAX_IMPORT_FILE_BYTES) {
    return { valid: false, reason: 'INVALID_FILE_SIZE' };
  }

  return { valid: true };
}

const VALID_EU_SIZES = new Set<string>(EU_SHOE_SIZES);

export function resolveCategoryByInput(
  rawCategory: string,
  categories: readonly Category[]
): Category | null {
  const normalized = normalizeTurkishSearch(rawCategory);
  if (!normalized) return null;

  for (const cat of categories) {
    if (
      normalizeTurkishSearch(cat.id) === normalized ||
      normalizeTurkishSearch(cat.slug_tr) === normalized ||
      normalizeTurkishSearch(cat.slug_en) === normalized ||
      normalizeTurkishSearch(cat.name_tr) === normalized ||
      normalizeTurkishSearch(cat.name_en) === normalized
    ) {
      return cat;
    }
  }

  return null;
}

export const productImportRowSchema = z
  .object({
    name_tr: z.string().trim().min(2).max(120),
    name_en: z.string().trim().min(2).max(120),
    category: z.string().trim().min(2).max(80),
    color_tr: z.string().trim().min(2).max(50),
    color_en: z.string().trim().min(2).max(50),
    color_code: z
      .string()
      .trim()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .or(z.literal(''))
      .optional(),
    size: z
      .union([z.string(), z.number()])
      .transform((v) => String(v).trim())
      .refine((v): v is EuShoeSize => VALID_EU_SIZES.has(v), {
        message: 'INVALID_SIZE',
      }),
    sku: z
      .string()
      .trim()
      .min(3)
      .max(64)
      .transform((v) => v.toUpperCase()),
    barcode: z
      .union([z.string(), z.number(), z.null()])
      .optional()
      .transform((v) => (v === null || v === undefined ? '' : String(v).trim()))
      .refine((v) => v.length <= 64, { message: 'INVALID_BARCODE' }),
    purchase_price: z.coerce.number().finite().min(0).max(500_000),
    base_price: z.coerce.number().finite().positive().max(500_000),
    discount_price: z
      .union([z.string(), z.number(), z.null()])
      .optional()
      .transform((v) => {
        if (v === '' || v === null || v === undefined) return null;
        const n = Number(v);
        return Number.isFinite(n) ? n : Number.NaN;
      })
      .refine((v) => v === null || (!Number.isNaN(v) && v > 0 && v < 500_000), {
        message: 'INVALID_DISCOUNT_PRICE',
      }),
    stock_quantity: z.coerce.number().int().min(0).max(100_000),
    description_tr: z.string().trim().max(500).optional().default(''),
    description_en: z.string().trim().max(500).optional().default(''),
    material_tr: z.string().trim().max(240).optional().default(''),
    material_en: z.string().trim().max(240).optional().default(''),
  })
  .superRefine((row, ctx) => {
    if (
      row.discount_price !== null &&
      row.discount_price >= row.base_price
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['discount_price'],
        message: 'DISCOUNT_MUST_BE_BELOW_BASE',
      });
    }
  });

export type ValidatedImportRow = z.infer<typeof productImportRowSchema>;

export const stockUpdateSchema = z.object({
  variantId: z.string().trim().min(1).max(128),
  stockQuantity: z.number().int().min(0).max(99999),
});
