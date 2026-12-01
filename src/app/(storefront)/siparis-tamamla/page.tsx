import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { CheckoutForm } from '@/components/storefront/CheckoutForm';
import { getDictionary, parseLocale } from '@/lib/i18n';

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = parseLocale(cookieStore.get('locale')?.value);
  const dict = getDictionary(locale);

  return {
    title: `${dict.checkout.pageTitle} | ${dict.brand.name}`,
  };
}

export default async function CheckoutPage() {
  const cookieStore = await cookies();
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
        <Link href="/sepet" className="hover:text-ink transition-colors">
          {dict.cart.title}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 opacity-60" strokeWidth={1.5} />
        <span className="text-ink font-medium">{dict.checkout.pageTitle}</span>
      </nav>

      <header className="pb-6 mb-8 border-b border-[var(--border-hairline)]">
        <h1 className="font-display text-[34px] md:text-[44px] font-medium text-ink leading-[1.1] tracking-[-0.02em]">
          {dict.checkout.pageTitle}
        </h1>
      </header>

      <CheckoutForm />
    </div>
  );
}
