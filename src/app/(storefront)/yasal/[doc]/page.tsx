import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import {
  LegalDocContent,
  type LegalPageSlug,
} from '@/components/storefront/LegalDocContent';
import { getDictionary, parseLocale } from '@/lib/i18n';

const VALID_LEGAL_DOCS = new Set<string>([
  'kvkk',
  'mesafeli-satis',
  'on-bilgilendirme',
  'iade-degisim',
]);

interface LegalDocPageProps {
  readonly params: Promise<{ doc: string }>;
}

export async function generateMetadata({
  params,
}: LegalDocPageProps): Promise<Metadata> {
  const [{ doc }, cookieStore] = await Promise.all([params, cookies()]);
  if (!VALID_LEGAL_DOCS.has(doc)) {
    return { title: 'ATÖLYE ADIM' };
  }

  const locale = parseLocale(cookieStore.get('locale')?.value);
  const dict = getDictionary(locale);

  const titleMap: Record<LegalPageSlug, string> = {
    kvkk: dict.checkout.kvkkTitle,
    'mesafeli-satis': dict.checkout.distanceSalesTitle,
    'on-bilgilendirme': dict.checkout.preInfoTitle,
    'iade-degisim': dict.footer.returnPolicy,
  };

  return {
    title: `${titleMap[doc as LegalPageSlug]} | ${dict.brand.name}`,
  };
}

export default async function LegalDocPage({ params }: LegalDocPageProps) {
  const { doc } = await params;

  if (!VALID_LEGAL_DOCS.has(doc)) {
    notFound();
  }

  return <LegalDocContent docSlug={doc as LegalPageSlug} />;
}
