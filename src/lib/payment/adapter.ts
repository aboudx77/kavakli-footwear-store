import 'server-only';
import crypto from 'node:crypto';
import { z } from 'zod';
import { getDataProvider, getOrderRepository } from '@/lib/repositories';

export type PaymentProviderName = 'iyzico' | 'paytr';

const LOCAL_SANDBOX_SECRET = 'kavakli-local-sandbox-webhook-secret';

const webhookPayloadSchema = z.object({
  orderId: z.string().trim().min(1).max(128),
  providerId: z.string().trim().min(1).max(128).optional(),
  status: z.enum(['success', 'failed']).default('success'),
});

export function getActivePaymentProvider(): PaymentProviderName {
  return process.env.PAYMENT_PROVIDER === 'paytr' ? 'paytr' : 'iyzico';
}

function getWebhookSecret(provider: PaymentProviderName): string | null {
  const raw =
    provider === 'paytr'
      ? process.env.PAYTR_MERCHANT_KEY
      : process.env.IYZICO_WEBHOOK_SECRET || process.env.IYZICO_SECRET_KEY;

  if (raw && raw.trim().length >= 8 && !raw.startsWith('your-')) {
    return raw.trim();
  }

  if (getDataProvider() === 'local') {
    return LOCAL_SANDBOX_SECRET;
  }

  return null;
}

function computeHmacHex(rawBody: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(rawBody, 'utf8')
    .digest('hex');
}

function timingSafeHexEqual(expectedHex: string, providedHex: string): boolean {
  const normalizedProvided = providedHex.trim().replace(/^sha256=/i, '');
  if (!normalizedProvided) return false;

  const expectedBuf = Buffer.from(expectedHex.toLowerCase(), 'utf8');
  const providedBuf = Buffer.from(normalizedProvided.toLowerCase(), 'utf8');

  if (expectedBuf.length !== providedBuf.length || expectedBuf.length === 0) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Computes an HMAC-SHA256 signature over raw webhook payload text.
 */
export function signWebhookPayload(
  rawBody: string,
  provider: PaymentProviderName = getActivePaymentProvider()
): string {
  const secret = getWebhookSecret(provider);
  if (!secret) {
    throw new Error(`Payment webhook secret missing for provider: ${provider}`);
  }
  return computeHmacHex(rawBody, secret);
}

/**
 * Verifies raw request body HMAC-SHA256 signature using timingSafeEqual.
 */
export function verifyPaymentWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  provider: PaymentProviderName = getActivePaymentProvider()
): boolean {
  if (!signatureHeader || !rawBody) return false;
  const secret = getWebhookSecret(provider);
  if (!secret) return false;

  const expectedHex = computeHmacHex(rawBody, secret);
  return timingSafeHexEqual(expectedHex, signatureHeader);
}

export function createSandboxAuthorizeToken(
  orderId: string,
  orderNumber: string
): string {
  const secret =
    process.env.ADMIN_SESSION_SECRET ||
    getWebhookSecret('iyzico') ||
    LOCAL_SANDBOX_SECRET;
  return computeHmacHex(`3DS:${orderId}:${orderNumber}`, secret);
}

export function verifySandboxAuthorizeToken(
  orderId: string,
  orderNumber: string,
  token: string
): boolean {
  const expected = createSandboxAuthorizeToken(orderId, orderNumber);
  return timingSafeHexEqual(expected, token);
}

export interface WebhookProcessResult {
  readonly status: 200 | 400 | 401 | 404 | 409 | 500;
  readonly body: Record<string, unknown>;
}

export async function processSignedPaymentWebhook(params: {
  readonly rawBody: string;
  readonly signatureHeader: string | null;
  readonly provider?: PaymentProviderName;
}): Promise<WebhookProcessResult> {
  const provider = params.provider ?? getActivePaymentProvider();

  if (
    !verifyPaymentWebhookSignature(
      params.rawBody,
      params.signatureHeader,
      provider
    )
  ) {
    return {
      status: 401,
      body: { received: false, error: 'INVALID_SIGNATURE' },
    };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(params.rawBody);
  } catch {
    return {
      status: 400,
      body: { received: false, error: 'INVALID_JSON' },
    };
  }

  const parsed = webhookPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return {
      status: 400,
      body: { received: false, error: 'INVALID_PAYLOAD' },
    };
  }

  const { orderId, providerId, status } = parsed.data;
  const orderRepo = getOrderRepository();
  const existing = await orderRepo.getOrderById(orderId);

  if (!existing) {
    return {
      status: 404,
      body: { received: false, error: 'ORDER_NOT_FOUND' },
    };
  }

  if (status === 'failed') {
    return {
      status: 200,
      body: { received: true, confirmed: false, status: 'failed' },
    };
  }

  if (existing.payment_status === 'paid') {
    return {
      status: 200,
      body: {
        received: true,
        confirmed: false,
        alreadyConfirmed: true,
        orderNumber: existing.order_number,
      },
    };
  }

  try {
    const confirmed = await orderRepo.confirmOnlinePayment(orderId, providerId);
    if (!confirmed) {
      return {
        status: 409,
        body: {
          received: true,
          confirmed: false,
          error: 'OUT_OF_STOCK_OR_INVALID_STATE',
        },
      };
    }

    return {
      status: 200,
      body: {
        received: true,
        confirmed: true,
        orderNumber: existing.order_number,
      },
    };
  } catch {
    return {
      status: 500,
      body: {
        received: false,
        error: 'PAYMENT_CONFIRMATION_FAILED',
      },
    };
  }
}
