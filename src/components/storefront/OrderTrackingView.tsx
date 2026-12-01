'use client';

import {
  CheckCircle2,
  Package,
  PackageSearch,
  Truck,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { formatPrice } from '@/lib/utils/pricing';
import { formatTurkishPhoneDisplay } from '@/lib/validations/checkout';
import type { EuShoeSize } from '@/types/catalog';
import type { OrderStatus, PaymentMethod, PaymentStatus } from '@/types/order';

interface TrackedOrderItem {
  readonly id: string;
  readonly productNameTr: string;
  readonly productNameEn: string;
  readonly colorTr: string;
  readonly colorEn: string;
  readonly size: EuShoeSize;
  readonly unitPrice: number;
  readonly quantity: number;
  readonly totalPrice: number;
}

interface TrackedOrderData {
  readonly orderNumber: string;
  readonly status: OrderStatus;
  readonly paymentMethod: PaymentMethod;
  readonly paymentStatus: PaymentStatus;
  readonly subtotal: number;
  readonly shippingFee: number;
  readonly codFee: number;
  readonly totalAmount: number;
  readonly shippingCarrier: string;
  readonly trackingNumber: string | null;
  readonly shippedAt: string | null;
  readonly createdAt: string;
  readonly shippingCity: string;
  readonly shippingDistrict: string;
  readonly items: readonly TrackedOrderItem[];
}

export function OrderTrackingView({
  initialOrderNumber = '',
}: {
  readonly initialOrderNumber?: string;
}) {
  const { locale, dict } = useI18n();
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tracked, setTracked] = useState<TrackedOrderData | null>(null);

  const handleLookup = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isLoading) return;

    setErrorMsg(null);
    setTracked(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, phone }),
      });

      if (res.status === 429) {
        setErrorMsg(
          locale === 'en'
            ? 'Too many lookup requests. Please wait a minute.'
            : 'Çok fazla sorgulama yapıldı. Lütfen bir dakika bekleyin.'
        );
        return;
      }

      if (!res.ok) {
        setErrorMsg(dict.tracking.notFound);
        return;
      }

      const data = (await res.json()) as { order: TrackedOrderData };
      setTracked(data.order);
    } catch {
      setErrorMsg(dict.errors.generic);
    } finally {
      setIsLoading(false);
    }
  };

  const getStepIndex = (status: OrderStatus): number => {
    switch (status) {
      case 'pending':
      case 'paid':
        return 0;
      case 'preparing':
        return 1;
      case 'shipped':
        return 2;
      case 'delivered':
        return 3;
      default:
        return -1;
    }
  };

  const timelineSteps = [
    {
      label:
        tracked?.status === 'paid'
          ? dict.tracking.statusPaid
          : dict.tracking.statusPending,
      Icon: CheckCircle2,
    },
    { label: dict.tracking.statusPreparing, Icon: Package },
    { label: dict.tracking.statusShipped, Icon: Truck },
    { label: dict.tracking.statusDelivered, Icon: PackageSearch },
  ];

  const activeStep = tracked ? getStepIndex(tracked.status) : -1;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="p-6 md:p-8 bg-sand border border-[#E6E2DA] rounded-3xl">
        <form onSubmit={handleLookup} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="track-orderNumber"
                className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
              >
                {dict.tracking.orderNumberLabel}
              </label>
              <input
                id="track-orderNumber"
                type="text"
                required
                placeholder="AYK-2026-1001"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                className="w-full min-h-[46px] px-4 bg-canvas border border-[#E6E2DA] rounded-xl text-base md:text-sm text-ink tabular-nums focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label
                htmlFor="track-phone"
                className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
              >
                {dict.tracking.phoneLabel}
              </label>
              <input
                id="track-phone"
                type="tel"
                inputMode="tel"
                required
                placeholder="05XX XXX XX XX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={() => setPhone((prev) => formatTurkishPhoneDisplay(prev))}
                className="w-full min-h-[46px] px-4 bg-canvas border border-[#E6E2DA] rounded-xl text-base md:text-sm text-ink tabular-nums focus:outline-none focus:border-ink"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="h-12 w-full sm:w-auto px-8 bg-[#181816] text-[#FAF9F6] text-xs uppercase tracking-[0.14em] font-medium rounded-full hover:bg-[#9A5B2C] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isLoading ? dict.checkout.processing : dict.tracking.searchCta}
          </button>
        </form>

        {errorMsg && (
          <p
            role="alert"
            className="mt-4 p-3.5 bg-canvas border border-[#B91C1C]/35 rounded-2xl text-sm text-[#991B1B]"
          >
            {errorMsg}
          </p>
        )}
      </div>

      {tracked && (
        <div className="mt-8 p-6 md:p-8 bg-canvas border border-[#E6E2DA] rounded-2xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
            <div>
              <p className="text-xs uppercase tracking-[0.08em] text-muted">
                {tracked.shippingDistrict} / {tracked.shippingCity}
              </p>
              <h2 className="font-display text-2xl font-medium text-ink tabular-nums mt-0.5">
                {tracked.orderNumber}
              </h2>
            </div>

            {tracked.trackingNumber && (
              <div className="px-5 py-2 bg-sand border border-[#E6E2DA] rounded-full text-xs">
                <span className="text-muted mr-2">
                  {dict.tracking.trackingNumberLabel}:
                </span>
                <span className="font-semibold text-cognac tabular-nums text-sm">
                  {tracked.trackingNumber}
                </span>
              </div>
            )}
          </div>

          {/* Status Timeline */}
          {tracked.status === 'cancelled' ? (
            <div className="p-4 bg-[#B91C1C]/8 border border-[#B91C1C]/30 rounded-2xl flex items-center gap-3 text-sm text-[#991B1B]">
              <XCircle size={18} strokeWidth={1.5} aria-hidden="true" />
              <span>{dict.tracking.statusCancelled}</span>
            </div>
          ) : (
            <ol className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              {timelineSteps.map((step, idx) => {
                const Icon = step.Icon;
                const completed = idx <= activeStep;
                const isCurrent = idx === activeStep;
                return (
                  <li
                    key={step.label}
                    className={`p-3.5 border rounded-xl flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 ${
                      isCurrent
                        ? 'border-ink bg-sand'
                        : completed
                          ? 'border-[var(--border-strong)] bg-canvas'
                          : 'border-[var(--border-hairline)] bg-canvas/50 opacity-50'
                    }`}
                  >
                    <Icon
                      size={18}
                      strokeWidth={1.5}
                      className={completed ? 'text-cognac' : 'text-muted'}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium text-ink">
                      {step.label}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}

          {/* Tracked Items Summary */}
          <ul className="divide-y divide-[var(--border-hairline)] pt-2">
            {tracked.items.map((item) => (
              <li
                key={item.id}
                className="py-3 flex items-center justify-between text-sm"
              >
                <div>
                  <p className="font-medium text-ink">
                    {locale === 'en' ? item.productNameEn : item.productNameTr}
                  </p>
                  <p className="text-xs text-secondary tabular-nums">
                    {locale === 'en' ? item.colorEn : item.colorTr} · EU{' '}
                    {item.size} × {item.quantity}
                  </p>
                </div>
                <span className="font-medium text-ink tabular-nums">
                  {formatPrice(item.totalPrice, locale)}
                </span>
              </li>
            ))}
          </ul>

          <div className="pt-3 border-t border-[var(--border-hairline)] flex justify-between text-sm font-medium text-ink">
            <span>{dict.checkout.totalLabel}</span>
            <span className="tabular-nums">
              {formatPrice(tracked.totalAmount, locale)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
