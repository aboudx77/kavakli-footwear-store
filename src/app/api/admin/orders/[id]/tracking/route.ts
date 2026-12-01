import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApiAuth } from '@/lib/auth/admin';
import { getOrderRepository } from '@/lib/repositories';

const trackingBodySchema = z.object({
  trackingNumber: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{4,40}$/, 'INVALID_TRACKING_FORMAT'),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApiAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: 'MISSING_ORDER_ID' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = trackingBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'VALIDATION_ERROR' }, { status: 400 });
  }

  try {
    const orderRepo = getOrderRepository();
    const existing = await orderRepo.getOrderById(id);
    if (!existing) {
      return NextResponse.json({ error: 'ORDER_NOT_FOUND' }, { status: 404 });
    }
    if (existing.status === 'cancelled' || existing.status === 'delivered') {
      return NextResponse.json(
        { error: 'INVALID_ORDER_STATE' },
        { status: 409 }
      );
    }

    const updated = await orderRepo.updateTrackingNumber(
      id,
      parsed.data.trackingNumber
    );
    if (!updated) {
      return NextResponse.json({ error: 'UPDATE_FAILED' }, { status: 409 });
    }

    return NextResponse.json({
      ok: true,
      trackingNumber: parsed.data.trackingNumber,
    });
  } catch {
    return NextResponse.json({ error: 'UPDATE_FAILED' }, { status: 500 });
  }
}
