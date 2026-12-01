'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Banknote,
  CreditCard,
  Lock,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useCart } from '@/lib/cart/context';
import { getDistrictsByCity, TURKEY_PROVINCES } from '@/lib/data/turkey-locations';
import { useOverlayDialog } from '@/lib/hooks/useOverlayDialog';
import { useI18n } from '@/lib/i18n/context';
import {
  COD_FEE_TRY,
  FREE_SHIPPING_THRESHOLD_TRY,
  SHIPPING_FEE_TRY,
  calculateLineTotal,
  calculateOrderTotals,
  formatPrice,
} from '@/lib/utils/pricing';
import {
  checkoutSchema,
  formatTurkishPhoneDisplay,
} from '@/lib/validations/checkout';
import type { PaymentMethod } from '@/types/order';
import {
  LegalContractModal,
  type CheckoutLegalDocType,
} from './LegalContractModal';

interface Sandbox3dsSession {
  readonly orderId: string;
  readonly orderNumber: string;
  readonly totalAmount: number;
  readonly sandboxToken: string;
}

type FormFieldKey =
  | 'customerName'
  | 'customerPhone'
  | 'customerEmail'
  | 'city'
  | 'district'
  | 'neighborhood'
  | 'postal_code'
  | 'address_line'
  | 'legalContract'
  | 'kvkkConsent';

