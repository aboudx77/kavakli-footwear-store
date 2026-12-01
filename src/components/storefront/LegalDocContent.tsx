'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';

export type LegalPageSlug =
  | 'kvkk'
  | 'mesafeli-satis'
  | 'on-bilgilendirme'
  | 'iade-degisim';

interface LegalDocSection {
  readonly headingTr: string;
  readonly headingEn: string;
  readonly bodyTr: string;
  readonly bodyEn: string;
}

const LEGAL_DOC_DATA: Record<
  LegalPageSlug,
  {
    readonly titleTr: string;
    readonly titleEn: string;
    readonly sections: readonly LegalDocSection[];
  }
> = {
  kvkk: {
    titleTr: 'KVKK Aydınlatma Metni',
    titleEn: 'KVKK Privacy & Data Notice',
    sections: [
      {
        headingTr: '1. Veri Sorumlusu',
        headingEn: '1. Data Controller',
        bodyTr:
          '6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) uyarınca ATÖLYE ADIM Ayakkabıcılık (Gedikpaşa Mah. Fatih / İstanbul) veri sorumlusu sıfatıyla hareket etmektedir.',
        bodyEn:
          'Under Turkish Law No. 6698 on the Protection of Personal Data (KVKK), ATÖLYE ADIM Footwear (Gedikpaşa, Fatih / Istanbul) serves as the data controller.',
      },
      {
        headingTr: '2. İşleme Amaçları ve Hukuki Sebep',
        headingEn: '2. Purpose & Legal Basis',
        bodyTr:
          'Ad, soyad, telefon, isteğe bağlı e-posta ve teslimat adresi bilgileriniz; sipariş sözleşmesinin kurulması ve ifası, e-fatura düzenlenmesi ile Aras Kargo teslimat süreçlerinin tamamlanması amacıyla işlenir.',
        bodyEn:
          'Contact and delivery address details are processed strictly for executing the footwear purchase contract, issuing invoices, and completing Aras Kargo dispatch.',
      },
      {
        headingTr: '3. Saklama ve Haklarınız',
        headingEn: '3. Retention & Statutory Rights',
        bodyTr:
          'KVKK Madde 11 kapsamında verilerinizin işlenip işlenmediğini öğrenme, düzeltme ve mevzuatta öngörülen süreler sonunda silinmesini talep etme haklarına sahipsiniz.',
        bodyEn:
          'Under Article 11 of KVKK, you may request disclosure, correction, or erasure of personal records subject to statutory commercial retention requirements.',
      },
    ],
  },
  'on-bilgilendirme': {
    titleTr: 'Ön Bilgilendirme Formu',
    titleEn: 'Preliminary Information Form',
    sections: [
      {
        headingTr: '1. Satıcı ve Ürün Bilgileri',
        headingEn: '1. Seller & Product Details',
        bodyTr:
          'Satıcı: ATÖLYE ADIM Ayakkabıcılık, Gedikpaşa, Fatih / İstanbul. Tüm ürün fiyatları KDV dahil Türk Lirası (₺) cinsindendir.',
        bodyEn:
          'Seller: ATÖLYE ADIM Footwear, Gedikpaşa, Fatih / Istanbul. All listed footwear prices are inclusive of statutory VAT in Turkish Lira (₺).',
      },
      {
        headingTr: '2. Kargo ve Ödeme Şartları',
        headingEn: '2. Shipping & Payment Terms',
        bodyTr:
          '750 ₺ ve üzeri siparişlerde Aras Kargo teslimatı ücretsizdir; 750 ₺ altı siparişlerde kargo bedeli 59,90 ₺ olarak uygulanır. Kapıda Ödeme tercihi seçildiğinde 49,00 ₺ tahsilat hizmet bedeli eklenir.',
        bodyEn:
          'Aras Kargo delivery is complimentary on orders of 750 ₺ and above (otherwise 59.90 ₺). Selecting Cash on Delivery incurs a 49.00 ₺ courier collection surcharge.',
      },
    ],
  },
  'mesafeli-satis': {
    titleTr: 'Mesafeli Satış Sözleşmesi',
    titleEn: 'Distance Sales Agreement',
    sections: [
      {
        headingTr: '1. Konu ve Kapsam',
        headingEn: '1. Subject & Scope',
        bodyTr:
          'İşbu sözleşme, Alıcı’nın ATÖLYE ADIM internet mağazasından elektronik ortamda sipariş verdiği el yapımı ayakkabı ürünlerinin satışı ve teslimine ilişkin 6502 sayılı Kanun hükümlerini düzenler.',
        bodyEn:
          'This Distance Sales Agreement governs the online retail sale and Aras Kargo delivery of handcrafted leather footwear ordered by the Buyer pursuant to Turkish Consumer Law No. 6502.',
      },
      {
        headingTr: '2. Cayma Hakkı (14 Gün)',
        headingEn: '2. 14-Day Right of Withdrawal',
        bodyTr:
          'Alıcı, teslim tarihinden itibaren 14 gün içinde hiçbir gerekçe göstermeksizin Aras Kargo üzerinden ücretsiz iade veya EU numara değişimi talebinde bulunabilir.',
        bodyEn:
          'Within 14 days of delivery, the Buyer holds an unconditional right to withdraw or request a complimentary EU size exchange via Aras Kargo.',
      },
    ],
  },
  'iade-degisim': {
    titleTr: 'İade ve Değişim Şartları',
    titleEn: 'Returns & Size Exchange Policy',
    sections: [
      {
        headingTr: '1. Ücretsiz Numara Değişimi',
        headingEn: '1. Complimentary Size Exchange',
        bodyTr:
          'Satın aldığınız ayakkabının numarası kalıbınıza uymadığında, temiz iç mekanda denenmiş ve dışarıda giyilmemiş olması şartıyla 14 gün içinde Aras Kargo ile ücretsiz değişim sağlayabilirsiniz.',
        bodyEn:
          'If your EU fit needs adjustment, pairs tried indoors on clean surfaces and showing zero outdoor wear qualify for a free exchange within 14 days via Aras Kargo.',
      },
      {
        headingTr: '2. Ücret İadesi Süreci',
        headingEn: '2. Refund Timeline',
        bodyTr:
          'Atölyemize ulaşan iade paketleri aynı iş günü kontrol edilir; onaylanan tutar ödeme yönteminize bağlı olarak kartınıza veya IBAN hesabınıza 3–7 iş günü içinde aktarılır.',
        bodyEn:
          'Returned parcels are inspected on the day of arrival and refunded to your original card or designated bank account within 3–7 business days.',
      },
    ],
  },
};

