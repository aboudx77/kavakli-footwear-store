import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/utils/site-url';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin',
        '/admin/',
        '/api/',
        '/sepet',
        '/siparis-tamamla',
        '/siparis-onay',
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
