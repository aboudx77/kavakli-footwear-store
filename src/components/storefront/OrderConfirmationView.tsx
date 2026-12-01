'use client';

import Link from 'next/link';
import { CheckCircle2, PackageSearch, Truck } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';
import { formatPrice } from '@/lib/utils/pricing';
import type { OrderItem, OrderStatus, PaymentMethod, PaymentStatus } from '@/types/order';

export interface SafeConfirmationOrder {
  readonly orderNumber: string;
  readonly status: OrderStatus;
  readonly paymentMethod: PaymentMethod;
  readonly paymentStatus: PaymentStatus;
  readonly subtotal: number;
  readonly shippingFee: number;
  readonly codFee: number;
  readonly totalAmount: number;
  readonly shippingCity: string;
  readonly shippingDistrict: string;
  readonly items: readonly OrderItem[];
}

export function OrderConfirmationView({
  order,
}: {
  readonly order: SafeConfirmationOrder;
}) {
  const { locale, dict } = useI18n();

  const paymentLabel =
    order.paymentMethod === 'cash_on_delivery'
      ? dict.checkout.paymentCodTitle
      : dict.checkout.paymentCardTitle;

  const statusLabel =
    order.status === 'paid'
      ? dict.tracking.statusPaid
      : order.status === 'preparing'
        ? dict.tracking.statusPreparing
        : dict.tracking.statusPending;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="p-7 md:p-10 bg-sand border border-[#E6E2DA] rounded-3xl text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-canvas border border-[var(--border-hairline)] text-[var(--status-success)]">
          <CheckCircle2 size={24} strokeWidth={1.5} aria-hidden="true" />
        </div>

        <p className="mt-4 text-xs uppercase tracking-[0.14em] text-cognac font-medium">
          {statusLabel}
        </p>

        <h1 className="mt-2 font-display text-3xl md:text-4xl font-medium text-ink">
          {locale === 'en'
            ? 'Thank You for Your Order'
            : 'Siparişiniz Alındı'}
        </h1>

        <p className="mt-3 text-sm text-secondary max-w-lg mx-auto leading-relaxed">
          {locale === 'en'
            ? 'Your handcrafted leather pairs are scheduled for inspection and dispatch via Aras Kargo from our Gedikpaşa workshop.'
            : 'El yapımı ayakkabılarınız Gedikpaşa atölyemizde son kalite kontrolünden geçirilerek Aras Kargo ile gönderilmek üzere sıraya alındı.'}
        </p>

        <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-x-6 gap-y-2 px-6 py-3.5 bg-canvas border border-[#E6E2DA] rounded-2xl text-sm">
          <div>
            <span className="text-muted text-xs uppercase tracking-[0.06em] block">
              {locale === 'en' ? 'Order Number' : 'Sipariş Numarası'}
            </span>
            <span className="font-medium text-ink tabular-nums">
              {order.orderNumber}
            </span>
          </div>
          <div className="h-6 w-px bg-[var(--border-hairline)] hidden sm:block" />
          <div>
            <span className="text-muted text-xs uppercase tracking-[0.06em] block">
              {locale === 'en' ? 'Destination' : 'Teslimat Bölgesi'}
            </span>
            <span className="font-medium text-ink">
              {order.shippingDistrict} / {order.shippingCity}
            </span>
          </div>
          <div className="h-6 w-px bg-[var(--border-hairline)] hidden sm:block" />
          <div>
            <span className="text-muted text-xs uppercase tracking-[0.06em] block">
              {dict.checkout.paymentSection}
            </span>
            <span className="font-medium text-ink">{paymentLabel}</span>
          </div>
        </div>
      </div>

      {/* Items & Totals Breakdown */}
      <div className="mt-8 p-6 md:p-8 bg-canvas border border-[#E6E2DA] rounded-2xl space-y-6">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <h2 className="font-display text-2xl font-medium text-ink">
            {locale === 'en' ? 'Order Summary' : 'Sipariş Detayı'}
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Truck size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>Aras Kargo</span>
          </span>
        </div>

        <ul className="divide-y divide-[var(--border-hairline)]">
          {order.items.map((item) => (
            <li
              key={item.id}
              className="py-3.5 flex items-center justify-between gap-4 text-sm"
            >
              <div>
                <p className="font-medium text-ink">
                  {locale === 'en' ? item.product_name_en : item.product_name_tr}
                </p>
                <p className="text-xs text-secondary mt-0.5 tabular-nums">
                  {locale === 'en' ? item.color_en : item.color_tr} · EU{' '}
                  {item.size} × {item.quantity}
                </p>
              </div>
              <span className="font-medium text-ink tabular-nums">
                {formatPrice(item.total_price, locale)}
              </span>
            </li>
          ))}
        </ul>

        <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2 text-sm">
          <div className="flex justify-between text-secondary">
            <span>{dict.cart.subtotal}</span>
            <span className="tabular-nums">
              {formatPrice(order.subtotal, locale)}
            </span>
          </div>
          <div className="flex justify-between text-secondary">
            <span>{dict.cart.shipping}</span>
            <span className="tabular-nums">
              {order.shippingFee === 0
                ? dict.cart.free
                : formatPrice(order.shippingFee, locale)}
            </span>
          </div>
          {order.codFee > 0 && (
            <div className="flex justify-between text-secondary">
              <span>{dict.checkout.codFeeLabel}</span>
              <span className="tabular-nums">
                {formatPrice(order.codFee, locale)}
              </span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-[var(--border-hairline)] font-medium text-ink text-base">
            <span>{dict.checkout.totalLabel}</span>
            <span className="tabular-nums">
              {formatPrice(order.totalAmount, locale)}
            </span>
          </div>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row gap-3">
          <Link
            href={`/siparis-takip?no=${encodeURIComponent(order.orderNumber)}`}
            className="flex-1 h-12 inline-flex items-center justify-center gap-2 bg-[#181816] text-[#FAF9F6] text-xs uppercase tracking-[0.14em] font-medium rounded-full hover:bg-[#9A5B2C] transition-colors"
          >
            <PackageSearch size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>{dict.nav.orderTracking}</span>
          </Link>
          <Link
            href="/tum-urunler"
            className="flex-1 h-12 inline-flex items-center justify-center border border-[#E6E2DA] bg-sand/50 text-xs uppercase tracking-[0.14em] font-medium text-ink rounded-full hover:border-ink hover:bg-sand transition-colors"
          >
            {dict.cart.continueShopping}
          </Link>
        </div>
      </div>
    </div>
  );
}
