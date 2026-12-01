import { AdminShell } from '@/components/admin/AdminShell';
import { requireAdminPageSession } from '@/lib/auth/admin';

export default async function AdminProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const admin = await requireAdminPageSession();

  return <AdminShell adminEmail={admin.email}>{children}</AdminShell>;
}
