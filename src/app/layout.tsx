import type { Metadata } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import { cookies } from 'next/headers';
import { CartProvider } from '@/lib/cart/context';
import { parseLocale } from '@/lib/i18n';
import { I18nProvider } from '@/lib/i18n/context';
import { getSiteUrl } from '@/lib/utils/site-url';
import './globals.css';

const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600'],
  variable: '--font-display-loaded',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600'],
  variable: '--font-sans-loaded',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: 'ATÖLYE ADIM | El Yapımı Deri Ayakkabı',
  description:
    'İstanbul atölyesinden doğrudan evinize el işçiliği hakiki deri erkek, kadın ayakkabı ve minimalist sneaker koleksiyonu.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialLocale = parseLocale(cookieStore.get('locale')?.value);

  return (
    <html
      lang={initialLocale}
      className={`${cormorantGaramond.variable} ${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-canvas text-ink">
        <I18nProvider initialLocale={initialLocale}>
          <CartProvider>{children}</CartProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
