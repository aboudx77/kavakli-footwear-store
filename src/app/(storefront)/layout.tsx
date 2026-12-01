import { CartToastAndSheet } from '@/components/storefront/CartToastAndSheet';
import { StoreFooter } from '@/components/storefront/StoreFooter';
import { StoreHeader } from '@/components/storefront/StoreHeader';
import { getCatalogRepository } from '@/lib/repositories';

export default async function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const catalog = getCatalogRepository();
  const categories = await catalog.getCategories();

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <StoreHeader categories={categories} />
      <main className="flex-1">{children}</main>
      <StoreFooter categories={categories} />
      <CartToastAndSheet />
    </div>
  );
}
