import { NextResponse } from 'next/server';
import { processSignedPaymentWebhook } from '@/lib/payment/adapter';

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signatureHeader =
    request.headers.get('x-payment-signature') ??
    request.headers.get('x-iyzico-signature') ??
    request.headers.get('x-paytr-signature');

  const result = await processSignedPaymentWebhook({
    rawBody,
    signatureHeader,
  });

  return NextResponse.json(result.body, { status: result.status });
}
