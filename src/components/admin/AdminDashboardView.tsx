'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CircleDollarSign,
  PackageCheck,
  ShoppingBag,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';
import { formatPrice } from '@/lib/utils/pricing';
import type { Order } from '@/types/order';

interface AdminDashboardViewProps {
  readonly ordersToday: number;
  readonly totalRevenue: number;
  readonly pendingShipments: number;
  readonly lowStockSkus: number;
  readonly recentOrders: readonly Order[];
}

export function AdminDashboardView({
  ordersToday,
  totalRevenue,
  pendingShipments,
  lowStockSkus,
  recentOrders,
}: AdminDashboardViewProps) {
  const { locale, dict } = useI18n();

  const stats = [
    {
      label: dict.admin.statOrdersToday,
      value: String(ordersToday),
      Icon: ShoppingBag,
    },
    {
      label: dict.admin.statTotalRevenue,
      value: formatPrice(totalRevenue, locale),
      Icon: CircleDollarSign,
    },
    {
      label: dict.admin.statPendingShipments,
      value: String(pendingShipments),
      Icon: PackageCheck,
    },
    {
      label: dict.admin.statLowStockSkus,
      value: String(lowStockSkus),
      Icon: AlertTriangle,
    },
  ];

  const getStatusLabel = (status: Order['status']): string => {
    switch (status) {
      case 'paid':
        return dict.tracking.statusPaid;
      case 'preparing':
        return dict.tracking.statusPreparing;
      case 'shipped':
        return dict.tracking.statusShipped;
      case 'delivered':
        return dict.tracking.statusDelivered;
      case 'cancelled':
        return dict.tracking.statusCancelled;
      default:
        return dict.tracking.statusPending;
    }
  };

  return (
    <div className="space-y-8">
      <header className="pb-5 border-b border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-cognac font-medium">
            {dict.brand.name}
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium text-ink mt-1">
            {dict.admin.dashboard}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/urunler"
            className="min-h-[44px] px-5 inline-flex items-center border border-[#E6E2DA] bg-sand/50 rounded-full text-xs font-medium text-ink hover:border-ink hover:bg-sand transition-colors"
          >
            {dict.admin.bulkImport}
          </Link>
          <Link
            href="/admin/siparisler"
            className="min-h-[44px] px-5 inline-flex items-center bg-[#181816] text-[#FAF9F6] rounded-full text-xs font-medium hover:bg-[#9A5B2C] transition-colors"
          >
            {dict.admin.orders}
          </Link>
        </div>
      </header>

      {/* 4 Restrained Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map(({ label, value, Icon }) => (
          <div
            key={label}
            className="p-5 bg-sand border border-[#E6E2DA] rounded-2xl flex items-start justify-between gap-3"
          >
            <div>
              <p className="text-xs uppercase tracking-[0.06em] text-muted">
                {label}
              </p>
              <p className="mt-2 font-display text-3xl font-medium text-ink tabular-nums">
                {value}
              </p>
            </div>
            <span className="w-9 h-9 rounded-full bg-canvas border border-[#E6E2DA] flex items-center justify-center shrink-0">
              <Icon
                size={16}
                strokeWidth={1.5}
                className="text-cognac"
                aria-hidden="true"
              />
            </span>
          </div>
        ))}
      </div>

      {/* Recent Orders */}
      <section className="border border-[#E6E2DA] rounded-2xl bg-canvas overflow-hidden">
        <div className="px-5 py-4 bg-sand/60 border-b border-[var(--border-hairline)] flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-medium text-ink">
            {dict.admin.recentOrdersTitle}
          </h2>
          <Link
            href="/admin/siparisler"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-ink hover:text-cognac transition-colors"
          >
            <span>{dict.admin.viewAllOrders}</span>
            <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="p-8 text-sm text-secondary text-center">
            {dict.admin.noOrdersYet}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-xs uppercase tracking-[0.06em] text-muted">
                  <th className="py-3 px-4 font-medium">{dict.admin.orderCol}</th>
                  <th className="py-3 px-4 font-medium">{dict.admin.customerCol}</th>
                  <th className="py-3 px-4 font-medium">{dict.admin.paymentCol}</th>
                  <th className="py-3 px-4 font-medium">{dict.admin.totalCol}</th>
                  <th className="py-3 px-4 font-medium">{dict.admin.statusCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-sand/40">
                    <td className="py-3.5 px-4 font-medium text-ink tabular-nums">
                      {order.order_number}
                    </td>
                    <td className="py-3.5 px-4 text-secondary">
                      <span>{order.customer_name}</span>
                      <span className="block text-xs text-muted">
                        {order.shipping_address.district} / {order.shipping_address.city}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-secondary">
                      {order.payment_method === 'cash_on_delivery'
                        ? dict.admin.codBadge
                        : dict.admin.cardBadge}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-ink tabular-nums">
                      {formatPrice(order.total_amount, locale)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-ink">
                      {getStatusLabel(order.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
