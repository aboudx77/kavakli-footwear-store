'use client';

import { useRouter } from 'next/navigation';
import { Download, Truck, XCircle } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import { formatPrice } from '@/lib/utils/pricing';
import type { Order, OrderStatus } from '@/types/order';

type OrderTabFilter = 'all' | 'pending' | 'preparing' | 'shipped' | 'cancelled';

export function AdminOrdersTable({
  initialOrders,
}: {
  readonly initialOrders: readonly Order[];
}) {
  const router = useRouter();
  const { locale, dict } = useI18n();

  const [orders, setOrders] = useState<readonly Order[]>(initialOrders);
  const [activeTab, setActiveTab] = useState<OrderTabFilter>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [trackingInputs, setTrackingInputs] = useState<Record<string, string>>(
    () => {
      const init: Record<string, string> = {};
      for (const order of initialOrders) {
        if (order.tracking_number) {
          init[order.id] = order.tracking_number;
        }
      }
      return init;
    }
  );
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const tabs: readonly { key: OrderTabFilter; label: string }[] = [
    { key: 'all', label: dict.admin.tabAll },
    { key: 'pending', label: dict.admin.tabPending },
    { key: 'preparing', label: dict.admin.tabPreparing },
    { key: 'shipped', label: dict.admin.tabShipped },
    { key: 'cancelled', label: dict.admin.tabCancelled },
  ];

  const filteredOrders = orders.filter((order) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'preparing') {
      return order.status === 'preparing' || order.status === 'paid';
    }
    if (activeTab === 'shipped') {
      return order.status === 'shipped' || order.status === 'delivered';
    }
    return order.status === activeTab;
  });

  const getStatusLabel = (status: OrderStatus): string => {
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

  const toggleSelectOrder = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExportArasCsv = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setFeedbackMsg(null);

    try {
      const query =
        selectedIds.size > 0
          ? `?ids=${encodeURIComponent(Array.from(selectedIds).join(','))}`
          : '';
      const res = await fetch(`/api/export/aras${query}`);
      if (!res.ok) return;

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aras-kargo-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setOrders((prev) =>
        prev.map((o) => {
          const matchesTarget =
            selectedIds.size > 0
              ? selectedIds.has(o.id) && o.status !== 'cancelled'
              : o.status === 'preparing' || o.status === 'paid';
          return matchesTarget ? { ...o, aras_export_status: true } : o;
        })
      );
      setSelectedIds(new Set());
      router.refresh();
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveTracking = async (orderId: string) => {
    const code = (trackingInputs[orderId] ?? '').trim();
    if (code.length < 4 || busyOrderId) return;

    setBusyOrderId(orderId);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/tracking`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingNumber: code }),
      });
      if (!res.ok) return;

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, status: 'shipped', tracking_number: code }
            : o
        )
      );
      setFeedbackMsg(dict.admin.trackingSaved);
      router.refresh();
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (busyOrderId) return;
    setBusyOrderId(orderId);
    setFeedbackMsg(null);

    try {
      const res = await fetch(`/api/admin/orders/${orderId}/cancel`, {
        method: 'POST',
      });
      if (!res.ok) return;

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status: 'cancelled' } : o
        )
      );
      setConfirmCancelId(null);
      setFeedbackMsg(dict.admin.orderCancelled);
      router.refresh();
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-cognac font-medium">
            {dict.brand.name}
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium text-ink mt-1">
            {dict.admin.orders}
          </h1>
        </div>

        <button
          type="button"
          disabled={isExporting || orders.length === 0}
          onClick={handleExportArasCsv}
          className="min-h-[44px] px-6 inline-flex items-center justify-center gap-2 bg-[#181816] text-[#FAF9F6] text-xs uppercase tracking-[0.12em] font-medium rounded-full hover:bg-[#9A5B2C] disabled:opacity-45 transition-colors cursor-pointer"
        >
          <Download size={15} strokeWidth={1.5} aria-hidden="true" />
          <span>
            {selectedIds.size > 0
              ? `${dict.admin.exportAras} (${selectedIds.size})`
              : dict.admin.exportSelectedOrReady}
          </span>
        </button>
      </header>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2" role="tablist">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={`min-h-[44px] px-5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#181816] text-[#FAF9F6] border-[#181816]'
                  : 'bg-canvas text-secondary border-[#E6E2DA] hover:border-ink hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {feedbackMsg && (
        <p
          role="status"
          className="px-5 py-3 bg-sand border border-[#E6E2DA] rounded-2xl text-xs font-medium text-ink"
        >
          {feedbackMsg}
        </p>
      )}

      {/* Orders Table */}
      <div className="border border-[#E6E2DA] rounded-2xl bg-canvas overflow-hidden">
        {filteredOrders.length === 0 ? (
          <p className="p-10 text-sm text-secondary text-center">
            {dict.admin.noOrdersYet}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-sand/60 text-xs uppercase tracking-[0.06em] text-muted">
                  <th className="py-3 px-3 w-10">
                    <span className="sr-only">
                      {locale === 'en' ? 'Select' : 'Seç'}
                    </span>
                  </th>
                  <th className="py-3 px-4 font-medium">{dict.admin.orderCol}</th>
                  <th className="py-3 px-4 font-medium">{dict.admin.customerCol}</th>
                  <th className="py-3 px-4 font-medium">{dict.admin.paymentCol}</th>
                  <th className="py-3 px-4 font-medium">{dict.admin.totalCol}</th>
                  <th className="py-3 px-4 font-medium">{dict.admin.statusCol}</th>
                  <th className="py-3 px-4 font-medium">{dict.admin.actionsCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filteredOrders.map((order) => {
                  const isBusy = busyOrderId === order.id;
                  const isCancelled = order.status === 'cancelled';

                  return (
                    <tr key={order.id} className="align-top hover:bg-sand/30">
                      <td className="py-4 px-3">
                        <input
                          type="checkbox"
                          disabled={isCancelled}
                          checked={selectedIds.has(order.id)}
                          onChange={() => toggleSelectOrder(order.id)}
                          aria-label={order.order_number}
                          className="h-5 w-5 accent-[#1A1918] cursor-pointer"
                        />
                      </td>

                      <td className="py-4 px-4">
                        <p className="font-medium text-ink tabular-nums">
                          {order.order_number}
                        </p>
                        {order.aras_export_status && (
                          <span className="mt-1 inline-block px-2.5 py-0.5 bg-sand border border-[#E6E2DA] text-[10px] uppercase tracking-[0.06em] text-cognac rounded-full">
                            {dict.admin.arasExportedBadge}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4 text-xs text-secondary space-y-0.5">
                        <p className="text-sm font-medium text-ink">
                          {order.customer_name}
                        </p>
                        <p className="tabular-nums">{order.customer_phone}</p>
                        <p>
                          {order.shipping_address.district} /{' '}
                          {order.shipping_address.city}
                        </p>
                      </td>

                      <td className="py-4 px-4 text-xs text-secondary">
                        {order.payment_method === 'cash_on_delivery'
                          ? dict.admin.codBadge
                          : dict.admin.cardBadge}
                      </td>

                      <td className="py-4 px-4 font-medium text-ink tabular-nums">
                        {formatPrice(order.total_amount, locale)}
                      </td>

                      <td className="py-4 px-4 text-xs">
                        <span className="font-medium text-ink block">
                          {getStatusLabel(order.status)}
                        </span>
                        {order.tracking_number && (
                          <span className="mt-1 inline-flex items-center gap-1 text-cognac tabular-nums">
                            <Truck size={12} strokeWidth={1.5} aria-hidden="true" />
                            <span>{order.tracking_number}</span>
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        {!isCancelled && order.status !== 'delivered' && (
                          <div className="flex flex-col gap-2 min-w-[240px]">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                placeholder={dict.admin.enterTracking}
                                aria-label={`${order.order_number} ${dict.admin.enterTracking}`}
                                value={trackingInputs[order.id] ?? ''}
                                onChange={(e) =>
                                  setTrackingInputs((prev) => ({
                                    ...prev,
                                    [order.id]: e.target.value,
                                  }))
                                }
                                className="flex-1 min-h-[44px] md:min-h-[38px] px-3.5 bg-canvas border border-[#E6E2DA] rounded-full text-base md:text-xs text-ink tabular-nums focus:outline-none focus:border-ink"
                              />
                              <button
                                type="button"
                                disabled={
                                  isBusy ||
                                  (trackingInputs[order.id] ?? '').trim().length < 4
                                }
                                onClick={() => void handleSaveTracking(order.id)}
                                className="min-h-[44px] md:min-h-[38px] px-4 bg-[#181816] text-[#FAF9F6] rounded-full text-xs font-medium hover:bg-[#9A5B2C] disabled:opacity-45 cursor-pointer shrink-0 transition-colors"
                              >
                                {dict.admin.saveTracking}
                              </button>
                            </div>

                            {order.status !== 'shipped' &&
                              (confirmCancelId === order.id ? (
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="text-[#991B1B]">
                                    {dict.admin.confirmCancelOrder}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleCancelOrder(order.id)}
                                    className="min-h-[44px] md:min-h-[36px] px-3.5 bg-[#B91C1C] text-white rounded-full font-medium cursor-pointer"
                                  >
                                    {dict.admin.cancelOrder}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmCancelId(null)}
                                    className="min-h-[44px] md:min-h-[36px] px-2.5 text-muted hover:text-ink cursor-pointer"
                                  >
                                    {dict.cart.close}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(order.id)}
                                  className="self-start min-h-[44px] md:min-h-[36px] inline-flex items-center gap-1 text-xs text-muted hover:text-[#B91C1C] transition-colors cursor-pointer"
                                >
                                  <XCircle size={13} strokeWidth={1.5} aria-hidden="true" />
                                  <span>{dict.admin.cancelOrder}</span>
                                </button>
                              ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
