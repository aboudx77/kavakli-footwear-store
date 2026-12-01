import * as XLSX from 'xlsx';
import type { UpsertProductPayload } from '@/lib/repositories';
import { normalizeTurkishSearch, slugifyTurkish } from '@/lib/utils/turkish';
import {
  MAX_IMPORT_ROWS,
  REQUIRED_IMPORT_HEADERS,
  productImportRowSchema,
  resolveCategoryByInput,
  type ValidatedImportRow,
} from '@/lib/validations/product-import';
import type { Category } from '@/types/catalog';

export interface ParsedImportRow extends ValidatedImportRow {
  readonly rowNumber: number;
  readonly resolvedCategory: Category;
}

export interface ImportRowError {
  readonly rowNumber: number;
  readonly sku: string;
  readonly messageTr: string;
  readonly messageEn: string;
}

export interface ParsedSpreadsheetResult {
  readonly missingHeaders: readonly string[];
  readonly rowLimitExceeded: boolean;
  readonly totalRows: number;
  readonly validRows: readonly ParsedImportRow[];
  readonly errors: readonly ImportRowError[];
}

const COLOR_HEX_FALLBACKS: Record<string, string> = {
  siyah: '#1A1918',
  black: '#1A1918',
  konyak: '#9A5B2C',
  cognac: '#9A5B2C',
  taba: '#A46434',
  tobacco: '#A46434',
  kahverengi: '#4A3222',
  espresso: '#4A3222',
  fildisi: '#EDE6D6',
  ivory: '#EDE6D6',
  beyaz: '#F4F1EA',
  white: '#F4F1EA',
  bordo: '#5D232A',
  burgundy: '#5D232A',
  kum: '#C9BCA9',
  sand: '#C9BCA9',
  ceviz: '#6E472B',
  walnut: '#6E472B',
};

function inferColorHex(colorTr: string, colorEn: string, explicit?: string): string {
  if (explicit && /^#[0-9a-fA-F]{6}$/.test(explicit)) return explicit;
  return (
    COLOR_HEX_FALLBACKS[normalizeTurkishSearch(colorTr)] ??
    COLOR_HEX_FALLBACKS[normalizeTurkishSearch(colorEn)] ??
    '#4A3222'
  );
}

function defaultImageForCategory(slugTr: string): string {
  if (slugTr.includes('kadin')) return '/images/products/wloafer-ivory-1.webp';
  if (slugTr.includes('sneaker')) return '/images/products/sneaker-ivory-1.webp';
  return '/images/products/oxford-cognac-1.webp';
}

function normalizeRecordKeys(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    const cleanKey = k.trim().toLowerCase();
    out[cleanKey] = typeof v === 'string' ? v.trim() : v;
  }
  return out;
}

/**
 * Parses .xlsx or UTF-8 .csv spreadsheets into validated bilingual product rows
 * without executing partial writes. Supports comma and Turkish Excel semicolon CSVs.
 */
export function parseSpreadsheetBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  categories: readonly Category[]
): ParsedSpreadsheetResult {
  const isCsv = fileName.trim().toLowerCase().endsWith('.csv');
  let workbook: XLSX.WorkBook;

  if (isCsv) {
    let csvText = new TextDecoder('utf-8').decode(new Uint8Array(buffer));
    csvText = csvText.replace(/^\uFEFF/, '');
    const firstLine = csvText.split(/\r?\n/)[0] ?? '';
    const usesSemicolon = firstLine.includes(';') && !firstLine.includes(',');
    workbook = XLSX.read(csvText, {
      type: 'string',
      FS: usesSemicolon ? ';' : ',',
    });
  } else {
    workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return {
      missingHeaders: [...REQUIRED_IMPORT_HEADERS],
      rowLimitExceeded: false,
      totalRows: 0,
      validRows: [],
      errors: [],
    };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const ref = sheet['!ref'];
  if (ref) {
    const range = XLSX.utils.decode_range(ref);
    const dataRowSpan = Math.max(0, range.e.r - range.s.r);
    if (dataRowSpan > MAX_IMPORT_ROWS) {
      return {
        missingHeaders: [],
        rowLimitExceeded: true,
        totalRows: dataRowSpan,
        validRows: [],
        errors: [
          {
            rowNumber: 1,
            sku: '-',
            messageTr: `Tek seferde en fazla ${MAX_IMPORT_ROWS} satır yüklenebilir.`,
            messageEn: `Maximum ${MAX_IMPORT_ROWS} rows allowed per upload.`,
          },
        ],
      };
    }
  }

  const headerMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
  });
  const headerRow = (headerMatrix[0] ?? []).map((cell) =>
    String(cell).trim().toLowerCase()
  );

  const headerSet = new Set(headerRow.filter(Boolean));
  const missingHeaders = REQUIRED_IMPORT_HEADERS.filter((h) => !headerSet.has(h));
  if (missingHeaders.length > 0) {
    return {
      missingHeaders,
      rowLimitExceeded: false,
      totalRows: Math.max(0, headerMatrix.length - 1),
      validRows: [],
      errors: [],
    };
  }

  const rawRecords = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });

  if (rawRecords.length > MAX_IMPORT_ROWS) {
    return {
      missingHeaders: [],
      rowLimitExceeded: true,
      totalRows: rawRecords.length,
      validRows: [],
      errors: [
        {
          rowNumber: 1,
          sku: '-',
          messageTr: `Tek seferde en fazla ${MAX_IMPORT_ROWS} satır yüklenebilir.`,
          messageEn: `Maximum ${MAX_IMPORT_ROWS} rows allowed per upload.`,
        },
      ],
    };
  }

  const validRows: ParsedImportRow[] = [];
  const errors: ImportRowError[] = [];

  for (let i = 0; i < rawRecords.length; i += 1) {
    const rowNumber = i + 2;
    const normalized = normalizeRecordKeys(rawRecords[i]);
    const rawSku = String(normalized.sku ?? '').trim() || `#${rowNumber}`;

    const categoryInput = String(normalized.category ?? '').trim();
    const matchedCategory = resolveCategoryByInput(categoryInput, categories);

    const parsed = productImportRowSchema.safeParse(normalized);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const fieldName = String(firstIssue?.path.join('.') || 'row');
      errors.push({
        rowNumber,
        sku: rawSku,
        messageTr: `Satır ${rowNumber}: "${fieldName}" alanı geçersiz (${firstIssue?.message ?? 'hatalı değer'}).`,
        messageEn: `Row ${rowNumber}: invalid "${fieldName}" (${firstIssue?.message ?? 'invalid value'}).`,
      });
      continue;
    }

    if (!matchedCategory) {
      errors.push({
        rowNumber,
        sku: parsed.data.sku,
        messageTr: `Satır ${rowNumber}: "${categoryInput}" kategorisi bulunamadı.`,
        messageEn: `Row ${rowNumber}: unknown category "${categoryInput}".`,
      });
      continue;
    }

    validRows.push({
      ...parsed.data,
      rowNumber,
      resolvedCategory: matchedCategory,
    });
  }

  return {
    missingHeaders: [],
    rowLimitExceeded: false,
    totalRows: rawRecords.length,
    validRows,
    errors,
  };
}

