'use client';

import {
  Check,
  ChevronRight,
  Ruler,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '@/lib/cart/context';
import { useI18n } from '@/lib/i18n/context';
import {
  getEffectivePrice,
  getLocalizedCategoryName,
  getLocalizedCategorySlug,
  getLocalizedProductDescription,
  getLocalizedProductMaterial,
  getLocalizedProductName,
  groupVariantsByColor,
} from '@/lib/utils/catalog-helpers';
import { formatPrice } from '@/lib/utils/pricing';
import type { Category, ProductWithVariants } from '@/types/catalog';
import { MobileStickyBar } from './MobileStickyBar';
import {
  ProductAccordion,
  type ProductAccordionItem,
} from './ProductAccordion';
import { ProductCard } from './ProductCard';
import { ProductGallery } from './ProductGallery';
import { SizeGuideModal } from './SizeGuideModal';
import { SizeMatrix } from './SizeMatrix';

interface ProductDetailViewProps {
  readonly product: ProductWithVariants;
  readonly category: Category | null;
  readonly relatedProducts: readonly ProductWithVariants[];
}

export function ProductDetailView({
  product,
  category,
  relatedProducts,
}: ProductDetailViewProps) {
  const { locale, dict } = useI18n();
  const { addItem } = useCart();

  const colorways = groupVariantsByColor(product.variants, product.images);
  const [activeColorIdx, setActiveColorIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    null
  );
  const [sizeError, setSizeError] = useState(false);
  const [isAddedFeedback, setIsAddedFeedback] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isCtaOutOfView, setIsCtaOutOfView] = useState(false);
  const [isFooterVisible, setIsFooterVisible] = useState(false);

  const primaryCtaRef = useRef<HTMLButtonElement | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const ctaEl = primaryCtaRef.current;
    if (!ctaEl || typeof IntersectionObserver === 'undefined') return;

    const ctaObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsCtaOutOfView(!entry.isIntersecting);
      },
      { threshold: 0.1, rootMargin: '-72px 0px 0px 0px' }
    );
    ctaObserver.observe(ctaEl);

    const footerEl = document.querySelector('footer');
    let footerObserver: IntersectionObserver | null = null;
    if (footerEl) {
      footerObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          setIsFooterVisible(entry.isIntersecting);
        },
        { threshold: 0.05 }
      );
      footerObserver.observe(footerEl);
    }

    return () => {
      ctaObserver.disconnect();
      footerObserver?.disconnect();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const activeColorway = colorways[activeColorIdx] ?? colorways[0];
  if (!activeColorway) return null;

  const productName = getLocalizedProductName(product, locale);
  const productDescription = getLocalizedProductDescription(product, locale);
  const productMaterial = getLocalizedProductMaterial(product, locale);
  const activeColorName =
    locale === 'en' ? activeColorway.colorEn : activeColorway.colorTr;

  const selectedVariant =
    activeColorway.variants.find(
      (v) => v.id === selectedVariantId && v.stock_quantity > 0
    ) ?? null;

  const referenceVariant =
    selectedVariant ??
    activeColorway.variants.find((v) => v.stock_quantity > 0) ??
    activeColorway.variants[0];

  const effectivePrice = getEffectivePrice(product, referenceVariant);
  const effectivePriceFormatted = formatPrice(effectivePrice, locale);
  const hasDiscount =
    product.discount_price !== null &&
    product.discount_price < product.base_price;
  const discountPercent =
    hasDiscount && product.discount_price !== null
      ? Math.round(
        ((product.base_price - product.discount_price) / product.base_price) *
        100
      )
      : 0;

  const isColorwaySoldOut = activeColorway.variants.every(
    (v) => v.stock_quantity <= 0
  );

  const categoryName = category
    ? getLocalizedCategoryName(category, locale)
    : null;
  const categorySlug = category
    ? getLocalizedCategorySlug(category, locale)
    : null;

  const handleColorSwitch = (nextIdx: number) => {
    if (nextIdx === activeColorIdx) return;
    const nextColorway = colorways[nextIdx];
    const currentSize = selectedVariant?.size ?? null;

    setActiveColorIdx(nextIdx);
    setSizeError(false);

    if (currentSize !== null && nextColorway) {
      const matchingSizeVariant = nextColorway.variants.find(
        (v) => v.size === currentSize && v.stock_quantity > 0
      );
      setSelectedVariantId(matchingSizeVariant?.id ?? null);
    } else {
      setSelectedVariantId(null);
    }
  };

  const handleSizeSelect = (variantId: string) => {
    setSelectedVariantId(variantId);
    setSizeError(false);
  };

  const triggerSizeError = (scrollToSizes: boolean) => {
    setSizeError(false);
    requestAnimationFrame(() => {
      setSizeError(true);
    });
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = setTimeout(() => {
      setSizeError(false);
    }, 900);

    if (scrollToSizes) {
      document
        .getElementById('pdp-size-selector')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleAddToCart = (fromStickyBar: boolean) => {
    if (isColorwaySoldOut) return;

    if (!selectedVariant) {
      triggerSizeError(fromStickyBar);
      return;
    }

    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      slugTr: product.slug_tr,
      slugEn: product.slug_en,
      nameTr: product.name_tr,
      nameEn: product.name_en,
      colorTr: activeColorway.colorTr,
      colorEn: activeColorway.colorEn,
      size: selectedVariant.size,
      unitPrice: getEffectivePrice(product, selectedVariant),
      image: activeColorway.images[0] ?? product.featured_image,
      maxStock: selectedVariant.stock_quantity,
    });

    setIsAddedFeedback(true);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => {
      setIsAddedFeedback(false);
    }, 1200);
  };

  const ctaLabel = isColorwaySoldOut
    ? dict.bestsellers.outOfStock
    : isAddedFeedback
      ? dict.pdp.addedFeedback
      : dict.pdp.addToCart;

  const accordionItems: readonly ProductAccordionItem[] = [
    {
      id: 'material',
      title: dict.pdp.accordionMaterial,
      content: productMaterial,
    },
    {
      id: 'care',
      title: dict.pdp.accordionCare,
      content: dict.pdp.careCopy,
    },
    {
      id: 'shipping',
      title: dict.pdp.accordionShipping,
      content: dict.pdp.shippingCopy,
    },
  ];

  const badgeLabel =
    hasDiscount && discountPercent > 0
      ? `-${discountPercent}% ${dict.pdp.discountLabel}`
      : null;

  return (
    <div className="bg-[#FAF9F6] pb-20 md:pb-24">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 pt-6 md:pt-10">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label={locale === 'en' ? 'Breadcrumb' : 'Gezinti yolu'}
          className="mb-6 md:mb-8 flex flex-wrap items-center gap-1.5 text-xs text-muted"
        >
          <Link
            href="/"
            className="transition-colors hover:text-ink"
          >
            {dict.pdp.breadcrumbHome}
          </Link>
          {categoryName && categorySlug ? (
            <>
              <ChevronRight
                className="h-3.5 w-3.5 shrink-0 opacity-60"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <Link
                href={`/${categorySlug}`}
                className="transition-colors hover:text-ink"
              >
                {categoryName}
              </Link>
            </>
          ) : null}
          <ChevronRight
            className="h-3.5 w-3.5 shrink-0 opacity-60"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span className="text-ink font-medium truncate max-w-[220px] sm:max-w-none">
            {productName}
          </span>
        </nav>

        {/* Two-Column Editorial Product Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
          {/* Left Column: Colorway-keyed Product Gallery */}
          <div className="lg:col-span-7">
            <ProductGallery
              key={activeColorway.colorTr}
              images={activeColorway.images}
              productName={productName}
              colorName={activeColorName}
              badgeLabel={badgeLabel}
              previousLabel={
                locale === 'tr' ? 'Önceki görsel' : 'Previous image'
              }
              nextLabel={locale === 'tr' ? 'Sonraki görsel' : 'Next image'}
            />
          </div>

          {/* Right Column: Sticky Product Purchase Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-32">
            {categoryName ? (
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#9A5B2C]">
                {categoryName}
              </p>
            ) : null}

            <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-[42px] font-medium leading-[1.08] tracking-[-0.02em] text-ink text-balance">
              {productName}
            </h1>

            {/* Pricing Row */}
            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="tabular-nums text-xl font-medium text-ink">
                {effectivePriceFormatted}
              </span>
              {hasDiscount ? (
                <>
                  <span className="tabular-nums text-sm text-muted line-through">
                    {formatPrice(product.base_price, locale)}
                  </span>
                  {discountPercent > 0 ? (
                    <span className="rounded-full bg-sand border border-[#E6E2DA] px-3 py-0.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#854D22] tabular-nums">
                      -{discountPercent}%
                    </span>
                  ) : null}
                </>
              ) : null}
            </div>

            {/* Editorial Copy */}
            <p className="mt-4 text-sm leading-relaxed text-ink/75 text-pretty">
              {productDescription}
            </p>

            {/* Colorway Swatches */}
            <div className="mt-7 pt-6 border-t border-[var(--border-hairline)]">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-[0.14em] text-muted font-medium">
                  {dict.pdp.colorLabel}
                </span>
                <span className="font-medium text-ink">{activeColorName}</span>
              </div>

              <div
                className="mt-3 flex flex-wrap items-center gap-2.5"
                role="radiogroup"
                aria-label={dict.pdp.colorLabel}
              >
                {colorways.map((cw, idx) => {
                  const isSelected = idx === activeColorIdx;
                  const label = locale === 'en' ? cw.colorEn : cw.colorTr;
                  return (
                    <button
                      key={cw.colorTr}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={label}
                      onClick={() => handleColorSwitch(idx)}
                      className={`inline-flex h-11 w-11 lg:h-8 lg:w-8 items-center justify-center rounded-full border active:scale-[0.95] transition-[border-color,transform] duration-150 cursor-pointer ${isSelected
                        ? 'border-ink'
                        : 'border-transparent hover:border-[var(--border-strong)]'
                        }`}
                    >
                      <span
                        className="h-6 w-6 rounded-full border border-black/15"
                        style={{ backgroundColor: cw.colorCode }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* EU Size Matrix */}
            <div id="pdp-size-selector" className="mt-7">
              <div className="mb-3 flex items-center justify-between gap-4">
                <span className="text-xs uppercase tracking-[0.14em] text-muted font-medium">
                  {dict.pdp.sizeLabel}
                  {selectedVariant ? (
                    <span className="ml-2 font-semibold text-ink tabular-nums">
                      EU {selectedVariant.size}
                    </span>
                  ) : null}
                </span>

                <button
                  type="button"
                  onClick={() => setIsSizeGuideOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 px-1 text-xs text-ink/75 underline underline-offset-4 transition-colors hover:text-[#9A5B2C] cursor-pointer"
                >
                  <Ruler className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  <span>{dict.pdp.sizeGuide}</span>
                </button>
              </div>

              <SizeMatrix
                variants={activeColorway.variants}
                selectedVariantId={selectedVariant?.id ?? null}
                onSelect={handleSizeSelect}
                lowStockPrefix={dict.bestsellers.lowStockPrefix}
                lowStockSuffix={dict.bestsellers.lowStockSuffix}
                outOfStockLabel={dict.bestsellers.outOfStock}
                groupLabel={dict.bestsellers.selectSize}
                hasError={sizeError}
              />

              {sizeError ? (
                <p
                  role="status"
                  className="mt-2.5 text-xs font-medium text-[#9A5B2C]"
                >
                  {dict.pdp.selectSizePrompt}
                </p>
              ) : null}
            </div>

            {/* Primary Add to Bag CTA */}
            <div className="mt-6">
              <button
                ref={primaryCtaRef}
                type="button"
                disabled={isColorwaySoldOut}
                onClick={() => handleAddToCart(false)}
                className={`flex h-12 w-full items-center justify-center gap-2 rounded-full text-xs uppercase tracking-[0.16em] font-medium transition-[background-color,transform] duration-[180ms] ease-[var(--ease-silk)] ${isColorwaySoldOut
                  ? 'bg-ink/20 text-ink/45 cursor-not-allowed'
                  : isAddedFeedback
                    ? 'bg-[#15803D] text-white active:scale-[0.97] cursor-pointer'
                    : 'bg-[#D4451E] text-white hover:bg-[#B83714] active:scale-[0.97] cursor-pointer'
                  }`}
              >
                {isAddedFeedback ? (
                  <Check
                    className="h-4 w-4 animate-check-draw"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                ) : null}
                <span>{ctaLabel}</span>
              </button>

              <div className="mt-3.5 space-y-1.5 text-xs text-muted tabular-nums">
                <p className="flex items-center gap-2">
                  <ShieldCheck
                    className="h-4 w-4 shrink-0 text-[#9A5B2C]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span>{dict.pdp.trustLine}</span>
                </p>
                <p className="pl-6 text-[11px] text-secondary">
                  {dict.craftStrip.item4Title} · {dict.brand.tagline}
                </p>
              </div>
            </div>

            {/* Craftsmanship / Care / Shipping Accordion */}
            <div className="mt-8">
              <ProductAccordion
                items={accordionItems}
                defaultOpenId="material"
              />
            </div>
          </div>
        </div>

        {/* Related Products Grid */}
        {relatedProducts.length > 0 ? (
          <section className="mt-16 md:mt-24 border-t border-[var(--border-hairline)] pt-12 md:pt-16">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-display text-2xl md:text-3xl font-medium tracking-tight text-ink">
                {dict.pdp.relatedTitle}
              </h2>
              {categoryName && categorySlug ? (
                <Link
                  href={`/${categorySlug}`}
                  className="shrink-0 whitespace-nowrap text-xs uppercase tracking-[0.14em] text-muted underline underline-offset-4 transition-colors hover:text-ink"
                >
                  {categoryName}
                </Link>
              ) : null}
            </div>

            <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-5 md:gap-7">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      {/* Size Guide Modal */}
      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
        locale={locale}
        title={dict.pdp.sizeGuideTitle}
        note={dict.pdp.sizeGuideNote}
        closeLabel={dict.cart.close}
      />

      {/* Mobile Bottom Sticky Purchase Bar */}
      <MobileStickyBar
        visible={isCtaOutOfView && !isFooterVisible}
        productName={productName}
        colorName={activeColorName}
        selectedSize={selectedVariant?.size ?? null}
        priceLabel={effectivePriceFormatted}
        ctaLabel={ctaLabel}
        isAddedFeedback={isAddedFeedback}
        isSoldOut={isColorwaySoldOut}
        onAction={() => handleAddToCart(true)}
      />
    </div>
  );
}
