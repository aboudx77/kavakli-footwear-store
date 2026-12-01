import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCatalogRepository } from '@/lib/repositories';
import {
  checkRateLimit,
  getClientIp,
  getRetryAfterSeconds,
} from '@/lib/utils/rate-limit';
import type { VariantStockSnapshot } from '@/lib/cart/utils';

const reconcileSchema = z.object({
  variantIds: z.array(z.string().min(1).max(128)).max(50),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`reconcile:${ip}`, {
    limit: 45,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { snapshots: [], error: 'RATE_LIMITED' },
      {
        status: 429,
        headers: { 'Retry-After': String(getRetryAfterSeconds(limit.resetAt)) },
      }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = reconcileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ snapshots: [] }, { status: 400 });
    }

    const uniqueIds = Array.from(new Set(parsed.data.variantIds));
    if (uniqueIds.length === 0) {
      return NextResponse.json({ snapshots: [] });
    }

    const catalog = getCatalogRepository();
    const snapshots: VariantStockSnapshot[] = await Promise.all(
      uniqueIds.map(async (variantId) => {
        const match = await catalog.getVariantById(variantId);
        if (!match || !match.product.is_active) {
          return {
            variantId,
            available: false,
            stockQuantity: 0,
          };
        }

        const effectivePrice =
          match.variant.price_override ??
          match.product.discount_price ??
          match.product.base_price;

        return {
          variantId,
          available: match.variant.stock_quantity > 0,
          stockQuantity: match.variant.stock_quantity,
          unitPrice: effectivePrice,
        };
      })
    );

    return NextResponse.json({ snapshots });
  } catch {
    return NextResponse.json({ snapshots: [] }, { status: 500 });
  }
}
