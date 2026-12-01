import { NextResponse } from 'next/server';
import { requireAdminApiAuth } from '@/lib/auth/admin';
import { getOrderRepository } from '@/lib/repositories';
import { generateArasKargoCsv } from '@/lib/shipping/aras-csv';

export async function GET(request: Request) {
  const auth = await requireAdminApiAuth(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const idsParam = searchParams.get('ids')?.trim() ?? '';
  const statusParam = searchParams.get('status')?.trim() ?? '';

  const requestedIds = idsParam
    ? new Set(
        idsParam
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
    : null;

  try {
    const orderRepo = getOrderRepository();
    const allOrders = await orderRepo.listOrders({ limit: 500 });

    const targetOrders = allOrders.filter((order) => {
      if (order.status === 'cancelled') return false;
      if (requestedIds && requestedIds.size > 0) {
        return requestedIds.has(order.id);
      }
      if (statusParam === 'preparing') {
        return order.status === 'preparing';
      }
      if (statusParam === 'paid') {
        return order.status === 'paid';
      }
      return order.status === 'preparing' || order.status === 'paid';
    });

    if (targetOrders.length > 0) {
      await orderRepo.markArasExported(targetOrders.map((o) => o.id));
    }

    const csv = generateArasKargoCsv(targetOrders);
    const dateStamp = new Date().toISOString().slice(0, 10);

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="aras-kargo-${dateStamp}.csv"`,
        'Cache-Control': 'no-store, private',
      },
    });
  } catch {
    return NextResponse.json({ error: 'EXPORT_FAILED' }, { status: 500 });
  }
}