export function CheckoutForm() {
  const router = useRouter();
  const { locale, dict } = useI18n();
  const { items, subtotal, clearCart, reconcileStock } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('online_card');
  const [acceptedDistanceContract, setAcceptedDistanceContract] =
    useState(false);
  const [acceptedKvkk, setAcceptedKvkk] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<FormFieldKey, string>>
  >({});
  const [formBannerError, setFormBannerError] = useState<string | null>(null);
  const [shakeField, setShakeField] = useState<FormFieldKey | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeLegalModal, setActiveLegalModal] =
    useState<CheckoutLegalDocType | null>(null);

  const [sandboxSession, setSandboxSession] =
    useState<Sandbox3dsSession | null>(null);
  const [sandboxCode, setSandboxCode] = useState('482910');
  const [isAuthorizing3ds, setIsAuthorizing3ds] = useState(false);

  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    void reconcileStock();
  }, [reconcileStock]);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    };
  }, []);

  useOverlayDialog(Boolean(sandboxSession), () => {
    if (!isAuthorizing3ds) {
      setSandboxSession(null);
    }
  });

  const districts = useMemo(
    () => (city ? getDistrictsByCity(city) : []),
    [city]
  );

  const totals = useMemo(() => {
    if (items.length === 0) {
      return {
        subtotal: 0,
        shippingFee: 0,
        codFee: 0,
        totalAmount: 0,
      };
    }
    return calculateOrderTotals(
      items.map((item) => ({
        unitPrice: item.unitPrice,
        quantity: item.quantity,
      })),
      paymentMethod
    );
  }, [items, paymentMethod]);

  const clearFieldError = (key: FormFieldKey) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const triggerShake = (field: FormFieldKey) => {
    setShakeField(null);
    requestAnimationFrame(() => setShakeField(field));
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = setTimeout(() => setShakeField(null), 650);
  };

  const mapZodErrorMessage = (key: FormFieldKey): string => {
    if (locale === 'en') {
      switch (key) {
        case 'customerName':
          return 'Enter your full name (minimum 3 characters).';
        case 'customerPhone':
          return dict.errors.invalidPhone;
        case 'customerEmail':
          return 'Enter a valid email address or leave blank.';
        case 'city':
          return 'Please select your province.';
        case 'district':
          return 'Please select your district.';
        case 'neighborhood':
          return 'Enter your neighborhood name.';
        case 'postal_code':
          return 'Enter a 5-digit Turkish postal code.';
        case 'address_line':
          return 'Enter full street, building, and apartment details.';
        case 'legalContract':
          return 'Please confirm the Pre-Information Form and Distance Sales Agreement.';
        case 'kvkkConsent':
          return 'Please confirm the KVKK Privacy Notice.';
      }
    }

    switch (key) {
      case 'customerName':
        return 'Adınızı ve soyadınızı eksiksiz girin (en az 3 karakter).';
      case 'customerPhone':
        return dict.errors.invalidPhone;
      case 'customerEmail':
        return 'Geçerli bir e-posta adresi girin veya alanı boş bırakın.';
      case 'city':
        return 'Lütfen teslimat ilini seçiniz.';
      case 'district':
        return 'Lütfen teslimat ilçesini seçiniz.';
      case 'neighborhood':
        return 'Lütfen mahalle bilgisini giriniz.';
      case 'postal_code':
        return '5 haneli geçerli bir posta kodu giriniz.';
      case 'address_line':
        return 'Cadde, sokak, bina ve kapı numaranızı detaylı giriniz.';
      case 'legalContract':
        return 'Devam etmek için Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesini onaylayın.';
      case 'kvkkConsent':
        return 'Devam etmek için KVKK Aydınlatma Metnini onaylayın.';
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting || items.length === 0) return;

    setFormBannerError(null);

    const payload = {
      customerName,
      customerPhone,
      customerEmail: customerEmail.trim() || null,
      shippingAddress: {
        city,
        district,
        neighborhood,
        postal_code: postalCode,
        address_line: addressLine,
      },
      notes: notes.trim() || null,
      paymentMethod,
      locale,
      acceptPreInfo: acceptedDistanceContract,
      acceptDistanceSales: acceptedDistanceContract,
      acceptKvkk: acceptedKvkk,
      items: items.map((item) => ({
        variantId: item.variantId,
        quantity: item.quantity,
      })),
    };

    const parsed = checkoutSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Partial<Record<FormFieldKey, string>> = {};
      for (const issue of parsed.error.issues) {
        const p0 = issue.path[0];
        const p1 = issue.path[1];
        let mappedKey: FormFieldKey | null = null;
        if (p0 === 'customerName') mappedKey = 'customerName';
        else if (p0 === 'customerPhone') mappedKey = 'customerPhone';
        else if (p0 === 'customerEmail') mappedKey = 'customerEmail';
        else if (p0 === 'shippingAddress') {
          if (p1 === 'city') mappedKey = 'city';
          else if (p1 === 'district') mappedKey = 'district';
          else if (p1 === 'neighborhood') mappedKey = 'neighborhood';
          else if (p1 === 'postal_code') mappedKey = 'postal_code';
          else if (p1 === 'address_line') mappedKey = 'address_line';
        } else if (p0 === 'acceptPreInfo' || p0 === 'acceptDistanceSales') {
          mappedKey = 'legalContract';
        } else if (p0 === 'acceptKvkk') {
          mappedKey = 'kvkkConsent';
        }

        if (mappedKey && !nextErrors[mappedKey]) {
          nextErrors[mappedKey] = mapZodErrorMessage(mappedKey);
        }
      }

      setFieldErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0] as FormFieldKey | undefined;
      if (firstKey) {
        triggerShake(firstKey);
        const focusTarget = document.getElementById(`checkout-${firstKey}`);
        focusTarget?.focus();
        focusTarget?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        error?: string;
        message?: string;
        order?: {
          id: string;
          order_number: string;
          total_amount: number;
        };
        nextAction?: 'complete' | '3ds_sandbox' | 'provider_redirect';
        sandboxToken?: string;
      };

      if (!res.ok || !data.order) {
        if (res.status === 409 || data.error === 'OUT_OF_STOCK') {
          await reconcileStock();
          setFormBannerError(dict.errors.outOfStock);
        } else if (data.error === 'RATE_LIMITED') {
          setFormBannerError(
            locale === 'en'
              ? 'Too many attempts. Please wait a moment before trying again.'
              : 'Çok fazla deneme yapıldı. Lütfen kısa bir süre bekleyip tekrar deneyin.'
          );
        } else {
          setFormBannerError(dict.errors.generic);
        }
        return;
      }

      if (data.nextAction === '3ds_sandbox' && data.sandboxToken) {
        setSandboxSession({
          orderId: data.order.id,
          orderNumber: data.order.order_number,
          totalAmount: data.order.total_amount,
          sandboxToken: data.sandboxToken,
        });
        return;
      }

      clearCart();
      router.push(
        `/siparis-onay/${encodeURIComponent(data.order.order_number)}`
      );
    } catch {
      setFormBannerError(dict.errors.generic);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSandboxAuthorize = async () => {
    if (!sandboxSession || isAuthorizing3ds) return;
    setIsAuthorizing3ds(true);
    setFormBannerError(null);

    try {
      const res = await fetch('/api/payment/sandbox-authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: sandboxSession.orderId,
          orderNumber: sandboxSession.orderNumber,
          sandboxToken: sandboxSession.sandboxToken,
          action: 'approve',
        }),
      });

      if (!res.ok) {
        await reconcileStock();
        setSandboxSession(null);
        setFormBannerError(dict.errors.outOfStock);
        return;
      }

      const authData = (await res.json().catch(() => ({}))) as {
        confirmed?: boolean;
        alreadyConfirmed?: boolean;
        status?: string;
      };
      if (authData.confirmed === false && !authData.alreadyConfirmed) {
        setSandboxSession(null);
        setFormBannerError(
          locale === 'en'
            ? '3D Secure payment could not be completed. No charge was made—please verify your details or try another payment method.'
            : '3D Secure ödeme doğrulaması tamamlanamadı. Kartınızdan tahsilat yapılmadı; bilgilerinizi kontrol ederek tekrar deneyebilir veya Kapıda Ödeme seçebilirsiniz.'
        );
        return;
      }

      const confirmedOrderNumber = sandboxSession.orderNumber;
      setSandboxSession(null);
      clearCart();
      router.push(
        `/siparis-onay/${encodeURIComponent(confirmedOrderNumber)}`
      );
    } catch {
      setFormBannerError(dict.errors.generic);
    } finally {
      setIsAuthorizing3ds(false);
    }
  };

  if (items.length === 0 && !sandboxSession) {
    return (
      <div className="py-20 px-6 bg-sand border border-[#E6E2DA] rounded-3xl flex flex-col items-center justify-center text-center">
        <ShoppingBag
          size={32}
          strokeWidth={1.5}
          className="text-muted mb-3"
          aria-hidden="true"
        />
        <p className="font-display text-2xl md:text-3xl text-ink">
          {dict.cart.emptyTitle}
        </p>
        <p className="text-sm text-secondary mt-2 max-w-md">
          {dict.cart.emptyDesc}
        </p>
        <Link
          href="/tum-urunler"
          className="mt-6 inline-flex items-center justify-center h-11 px-7 bg-[#181816] text-[#FAF9F6] text-sm font-medium rounded-full hover:bg-[#9A5B2C] transition-colors"
        >
          {dict.hero.cta}
        </Link>
      </div>
    );
  }

  const addressSummary = [
    addressLine,
    neighborhood,
    district && city ? `${district} / ${city}` : city,
    postalCode,
  ]
    .filter(Boolean)
    .join(', ');

  const inputBaseClass =
    'w-full min-h-[46px] px-4 bg-canvas border rounded-xl text-base md:text-sm text-ink placeholder:text-muted/75 focus:outline-none focus:border-ink transition-colors';

  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_TRY - subtotal
  );

  return (
    <>
      <form
        noValidate
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
      >
        {/* Left: Customer & Address & Payment Form */}
        <div className="lg:col-span-7 space-y-8">
          {formBannerError && (
            <div
              role="alert"
              className="p-4 bg-[#B91C1C]/8 border border-[#B91C1C]/35 rounded-2xl text-sm text-[#991B1B]"
            >
              {formBannerError}
            </div>
          )}

          {/* 1. Contact Section */}
          <section className="p-6 md:p-7 bg-sand/55 border border-[#E6E2DA] rounded-2xl space-y-5">
            <h2 className="font-display text-2xl font-medium text-ink">
              {dict.checkout.contactSection}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                className={
                  shakeField === 'customerName' ? 'animate-shake' : undefined
                }
              >
                <label
                  htmlFor="checkout-customerName"
                  className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
                >
                  {dict.checkout.fullName}
                </label>
                <input
                  id="checkout-customerName"
                  type="text"
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    clearFieldError('customerName');
                  }}
                  aria-invalid={Boolean(fieldErrors.customerName)}
                  className={`${inputBaseClass} ${
                    fieldErrors.customerName
                      ? 'border-[#B91C1C]'
                      : 'border-[var(--border-strong)]'
                  }`}
                />
                {fieldErrors.customerName && (
                  <p className="mt-1.5 text-xs text-[#B91C1C]">
                    {fieldErrors.customerName}
                  </p>
                )}
              </div>

              <div
                className={
                  shakeField === 'customerPhone' ? 'animate-shake' : undefined
                }
              >
                <label
                  htmlFor="checkout-customerPhone"
                  className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
                >
                  {dict.checkout.phone}
                </label>
                <input
                  id="checkout-customerPhone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="05XX XXX XX XX"
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value);
                    clearFieldError('customerPhone');
                  }}
                  onBlur={() =>
                    setCustomerPhone((prev) => formatTurkishPhoneDisplay(prev))
                  }
                  aria-invalid={Boolean(fieldErrors.customerPhone)}
                  className={`${inputBaseClass} tabular-nums ${
                    fieldErrors.customerPhone
                      ? 'border-[#B91C1C]'
                      : 'border-[var(--border-strong)]'
                  }`}
                />
                {fieldErrors.customerPhone && (
                  <p className="mt-1.5 text-xs text-[#B91C1C]">
                    {fieldErrors.customerPhone}
                  </p>
                )}
              </div>
            </div>

            <div
              className={
                shakeField === 'customerEmail' ? 'animate-shake' : undefined
              }
            >
              <label
                htmlFor="checkout-customerEmail"
                className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
              >
                {dict.checkout.emailOptional}
              </label>
              <input
                id="checkout-customerEmail"
                type="email"
                autoComplete="email"
                value={customerEmail}
                onChange={(e) => {
                  setCustomerEmail(e.target.value);
                  clearFieldError('customerEmail');
                }}
                aria-invalid={Boolean(fieldErrors.customerEmail)}
                className={`${inputBaseClass} ${
                  fieldErrors.customerEmail
                    ? 'border-[#B91C1C]'
                    : 'border-[var(--border-strong)]'
                }`}
              />
              {fieldErrors.customerEmail && (
                <p className="mt-1.5 text-xs text-[#B91C1C]">
                  {fieldErrors.customerEmail}
                </p>
              )}
            </div>
          </section>

          {/* 2. Delivery Address Section (81 Provinces Cascading) */}
          <section className="p-6 md:p-7 bg-sand/55 border border-[#E6E2DA] rounded-2xl space-y-5">
            <h2 className="font-display text-2xl font-medium text-ink">
              {dict.checkout.addressSection}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                className={shakeField === 'city' ? 'animate-shake' : undefined}
              >
                <label
                  htmlFor="checkout-city"
                  className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
                >
                  {dict.checkout.city}
                </label>
                <select
                  id="checkout-city"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setDistrict('');
                    clearFieldError('city');
                    clearFieldError('district');
                  }}
                  aria-invalid={Boolean(fieldErrors.city)}
                  className={`${inputBaseClass} cursor-pointer ${
                    fieldErrors.city
                      ? 'border-[#B91C1C]'
                      : 'border-[var(--border-strong)]'
                  }`}
                >
                  <option value="">{dict.checkout.selectCity}</option>
                  {TURKEY_PROVINCES.map((prov) => (
                    <option key={prov.plateCode} value={prov.name}>
                      {prov.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.city && (
                  <p className="mt-1.5 text-xs text-[#B91C1C]">
                    {fieldErrors.city}
                  </p>
                )}
              </div>

              <div
                className={
                  shakeField === 'district' ? 'animate-shake' : undefined
                }
              >
                <label
                  htmlFor="checkout-district"
                  className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
                >
                  {dict.checkout.district}
                </label>
                <select
                  id="checkout-district"
                  value={district}
                  disabled={!city}
                  onChange={(e) => {
                    setDistrict(e.target.value);
                    clearFieldError('district');
                  }}
                  aria-invalid={Boolean(fieldErrors.district)}
                  className={`${inputBaseClass} disabled:opacity-50 cursor-pointer ${
                    fieldErrors.district
                      ? 'border-[#B91C1C]'
                      : 'border-[var(--border-strong)]'
                  }`}
                >
                  <option value="">{dict.checkout.selectDistrict}</option>
                  {districts.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>
                {fieldErrors.district && (
                  <p className="mt-1.5 text-xs text-[#B91C1C]">
                    {fieldErrors.district}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div
                className={`sm:col-span-2 ${
                  shakeField === 'neighborhood' ? 'animate-shake' : ''
                }`}
              >
                <label
                  htmlFor="checkout-neighborhood"
                  className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
                >
                  {dict.checkout.neighborhood}
                </label>
                <input
                  id="checkout-neighborhood"
                  type="text"
                  value={neighborhood}
                  onChange={(e) => {
                    setNeighborhood(e.target.value);
                    clearFieldError('neighborhood');
                  }}
                  aria-invalid={Boolean(fieldErrors.neighborhood)}
                  className={`${inputBaseClass} ${
                    fieldErrors.neighborhood
                      ? 'border-[#B91C1C]'
                      : 'border-[var(--border-strong)]'
                  }`}
                />
                {fieldErrors.neighborhood && (
                  <p className="mt-1.5 text-xs text-[#B91C1C]">
                    {fieldErrors.neighborhood}
                  </p>
                )}
              </div>

              <div
                className={
                  shakeField === 'postal_code' ? 'animate-shake' : undefined
                }
              >
                <label
                  htmlFor="checkout-postal_code"
                  className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
                >
                  {dict.checkout.postalCode}
                </label>
                <input
                  id="checkout-postal_code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={5}
                  placeholder="34000"
                  value={postalCode}
                  onChange={(e) => {
                    setPostalCode(e.target.value.replace(/\D/g, '').slice(0, 5));
                    clearFieldError('postal_code');
                  }}
                  aria-invalid={Boolean(fieldErrors.postal_code)}
                  className={`${inputBaseClass} tabular-nums ${
                    fieldErrors.postal_code
                      ? 'border-[#B91C1C]'
                      : 'border-[var(--border-strong)]'
                  }`}
                />
                {fieldErrors.postal_code && (
                  <p className="mt-1.5 text-xs text-[#B91C1C]">
                    {fieldErrors.postal_code}
                  </p>
                )}
              </div>
            </div>

            <div
              className={
                shakeField === 'address_line' ? 'animate-shake' : undefined
              }
            >
              <label
                htmlFor="checkout-address_line"
                className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
              >
                {dict.checkout.addressLine}
              </label>
              <textarea
                id="checkout-address_line"
                rows={2}
                autoComplete="street-address"
                value={addressLine}
                onChange={(e) => {
                  setAddressLine(e.target.value);
                  clearFieldError('address_line');
                }}
                aria-invalid={Boolean(fieldErrors.address_line)}
                className={`w-full px-4 py-2.5 bg-canvas border rounded-xl text-base md:text-sm text-ink focus:outline-none focus:border-ink transition-colors ${
                  fieldErrors.address_line
                    ? 'border-[#B91C1C]'
                    : 'border-[var(--border-strong)]'
                }`}
              />
              {fieldErrors.address_line && (
                <p className="mt-1.5 text-xs text-[#B91C1C]">
                  {fieldErrors.address_line}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="checkout-notes"
                className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
              >
                {dict.checkout.orderNotes}
              </label>
              <input
                id="checkout-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={`${inputBaseClass} border-[var(--border-strong)]`}
              />
            </div>
          </section>

          {/* 3. Payment Method Selection */}
          <section className="p-6 md:p-7 bg-sand/55 border border-[#E6E2DA] rounded-2xl space-y-4">
            <h2 className="font-display text-2xl font-medium text-ink">
              {dict.checkout.paymentSection}
            </h2>

            <div className="space-y-3" role="radiogroup">
              <label
                className={`flex items-start gap-3.5 p-4 border rounded-xl cursor-pointer transition-colors ${
                  paymentMethod === 'online_card'
                    ? 'border-ink bg-canvas'
                    : 'border-[#E6E2DA] bg-canvas/70 hover:border-ink/60'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="online_card"
                  checked={paymentMethod === 'online_card'}
                  onChange={() => setPaymentMethod('online_card')}
                  className="mt-1 h-4 w-4 accent-[#1A1918] cursor-pointer"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm font-medium text-ink">
                    <CreditCard size={16} strokeWidth={1.5} />
                    <span>{dict.checkout.paymentCardTitle}</span>
                  </div>
                  <p className="mt-1 text-xs text-secondary">
                    {dict.checkout.paymentCardDesc}
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3.5 p-4 border rounded-xl cursor-pointer transition-colors ${
                  paymentMethod === 'cash_on_delivery'
                    ? 'border-ink bg-canvas'
                    : 'border-[#E6E2DA] bg-canvas/70 hover:border-ink/60'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cash_on_delivery"
                  checked={paymentMethod === 'cash_on_delivery'}
                  onChange={() => setPaymentMethod('cash_on_delivery')}
                  className="mt-1 h-4 w-4 accent-[#1A1918] cursor-pointer"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-medium text-ink">
                      <Banknote size={16} strokeWidth={1.5} />
                      <span>{dict.checkout.paymentCodTitle}</span>
                    </span>
                    <span className="text-xs font-medium text-cognac tabular-nums">
                      +{formatPrice(COD_FEE_TRY, locale)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-secondary">
                    {dict.checkout.paymentCodDesc}
                  </p>
                </div>
              </label>
            </div>
          </section>

          {/* 4. Mandatory Turkish Legal Consents */}
          <section className="space-y-3">
            <div
              className={`p-4 border rounded-xl bg-canvas ${
                fieldErrors.legalContract
                  ? 'border-[#B91C1C]'
                  : 'border-[#E6E2DA]'
              } ${shakeField === 'legalContract' ? 'animate-shake' : ''}`}
            >
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  id="checkout-legalContract"
                  type="checkbox"
                  checked={acceptedDistanceContract}
                  onChange={(e) => {
                    setAcceptedDistanceContract(e.target.checked);
                    clearFieldError('legalContract');
                  }}
                  className="mt-0.5 h-5 w-5 accent-[#1A1918] shrink-0 cursor-pointer"
                />
                <span className="text-xs sm:text-sm text-ink leading-relaxed">
                  {dict.checkout.legalConsentPrefix}{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveLegalModal('preInfo');
                    }}
                    className="font-medium underline underline-offset-4 hover:text-cognac cursor-pointer"
                  >
                    {dict.checkout.preInfoTitle}
                  </button>{' '}
                  &amp;{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveLegalModal('distanceSales');
                    }}
                    className="font-medium underline underline-offset-4 hover:text-cognac cursor-pointer"
                  >
                    {dict.checkout.distanceSalesTitle}
                  </button>
                </span>
              </label>
              {fieldErrors.legalContract && (
                <p className="mt-2 text-xs text-[#B91C1C]">
                  {fieldErrors.legalContract}
                </p>
              )}
            </div>

            <div
              className={`p-4 border rounded-xl bg-canvas ${
                fieldErrors.kvkkConsent
                  ? 'border-[#B91C1C]'
                  : 'border-[#E6E2DA]'
              } ${shakeField === 'kvkkConsent' ? 'animate-shake' : ''}`}
            >
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  id="checkout-kvkkConsent"
                  type="checkbox"
                  checked={acceptedKvkk}
                  onChange={(e) => {
                    setAcceptedKvkk(e.target.checked);
                    clearFieldError('kvkkConsent');
                  }}
                  className="mt-0.5 h-5 w-5 accent-[#1A1918] shrink-0 cursor-pointer"
                />
                <span className="text-xs sm:text-sm text-ink leading-relaxed">
                  {dict.checkout.legalConsentPrefix}{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveLegalModal('kvkk');
                    }}
                    className="font-medium underline underline-offset-4 hover:text-cognac cursor-pointer"
                  >
                    {dict.checkout.kvkkTitle}
                  </button>
                </span>
              </label>
              {fieldErrors.kvkkConsent && (
                <p className="mt-2 text-xs text-[#B91C1C]">
                  {fieldErrors.kvkkConsent}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Right: Sticky Authoritative Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-32 p-6 md:p-7 bg-sand border border-[#E6E2DA] rounded-2xl space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
            <h2 className="font-display text-2xl font-medium text-ink">
              {dict.cart.title}
            </h2>
            <Link
              href="/sepet"
              className="min-h-[44px] inline-flex items-center text-xs text-muted hover:text-ink underline underline-offset-4"
            >
              {locale === 'en' ? 'Edit Bag' : 'Sepeti Düzenle'}
            </Link>
          </div>

          <ul className="divide-y divide-[var(--border-hairline)] max-h-[340px] overflow-y-auto pr-1">
            {items.map((item) => {
              const name = locale === 'en' ? item.nameEn : item.nameTr;
              const color = locale === 'en' ? item.colorEn : item.colorTr;
              return (
                <li key={item.variantId} className="py-3.5 flex gap-3.5">
                  <div className="relative w-14 aspect-[4/5] bg-canvas rounded-xl border border-[#E6E2DA] overflow-hidden shrink-0">
                    <Image
                      src={item.image}
                      alt={name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink truncate">
                      {name}
                    </p>
                    <p className="text-xs text-secondary mt-0.5 tabular-nums">
                      {color} · EU {item.size} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-medium text-ink tabular-nums shrink-0">
                    {formatPrice(
                      calculateLineTotal(item.unitPrice, item.quantity),
                      locale
                    )}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2.5 text-sm">
            <div className="flex justify-between text-secondary">
              <span>{dict.cart.subtotal}</span>
              <span className="tabular-nums text-ink font-medium">
                {formatPrice(totals.subtotal, locale)}
              </span>
            </div>

            <div className="flex justify-between text-secondary">
              <span>{dict.cart.shipping}</span>
              <span className="tabular-nums text-ink">
                {remainingForFreeShipping === 0
                  ? dict.cart.free
                  : formatPrice(SHIPPING_FEE_TRY, locale)}
              </span>
            </div>

            {remainingForFreeShipping === 0 && (
              <p className="text-[11px] font-medium text-[var(--status-success)] tabular-nums">
                {dict.cart.freeShippingUnlocked}
              </p>
            )}

            {paymentMethod === 'cash_on_delivery' && (
              <div className="flex justify-between text-secondary">
                <span>{dict.checkout.codFeeLabel}</span>
                <span className="tabular-nums text-cognac font-medium">
                  +{formatPrice(totals.codFee, locale)}
                </span>
              </div>
            )}

            <div className="pt-3 border-t border-[var(--border-hairline)] flex justify-between items-baseline">
              <span className="font-medium text-ink">
                {dict.checkout.totalLabel}
              </span>
              <span className="font-display text-2xl font-medium text-ink tabular-nums">
                {formatPrice(totals.totalAmount, locale)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="h-12 w-full inline-flex items-center justify-center gap-2 bg-[#D4451E] hover:bg-[#B83714] text-white text-xs uppercase tracking-[0.14em] font-medium rounded-full active:scale-[0.97] disabled:opacity-55 transition-[background-color,transform] duration-200 ease-[var(--ease-silk)] cursor-pointer"
          >
            <Lock size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>
              {isSubmitting
                ? dict.checkout.processing
                : dict.checkout.completeOrder}
            </span>
          </button>

          <p className="flex items-center justify-center gap-2 text-xs text-muted">
            <ShieldCheck
              size={15}
              strokeWidth={1.5}
              className="text-cognac shrink-0"
              aria-hidden="true"
            />
            <span>{dict.pdp.trustLine}</span>
          </p>
        </aside>
      </form>

      {/* Bilingual Dynamic Legal Contract Modal */}
      <LegalContractModal
        docType={activeLegalModal}
        onClose={() => setActiveLegalModal(null)}
        buyer={{
          fullName: customerName,
          phone: customerPhone,
          email: customerEmail,
          addressSummary,
        }}
        items={items}
        totals={totals}
        paymentMethod={paymentMethod}
      />

      {/* Interactive Local 3D Secure Payment Sandbox */}
      {sandboxSession && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sandbox-3ds-title"
          className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4"
        >
          <div className="absolute inset-0 bg-[#1A1918]/50 backdrop-blur-[2px]" />
          <div className="relative z-10 w-full max-w-md bg-canvas border border-[#E6E2DA] rounded-3xl p-6 md:p-7 space-y-5">
            <div className="pb-3 border-b border-[var(--border-hairline)]">
              <p className="text-[11px] uppercase tracking-[0.14em] text-cognac font-medium">
                {sandboxSession.orderNumber}
              </p>
              <h3
                id="sandbox-3ds-title"
                className="font-display text-2xl font-medium text-ink mt-1"
              >
                {dict.checkout.sandbox3dsTitle}
              </h3>
            </div>

            <div className="p-4 bg-sand rounded-2xl border border-[#E6E2DA] flex items-center justify-between text-sm">
              <span className="text-secondary">{dict.checkout.totalLabel}</span>
              <span className="font-medium text-ink tabular-nums">
                {formatPrice(sandboxSession.totalAmount, locale)}
              </span>
            </div>

            <div>
              <label
                htmlFor="sandbox-sms-code"
                className="block text-xs font-medium uppercase tracking-[0.06em] text-secondary mb-1.5"
              >
                {locale === 'en' ? '3D Secure SMS Code' : '3D Secure SMS Doğrulama Kodu'}
              </label>
              <input
                id="sandbox-sms-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={sandboxCode}
                onChange={(e) => setSandboxCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className={`${inputBaseClass} border-[var(--border-strong)] tabular-nums tracking-[0.25em] text-center`}
              />
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isAuthorizing3ds || sandboxCode.length < 4}
                onClick={handleSandboxAuthorize}
                className="h-12 w-full bg-[#181816] text-[#FAF9F6] text-xs uppercase tracking-[0.14em] font-medium rounded-full hover:bg-[#9A5B2C] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {isAuthorizing3ds
                  ? dict.checkout.processing
                  : dict.checkout.sandbox3dsApprove}
              </button>
              <button
                type="button"
                disabled={isAuthorizing3ds}
                onClick={() => {
                  setSandboxSession(null);
                  setFormBannerError(
                    locale === 'en'
                      ? '3D Secure verification was cancelled. Your details are saved—you may retry or select Cash on Delivery.'
                      : '3D Secure doğrulaması iptal edildi. Bilgileriniz korundu; tekrar deneyebilir veya Kapıda Ödeme seçebilirsiniz.'
                  );
                }}
                className="min-h-[44px] w-full text-xs text-muted hover:text-ink transition-colors cursor-pointer"
              >
                {locale === 'en' ? 'Cancel & Return to Checkout' : 'Vazgeç ve Ödeme Sayfasına Dön'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
