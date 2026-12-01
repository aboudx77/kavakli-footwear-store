'use client';

import { X } from 'lucide-react';
import type { CartItem } from '@/lib/cart/context';
import { useOverlayDialog } from '@/lib/hooks/useOverlayDialog';
import { useI18n } from '@/lib/i18n/context';
import { formatPrice } from '@/lib/utils/pricing';
import type { PaymentMethod } from '@/types/order';

export type CheckoutLegalDocType = 'preInfo' | 'distanceSales' | 'kvkk';

interface LegalContractModalProps {
  readonly docType: CheckoutLegalDocType | null;
  readonly onClose: () => void;
  readonly buyer: {
    readonly fullName: string;
    readonly phone: string;
    readonly email: string;
    readonly addressSummary: string;
  };
  readonly items: readonly CartItem[];
  readonly totals: {
    readonly subtotal: number;
    readonly shippingFee: number;
    readonly codFee: number;
    readonly totalAmount: number;
  };
  readonly paymentMethod: PaymentMethod;
}

export function LegalContractModal({
  docType,
  onClose,
  buyer,
  items,
  totals,
  paymentMethod,
}: LegalContractModalProps) {
  const { locale, dict } = useI18n();
  const isOpen = docType !== null;

  useOverlayDialog(isOpen, onClose);

  const buyerName =
    buyer.fullName.trim() ||
    (locale === 'en' ? 'Customer Name (Pending)' : 'Alıcı Adı (Girilecek)');
  const buyerPhone =
    buyer.phone.trim() ||
    (locale === 'en' ? 'Phone (Pending)' : 'Telefon (Girilecek)');
  const buyerAddress =
    buyer.addressSummary.trim() ||
    (locale === 'en' ? 'Address (Pending)' : 'Teslimat Adresi (Girilecek)');

  const modalTitle =
    docType === 'preInfo'
      ? dict.checkout.preInfoTitle
      : docType === 'distanceSales'
        ? dict.checkout.distanceSalesTitle
        : docType === 'kvkk'
          ? dict.checkout.kvkkTitle
          : '';

  const paymentMethodLabel =
    paymentMethod === 'cash_on_delivery'
      ? dict.checkout.paymentCodTitle
      : dict.checkout.paymentCardTitle;

  return (
    <div
      inert={!isOpen}
      aria-hidden={!isOpen}
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-legal-modal-title"
      className={`fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 transition-opacity duration-200 ${
        isOpen
          ? 'opacity-100 pointer-events-auto'
          : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#1A1918]/45 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-2xl bg-canvas border border-[#E6E2DA] rounded-3xl p-6 md:p-8 flex flex-col max-h-[85vh]">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-hairline)] shrink-0">
          <h2
            id="checkout-legal-modal-title"
            className="font-display text-2xl md:text-3xl font-medium text-ink"
          >
            {modalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.cart.close}
            className="-mr-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-ink hover:text-cognac transition-colors cursor-pointer"
          >
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        <div className="mt-5 flex-1 overflow-y-auto pr-1 space-y-5 text-sm text-secondary leading-relaxed">
          {docType === 'kvkk' ? (
            <>
              <section className="space-y-2">
                <h3 className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
                  {locale === 'en' ? '1. Data Controller' : '1. Veri Sorumlusu'}
                </h3>
                <p>
                  {locale === 'en'
                    ? 'ATÖLYE ADIM Footwear (Gedikpaşa, Fatih / Istanbul) processes personal data in full compliance with Turkish Law No. 6698 on the Protection of Personal Data (KVKK).'
                    : '6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) uyarınca veri sorumlusu sıfatıyla ATÖLYE ADIM Ayakkabıcılık (Gedikpaşa, Fatih / İstanbul), kişisel verilerinizi mevzuata uygun şekilde işlemektedir.'}
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
                  {locale === 'en'
                    ? '2. Collected Data & Purpose'
                    : '2. İşlenen Veriler ve Amaç'}
                </h3>
                <p>
                  {locale === 'en'
                    ? `Identity (${buyerName}), phone (${buyerPhone}), optional email (${buyer.email || 'none'}), and delivery address (${buyerAddress}) are processed exclusively to prepare your footwear order, issue statutory invoices, and transmit shipment details to Aras Kargo.`
                    : `Kimlik (${buyerName}), iletişim (${buyerPhone}${buyer.email ? `, ${buyer.email}` : ''}) ve teslimat adresi (${buyerAddress}) verileriniz; mesafeli satış sözleşmesinin ifası, fatura düzenlenmesi ve Aras Kargo aracılığıyla teslimatın gerçekleştirilmesi amaçlarıyla sınırlı olarak işlenir.`}
                </p>
              </section>
              <section className="space-y-2">
                <h3 className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
                  {locale === 'en'
                    ? '3. Data Subject Rights'
                    : '3. İlgili Kişi Hakları'}
                </h3>
                <p>
                  {locale === 'en'
                    ? 'Under Article 11 of Law No. 6698, you retain the right to inquire, rectify, or request deletion of stored records through our customer support desk.'
                    : 'KVKK Madde 11 kapsamında kişisel verilerinizin işlenip işlenmediğini öğrenme, düzeltme ve silinmesini talep etme haklarına sahipsiniz.'}
                </p>
              </section>
            </>
          ) : (
            <>
              {/* Parties */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-sand rounded-2xl border border-[#E6E2DA] text-xs">
                <div className="space-y-1">
                  <p className="font-medium uppercase tracking-[0.08em] text-muted">
                    {locale === 'en' ? 'Seller' : 'Satıcı'}
                  </p>
                  <p className="font-medium text-ink">ATÖLYE ADIM Ayakkabıcılık</p>
                  <p>Gedikpaşa Mah. Fatih / İstanbul</p>
                </div>
                <div className="space-y-1">
                  <p className="font-medium uppercase tracking-[0.08em] text-muted">
                    {locale === 'en' ? 'Buyer' : 'Alıcı'}
                  </p>
                  <p className="font-medium text-ink">{buyerName}</p>
                  <p className="tabular-nums">{buyerPhone}</p>
                  <p>{buyerAddress}</p>
                </div>
              </div>

              {/* Ordered Items Table */}
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted mb-2">
                  {locale === 'en'
                    ? 'Subject Footwear & Totals'
                    : 'Sözleşme Konusu Ürünler ve Tutarlar'}
                </p>
                <div className="border border-[#E6E2DA] rounded-2xl overflow-hidden divide-y divide-[#E6E2DA]">
                  {items.map((item) => (
                    <div
                      key={item.variantId}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-medium text-ink">
                          {locale === 'en' ? item.nameEn : item.nameTr}
                        </p>
                        <p className="text-muted">
                          {locale === 'en' ? item.colorEn : item.colorTr} · EU{' '}
                          {item.size} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-medium text-ink tabular-nums">
                        {formatPrice(item.unitPrice * item.quantity, locale)}
                      </span>
                    </div>
                  ))}
                  <div className="px-3.5 py-2.5 bg-sand/60 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span>{dict.cart.subtotal}</span>
                      <span className="tabular-nums">
                        {formatPrice(totals.subtotal, locale)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>{dict.cart.shipping} (Aras Kargo)</span>
                      <span className="tabular-nums">
                        {totals.shippingFee === 0
                          ? dict.cart.free
                          : formatPrice(totals.shippingFee, locale)}
                      </span>
                    </div>
                    {totals.codFee > 0 && (
                      <div className="flex justify-between">
                        <span>{dict.checkout.codFeeLabel}</span>
                        <span className="tabular-nums">
                          {formatPrice(totals.codFee, locale)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between font-medium text-ink pt-1 border-t border-[var(--border-hairline)]">
                      <span>
                        {dict.checkout.totalLabel} ({paymentMethodLabel})
                      </span>
                      <span className="tabular-nums">
                        {formatPrice(totals.totalAmount, locale)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Clauses */}
              <section className="space-y-2">
                <h3 className="text-xs font-medium uppercase tracking-[0.08em] text-muted">
                  {docType === 'preInfo'
                    ? locale === 'en'
                      ? 'Delivery & Payment Terms'
                      : 'Teslimat ve Ödeme Koşulları'
                    : locale === 'en'
                      ? 'Right of Withdrawal (14 Days)'
                      : 'Cayma Hakkı ve İade Koşulları (14 Gün)'}
                </h3>
                <p>
                  {locale === 'en'
                    ? 'Orders are dispatched via Aras Kargo within 1–2 business days (up to 30 days statutory limit). Consumers have the unconditional right to withdraw from the contract or request a complimentary EU size exchange within 14 days from delivery without giving any reason, provided the footwear has not been worn outdoors.'
                    : 'Siparişler hafta içi 15:00’e kadar aynı gün, diğer durumlarda 1–2 iş günü içinde Aras Kargo aracılığıyla alıcının adresine sevk edilir. 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği uyarınca alıcı, ürünün tesliminden itibaren 14 gün içinde hiçbir gerekçe göstermeksizin cayma hakkını kullanabilir veya Aras Kargo ile ücretsiz numara değişimi yapabilir.'}
                </p>
              </section>
            </>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-7 bg-[#181816] text-[#FAF9F6] text-xs uppercase tracking-[0.12em] font-medium rounded-full hover:bg-[#2c2a28] transition-colors cursor-pointer"
          >
            {locale === 'en' ? 'Acknowledge & Close' : 'Okudum, Kapat'}
          </button>
        </div>
      </div>
    </div>
  );
}
