import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  processSignedPaymentWebhook,
  signWebhookPayload,
  verifySandboxAuthorizeToken,
} from '@/lib/payment/adapter';
import { getDataProvider } from '@/lib/repositories';
import {
  checkRateLimit,
  getClientIp,
  getRetryAfterSeconds,
} from '@/lib/utils/rate-limit';

const sandboxAuthorizeSchema = z.object({
  orderId: z.string().trim().min(1).max(128),
  orderNumber: z.string().trim().min(4).max(40),
  sandboxToken: z.string().trim().min(16).max(128),
  action: z.enum(['approve', 'decline']).default('approve'),
});

export async function POST(request: Request) {
  if (getDataProvider() !== 'local') {
    return NextResponse.json(
      { error: 'SANDBOX_UNAVAILABLE_IN_PRODUCTION' },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`sandbox-3ds:${ip}`, {
    limit: 15,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'RATE_LIMITED' },
      {
        status: 429,
        headers: { 'Retry-After': String(getRetryAfterSeconds(limit.resetAt)) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = sandboxAuthorizeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'VALIDATION_ERROR' }, { status: 400 });
  }

  const { orderId, orderNumber, sandboxToken, action } = parsed.data;
  if (!verifySandboxAuthorizeToken(orderId, orderNumber, sandboxToken)) {
    return NextResponse.json({ error: 'INVALID_SANDBOX_TOKEN' }, { status: 401 });
  }

  const rawBody = JSON.stringify({
    orderId,
    providerId: `SANDBOX-3DS-${orderNumber}`,
    status: action === 'approve' ? 'success' : 'failed',
  });
  const signature = signWebhookPayload(rawBody);

  const result = await processSignedPaymentWebhook({
    rawBody,
    signatureHeader: signature,
  });

  return NextResponse.json(result.body, { status: result.status });
}
