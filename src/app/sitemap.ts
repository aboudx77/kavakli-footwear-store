import type { MetadataRoute } from 'next';
import { getCatalogRepository } from '@/lib/repositories';
import { getSiteUrl } from '@/lib/utils/site-url';

const LEGAL_DOC_SLUGS = [
  'kvkk',
  'mesafeli-satis',
  'on-bilgilendirme',
  'iade-degisim',
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const repo = getCatalogRepository();
  const [categories, products] = await Promise.all([
    repo.getCategories(),
    repo.getProducts(),
  ]);

  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${siteUrl}/tum-urunler`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/siparis-takip`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    ...LEGAL_DOC_SLUGS.map((doc) => ({
      url: `${siteUrl}/yasal/${doc}`,
      lastModified: now,
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    })),
  ];

  const categoryEntries: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${siteUrl}/${cat.slug_tr}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const productEntries: MetadataRoute.Sitemap = products
    .filter((p) => p.is_active)
    .map((product) => ({
      url: `${siteUrl}/urun/${product.slug_tr}`,
      lastModified: product.created_at ? new Date(product.created_at) : now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));

  return [...staticEntries, ...categoryEntries, ...productEntries];
}
