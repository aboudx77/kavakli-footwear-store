import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { OrderTrackingView } from '@/components/storefront/OrderTrackingView';
import { getDictionary, parseLocale } from '@/lib/i18n';

interface OrderTrackingPageProps {
  readonly searchParams: Promise<{ no?: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const dict = getDictionary(locale);

  return {
    title: `${dict.tracking.title} | ${dict.brand.name}`,
  };
}

export default async function OrderTrackingPage({
  searchParams,
}: OrderTrackingPageProps) {
  const [rawParams, cookieStore] = await Promise.all([
    searchParams,
    cookies(),
  ]);
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const dict = getDictionary(locale);

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 py-10 md:py-14">
      <nav
        aria-label={locale === 'en' ? 'Breadcrumb' : 'Gezinti yolu'}
        className="mb-6 flex items-center gap-1.5 text-xs text-muted"
      >
        <Link href="/" className="hover:text-ink transition-colors">
          {dict.pdp.breadcrumbHome}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 opacity-60" strokeWidth={1.5} />
        <span className="text-ink font-medium">{dict.tracking.title}</span>
      </nav>

      <header className="max-w-3xl mx-auto pb-6 mb-8 border-b border-[var(--border-hairline)]">
        <h1 className="font-display text-[34px] md:text-[44px] font-medium text-ink leading-[1.1] tracking-[-0.02em]">
          {dict.tracking.title}
        </h1>
        <p className="text-sm text-secondary mt-2">{dict.tracking.subtitle}</p>
      </header>

      <OrderTrackingView initialOrderNumber={rawParams.no?.trim() ?? ''} />
    </div>
  );
}
