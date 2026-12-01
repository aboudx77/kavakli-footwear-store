import { NextResponse } from 'next/server';
import { requireAdminApiAuth } from '@/lib/auth/admin';
import { getCatalogRepository } from '@/lib/repositories';
import { stockUpdateSchema } from '@/lib/validations/product-import';

export async function PATCH(request: Request) {
  const auth = await requireAdminApiAuth(request);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = stockUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'VALIDATION_ERROR' }, { status: 400 });
  }

  try {
    const updated = await getCatalogRepository().updateVariantStock(
      parsed.data.variantId,
      parsed.data.stockQuantity
    );
    if (!updated) {
      return NextResponse.json({ error: 'VARIANT_NOT_FOUND' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'STOCK_UPDATE_FAILED' }, { status: 500 });
  }
}
