import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { AdminProductsManager } from '@/components/admin/AdminProductsManager';
import { requireAdminPageSession } from '@/lib/auth/admin';
import { getDictionary, parseLocale } from '@/lib/i18n';
import { getCatalogRepository } from '@/lib/repositories';

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const dict = getDictionary(locale);

  return {
    title: `${dict.admin.products} | ${dict.brand.name}`,
  };
}

export default async function AdminProductsPage() {
  await requireAdminPageSession();

  const cookieStore = await cookies();
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const catalog = getCatalogRepository();

  const [categories, products] = await Promise.all([
    catalog.getCategories(),
    catalog.getProducts({ locale }),
  ]);

  return <AdminProductsManager categories={categories} products={products} />;
}
