import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { AdminOrdersTable } from '@/components/admin/AdminOrdersTable';
import { requireAdminPageSession } from '@/lib/auth/admin';
import { getDictionary, parseLocale } from '@/lib/i18n';
import { getOrderRepository } from '@/lib/repositories';

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const dict = getDictionary(locale);

  return {
    title: `${dict.admin.orders} | ${dict.brand.name}`,
  };
}

export default async function AdminOrdersPage() {
  await requireAdminPageSession();

  const orders = await getOrderRepository().listOrders({ limit: 200 });

  return <AdminOrdersTable initialOrders={orders} />;
}