export function buildUpsertPayloadsFromRows(
  rows: readonly ParsedImportRow[]
): readonly UpsertProductPayload[] {
  const grouped = new Map<
    string,
    {
      first: ParsedImportRow;
      rows: ParsedImportRow[];
    }
  >();

  for (const row of rows) {
    const slugTr = slugifyTurkish(row.name_tr);
    const key = `${row.resolvedCategory.id}::${slugTr}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.rows.push(row);
    } else {
      grouped.set(key, { first: row, rows: [row] });
    }
  }

  const payloads: UpsertProductPayload[] = [];
  for (const { first, rows: groupRows } of grouped.values()) {
    const defaultImg = defaultImageForCategory(first.resolvedCategory.slug_tr);
    const slugTr = slugifyTurkish(first.name_tr);
    const slugEn = slugifyTurkish(first.name_en);

    payloads.push({
      product: {
        category_id: first.resolvedCategory.id,
        name_tr: first.name_tr,
        name_en: first.name_en,
        slug_tr: slugTr,
        slug_en: slugEn,
        description_tr:
          first.description_tr ||
          'Gedikpaşa atölyesinde seçilmiş dana derisinden el işçiliği ile üretilmiştir.',
        description_en:
          first.description_en ||
          'Hand-lasted in our Istanbul workshop from full-grain calfskin.',
        material_tr:
          first.material_tr || '%100 Hakiki Dana Derisi · Kösele / Kauçuk Taban',
        material_en:
          first.material_en || '100% Full-Grain Calfskin · Leather/Rubber Outsole',
        purchase_price: first.purchase_price,
        base_price: first.base_price,
        discount_price: first.discount_price,
        featured_image: defaultImg,
        images: [defaultImg],
        is_bestseller: false,
        is_active: true,
      },
      variants: groupRows.map((r) => ({
        color_tr: r.color_tr,
        color_en: r.color_en,
        color_code: inferColorHex(r.color_tr, r.color_en, r.color_code),
        size: r.size,
        sku: r.sku,
        barcode: r.barcode || null,
        stock_quantity: r.stock_quantity,
        purchase_price: r.purchase_price,
        price_override: null,
        images: [defaultImg],
      })),
    });
  }

  return payloads;
}

export function buildSampleCsvContent(): string {
  const lines = [
    REQUIRED_IMPORT_HEADERS.join(','),
    'Beyoğlu Klasik Oxford,Beyoglu Classic Oxford,Erkek Ayakkabı,Konyak,Cognac,41,KVK-SMPL-41,8690001112201,1250,3490,8',
    'Beyoğlu Klasik Oxford,Beyoglu Classic Oxford,Erkek Ayakkabı,Konyak,Cognac,42,KVK-SMPL-42,8690001112202,1250,3490,10',
    'Nişantaşı Minimal Loafer,Nisantasi Minimal Loafer,Kadın Ayakkabı,Fildişi,Ivory,38,KVK-SMPL-38,8690001112203,1150,3190,6',
  ];
  return `\uFEFF${lines.join('\n')}`;
}