export function LegalDocContent({
  docSlug,
}: {
  readonly docSlug: LegalPageSlug;
}) {
  const { locale, dict } = useI18n();
  const content = LEGAL_DOC_DATA[docSlug];
  const title = locale === 'en' ? content.titleEn : content.titleTr;

  const navLinks: readonly { slug: LegalPageSlug; label: string }[] = [
    { slug: 'on-bilgilendirme', label: dict.checkout.preInfoTitle },
    { slug: 'mesafeli-satis', label: dict.checkout.distanceSalesTitle },
    { slug: 'kvkk', label: dict.checkout.kvkkTitle },
    { slug: 'iade-degisim', label: dict.footer.returnPolicy },
  ];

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
        <span className="text-ink font-medium">{title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <aside className="lg:col-span-3 space-y-1.5 border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] pb-6 lg:pb-0 lg:pr-6">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted mb-3">
            {dict.footer.colLegal}
          </p>
          {navLinks.map((item) => {
            const active = item.slug === docSlug;
            return (
              <Link
                key={item.slug}
                href={`/yasal/${item.slug}`}
                className={`block px-4 py-2.5 rounded-full text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#181816] text-[#FAF9F6]'
                    : 'text-secondary hover:bg-sand/70 hover:text-ink'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </aside>

        <article className="lg:col-span-9 max-w-3xl space-y-6">
          <header className="pb-5 border-b border-[var(--border-hairline)]">
            <h1 className="font-display text-[32px] md:text-[42px] font-medium text-ink leading-[1.1] tracking-[-0.02em]">
              {title}
            </h1>
            <p className="mt-2 text-xs text-muted">
              {dict.brand.name} · {dict.brand.cityDistrict}
            </p>
          </header>

          <div className="space-y-6">
            {content.sections.map((section) => (
              <section key={section.headingTr} className="space-y-2">
                <h2 className="text-base font-medium text-ink">
                  {locale === 'en' ? section.headingEn : section.headingTr}
                </h2>
                <p className="text-sm text-secondary leading-relaxed tabular-nums text-pretty">
                  {locale === 'en' ? section.bodyEn : section.bodyTr}
                </p>
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
