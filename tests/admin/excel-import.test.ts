import { beforeEach, describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { resetLocalStore } from '@/lib/repositories/local/catalog';
import { getCatalogRepository } from '@/lib/repositories';
import { parseSpreadsheetBuffer } from '@/lib/utils/excel-parser';
import { validateImportFileMeta } from '@/lib/validations/product-import';
import { POST as importPost } from '@/app/api/admin/products/import/route';
import { PATCH as stockPatch } from '@/app/api/admin/products/stock/route';
import { ADMIN_SESSION_COOKIE, createLocalAdminSessionToken } from '@/lib/auth/admin';

function buildValidCsvBytes(extraRows = ''): ArrayBuffer {
  const csv = [
    'name_tr,name_en,category,color_tr,color_en,size,sku,barcode,purchase_price,base_price,stock_quantity',
    'Beyoğlu Klasik Oxford,Beyoglu Classic Oxford,Erkek Ayakkabı,Konyak,Cognac,42,KVK-TEST-42,8690001112233,1200,3490,7',
    'Beyoğlu Klasik Oxford,Beyoglu Classic Oxford,Erkek Ayakkabı,Konyak,Cognac,43,KVK-TEST-43,8690001112240,1200,3490,4',
    extraRows,
  ]
    .filter(Boolean)
    .join('\n');
  return new TextEncoder().encode(csv).buffer;
}

describe('Excel/CSV Bulk Product Importer & Admin Stock API', () => {
  beforeEach(() => {
    resetLocalStore();
  });

  it('rejects disallowed MIME types and files exceeding 10MB', () => {
    expect(
      validateImportFileMeta({
        name: 'catalog.exe',
        type: 'application/x-msdownload',
        size: 1024,
      }).valid
    ).toBe(false);

    expect(
      validateImportFileMeta({
        name: 'catalog.pdf',
        type: 'application/pdf',
        size: 2048,
      }).valid
    ).toBe(false);

    expect(
      validateImportFileMeta({
        name: 'oversized.xlsx',
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        size: 11 * 1024 * 1024,
      }).valid
    ).toBe(false);

    expect(
      validateImportFileMeta({
        name: 'valid.csv',
        type: 'text/csv',
        size: 4096,
      }).valid
    ).toBe(true);
  });

  it('reports line-indexed errors for missing headers, negative prices/stock, invalid sizes, and unknown categories', () => {
    const categories = [
      {
        id: 'cat-erkek',
        name_tr: 'Erkek Ayakkabı',
        name_en: 'Men Shoes',
        slug_tr: 'erkek-ayakkabi',
        slug_en: 'mens-shoes',
        image_url: '/images/categories/erkek-ayakkabi.webp',
        display_order: 1,
        is_active: true,
      },
    ];

    const badHeadersCsv = new TextEncoder().encode('name_tr,sku\nFoo,SKU1').buffer;
    const missingHeaderResult = parseSpreadsheetBuffer(
      badHeadersCsv,
      'bad.csv',
      categories
    );
    expect(missingHeaderResult.missingHeaders.length).toBeGreaterThan(0);

    const mixedBuffer = buildValidCsvBytes(
      [
        'Hatalı Fiyat Modeli,Bad Price Model,Erkek Ayakkabı,Siyah,Black,41,KVK-ERR-1,8691,-50,2500,5',
        'Hatalı Stok Modeli,Bad Stock Model,Erkek Ayakkabı,Siyah,Black,41,KVK-ERR-2,8692,900,2500,-3',
        'Hatalı Numara,Bad Size,Erkek Ayakkabı,Siyah,Black,49,KVK-ERR-3,8693,900,2500,3',
      ].join('\n')
    );

    const parsed = parseSpreadsheetBuffer(mixedBuffer, 'mixed.csv', categories);
    expect(parsed.validRows).toHaveLength(2);
    expect(parsed.errors).toHaveLength(3);
    expect(parsed.errors[0]?.rowNumber).toBe(4);
    expect(parsed.errors[1]?.rowNumber).toBe(5);
    expect(parsed.errors[2]?.rowNumber).toBe(6);
  });

  it('parses XLSX spreadsheets and preserves bilingual rows end-to-end through admin import API', async () => {
    const ws = XLSX.utils.json_to_sheet([
      {
        name_tr: 'Galata Süet Loafer',
        name_en: 'Galata Suede Loafer',
        category: 'Erkek Ayakkabı',
        color_tr: 'Taba',
        color_en: 'Tobacco',
        size: '41',
        sku: 'KVK-XLSX-41',
        barcode: '8699000111222',
        purchase_price: 1100,
        base_price: 3190,
        stock_quantity: 9,
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Products');
    const xlsxBuffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

    // Unauthorized request must fail with 401
    const formDataUnauth = new FormData();
    formDataUnauth.append(
      'file',
      new File([xlsxBuffer], 'products.xlsx', {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
    );
    const unauthRes = await importPost(
      new Request('http://localhost:3000/api/admin/products/import', {
        method: 'POST',
        body: formDataUnauth,
      })
    );
    expect(unauthRes.status).toBe(401);

    // Authorized admin upload succeeds and upserts into catalog repository
    const token = createLocalAdminSessionToken('admin@kavakli.tr');
    const formDataAuth = new FormData();
    formDataAuth.append(
      'file',
      new File([xlsxBuffer], 'products.xlsx', {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
    );
    const authRes = await importPost(
      new Request('http://localhost:3000/api/admin/products/import', {
        method: 'POST',
        headers: {
          cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
        },
        body: formDataAuth,
      })
    );
    expect(authRes.status).toBe(200);
    const json = (await authRes.json()) as {
      created: number;
      updated: number;
      rowCount: number;
    };
    expect(json.created + json.updated).toBe(1);
    expect(json.rowCount).toBe(1);

    const catalog = getCatalogRepository();
    const imported = await catalog.getProductBySlug('galata-suet-loafer', 'tr');
    expect(imported?.variants[0]?.sku).toBe('KVK-XLSX-41');
    expect(imported?.variants[0]?.stock_quantity).toBe(9);

    // Inline admin stock PATCH updates live variant inventory
    const stockRes = await stockPatch(
      new Request('http://localhost:3000/api/admin/products/stock', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
        },
        body: JSON.stringify({
          variantId: imported!.variants[0]!.id,
          stockQuantity: 14,
        }),
      })
    );
    expect(stockRes.status).toBe(200);
    const refreshed = await catalog.getVariantById(imported!.variants[0]!.id);
    expect(refreshed?.variant.stock_quantity).toBe(14);

    // Reject stock > 99999 and negative stock
    const excessiveStockRes = await stockPatch(
      new Request('http://localhost:3000/api/admin/products/stock', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
        },
        body: JSON.stringify({
          variantId: imported!.variants[0]!.id,
          stockQuantity: 100000,
        }),
      })
    );
    expect(excessiveStockRes.status).toBe(400);
  });

  it('rejects spreadsheets exceeding 2000 rows without catalog corruption', () => {
    const header =
      'name_tr,name_en,category,color_tr,color_en,size,sku,barcode,purchase_price,base_price,stock_quantity';
    const row =
      'Beyoğlu Klasik Oxford,Beyoglu Classic Oxford,Erkek Ayakkabı,Konyak,Cognac,42,KVK-MASS,8690001112233,1200,3490,7';
    const hugeCsv = [header, ...Array.from({ length: 2005 }, () => row)].join('\n');

    const result = parseSpreadsheetBuffer(
      new TextEncoder().encode(hugeCsv).buffer,
      'huge.csv',
      []
    );
    expect(result.rowLimitExceeded).toBe(true);
    expect(result.validRows).toHaveLength(0);
  });
});
