import { NextResponse } from 'next/server';
import { requireAdminApiAuth } from '@/lib/auth/admin';
import { getOrderRepository } from '@/lib/repositories';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApiAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: 'MISSING_ORDER_ID' }, { status: 400 });
  }

  try {
    const orderRepo = getOrderRepository();
    const existing = await orderRepo.getOrderById(id);
    if (!existing) {
      return NextResponse.json({ error: 'ORDER_NOT_FOUND' }, { status: 404 });
    }

    if (existing.status === 'shipped' || existing.status === 'delivered') {
      return NextResponse.json(
        { error: 'ORDER_ALREADY_DISPATCHED' },
        { status: 409 }
      );
    }

    if (existing.status === 'cancelled') {
      return NextResponse.json(
        { error: 'ORDER_ALREADY_CANCELLED', stockRestored: false },
        { status: 409 }
      );
    }

    const stockRestored = await orderRepo.cancelOrder(id);
    return NextResponse.json({ ok: true, stockRestored });
  } catch {
    return NextResponse.json({ error: 'CANCEL_FAILED' }, { status: 500 });
  }
}
