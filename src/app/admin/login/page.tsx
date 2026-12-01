import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';
import { getAdminIdentity } from '@/lib/auth/admin';
import { getDictionary, parseLocale } from '@/lib/i18n';
import { getDataProvider } from '@/lib/repositories';

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const dict = getDictionary(locale);

  return {
    title: `${dict.admin.loginTitle} | ${dict.brand.name}`,
  };
}

export default async function AdminLoginPage() {
  const existingAdmin = await getAdminIdentity();
  if (existingAdmin) {
    redirect('/admin');
  }

  return <AdminLoginForm isLocalDemo={getDataProvider() === 'local'} />;
}
