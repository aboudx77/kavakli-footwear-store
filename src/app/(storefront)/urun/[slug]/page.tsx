import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { ProductDetailView } from '@/components/storefront/ProductDetailView';
import { parseLocale } from '@/lib/i18n';
import { getCatalogRepository } from '@/lib/repositories';
import {
  getEffectivePrice,
  getLocalizedCategorySlug,
  getLocalizedProductDescription,
  getLocalizedProductName,
} from '@/lib/utils/catalog-helpers';
import { roundCurrency } from '@/lib/utils/pricing';
import { getSiteUrl } from '@/lib/utils/site-url';

interface ProductPageProps {
  readonly params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const [{ slug }, cookieStore] = await Promise.all([params, cookies()]);
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const product = await getCatalogRepository().getProductBySlug(slug, locale);

  if (!product) {
    return { title: 'ATÖLYE ADIM' };
  }

  const title = getLocalizedProductName(product, locale);
  const description = getLocalizedProductDescription(product, locale);

  return {
    title: `${title} | ATÖLYE ADIM`,
    description,
    openGraph: {
      title: `${title} | ATÖLYE ADIM`,
      description,
      images: product.featured_image ? [product.featured_image] : undefined,
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const [{ slug }, cookieStore] = await Promise.all([params, cookies()]);
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const repo = getCatalogRepository();

  const [product, categories] = await Promise.all([
    repo.getProductBySlug(slug, locale),
    repo.getCategories(),
  ]);

  if (!product) {
    notFound();
  }

  const category =
    product.category ??
    categories.find((c) => c.id === product.category_id) ??
    null;

  const categorySlug = category
    ? getLocalizedCategorySlug(category, locale)
    : undefined;

  const sameCategoryProducts = await repo.getProducts({
    categorySlug,
    locale,
  });

  const relatedProducts = sameCategoryProducts
    .filter((item) => item.id !== product.id)
    .slice(0, 4);

  const siteUrl = getSiteUrl();
  const productName = getLocalizedProductName(product, locale);
  const productDesc = getLocalizedProductDescription(product, locale);
  const effectivePrice = roundCurrency(
    getEffectivePrice(product, product.variants[0])
  ).toFixed(2);
  const hasStock = product.variants.some((v) => v.stock_quantity > 0);
  const rawImages = [
    product.featured_image,
    ...product.images.filter((img) => img !== product.featured_image),
  ].filter(Boolean);
  const absoluteImages = rawImages.map((img) =>
    img.startsWith('http')
      ? img
      : `${siteUrl}${img.startsWith('/') ? '' : '/'}${img}`
  );

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: productName,
    description: productDesc,
    sku: product.variants[0]?.sku ?? product.id,
    image: absoluteImages,
    brand: {
      '@type': 'Brand',
      name: 'ATÖLYE ADIM',
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'TRY',
      price: effectivePrice,
      url: `${siteUrl}/urun/${slug}`,
      availability: hasStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <ProductDetailView
        product={product}
        category={category}
        relatedProducts={relatedProducts}
      />
    </>
  );
}
