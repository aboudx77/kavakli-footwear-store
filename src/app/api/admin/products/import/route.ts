import { NextResponse } from 'next/server';
import { requireAdminApiAuth } from '@/lib/auth/admin';
import { getCatalogRepository } from '@/lib/repositories';
import {
  buildUpsertPayloadsFromRows,
  parseSpreadsheetBuffer,
} from '@/lib/utils/excel-parser';
import {
  MAX_IMPORT_FILE_BYTES,
  validateImportFileMeta,
} from '@/lib/validations/product-import';

export async function POST(request: Request) {
  const auth = await requireAdminApiAuth(request);
  if (!auth.ok) return auth.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'INVALID_MULTIPART' }, { status: 400 });
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'MISSING_FILE' }, { status: 400 });
  }

  const fileCheck = validateImportFileMeta({
    name: file.name,
    type: file.type,
    size: file.size,
  });
  if (!fileCheck.valid) {
    const status = file.size > MAX_IMPORT_FILE_BYTES ? 413 : 400;
    return NextResponse.json({ error: fileCheck.reason }, { status });
  }

  try {
    const buffer = await file.arrayBuffer();
    const catalog = getCatalogRepository();
    const categories = await catalog.getCategories();
    const parsed = parseSpreadsheetBuffer(buffer, file.name, categories);

    if (parsed.rowLimitExceeded) {
      return NextResponse.json(
        {
          error: 'ROW_LIMIT_EXCEEDED',
          totalRows: parsed.totalRows,
          errors: parsed.errors,
        },
        { status: 413 }
      );
    }

    if (
      parsed.missingHeaders.length > 0 ||
      parsed.errors.length > 0 ||
      parsed.validRows.length === 0
    ) {
      return NextResponse.json(
        {
          error: 'IMPORT_VALIDATION_FAILED',
          missingHeaders: parsed.missingHeaders,
          errors: parsed.errors,
        },
        { status: 400 }
      );
    }

    const payloads = buildUpsertPayloadsFromRows(parsed.validRows);
    const { created, updated } = await catalog.upsertBulkProducts(payloads);

    return NextResponse.json({
      ok: true,
      created,
      updated,
      rowCount: parsed.validRows.length,
    });
  } catch {
    return NextResponse.json({ error: 'IMPORT_FAILED' }, { status: 500 });
  }
}
