import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { AdminDashboardView } from '@/components/admin/AdminDashboardView';
import { requireAdminPageSession } from '@/lib/auth/admin';
import { getDictionary, parseLocale } from '@/lib/i18n';
import { getCatalogRepository, getOrderRepository } from '@/lib/repositories';

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const dict = getDictionary(locale);

  return {
    title: `${dict.admin.title} | ${dict.brand.name}`,
  };
}

export default async function AdminDashboardPage() {
  await requireAdminPageSession();

  const cookieStore = await cookies();
  const locale = parseLocale(cookieStore.get('locale')?.value);

  const [orders, products] = await Promise.all([
    getOrderRepository().listOrders({ limit: 100 }),
    getCatalogRepository().getProducts({ locale }),
  ]);

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const ordersToday = orders.filter(
    (o) => o.created_at.slice(0, 10) === todayPrefix && o.status !== 'cancelled'
  ).length;

  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled' && o.status !== 'pending')
    .reduce((sum, o) => sum + o.total_amount, 0);

  const pendingShipments = orders.filter(
    (o) => o.status === 'paid' || o.status === 'preparing'
  ).length;

  let lowStockSkus = 0;
  for (const product of products) {
    for (const variant of product.variants) {
      if (variant.stock_quantity <= 3) {
        lowStockSkus += 1;
      }
    }
  }

  return (
    <AdminDashboardView
      ordersToday={ordersToday}
      totalRevenue={totalRevenue}
      pendingShipments={pendingShipments}
      lowStockSkus={lowStockSkus}
      recentOrders={orders.slice(0, 8)}
    />
  );
}
