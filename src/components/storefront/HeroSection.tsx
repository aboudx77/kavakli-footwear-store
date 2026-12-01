'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';

interface HeroSlide {
  readonly src: string;
  readonly altTr: string;
  readonly altEn: string;
}

const HERO_SLIDES: readonly HeroSlide[] = [
  {
    src: '/images/hero/hero-1.webp',
    altTr: 'El yapımı konyak tam sırça deri klasik bağcıklı ayakkabı yakın plan',
    altEn: 'Handcrafted cognac full-grain leather dress shoes editorial close-up',
  },
  {
    src: '/images/hero/hero-2.webp',
    altTr: 'Atölye tezgahında pütürlü kahverengi deri bilekli botlar',
    altEn: 'Hand-welted pebbled brown leather boots on artisan workbench',
  },
  {
    src: '/images/hero/hero-3.webp',
    altTr: 'Doğal ceviz ve siyah zemin üzerinde siyah dana derisi Oxford ayakkabılar',
    altEn: 'Black calfskin Oxford dress shoes on warm walnut wood and dark slate',
  },
  {
    src: '/images/hero/hero-4.webp',
    altTr: 'Klasik brogue işlemeli konyak deri Oxford ayakkabılar',
    altEn: 'Classic cognac brogue leather dress shoes in moody studio lighting',
  },
];

const SLIDE_INTERVAL_MS = 5500;

export function HeroSection() {
  const { locale, dict } = useI18n();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [isPaused]);

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative w-full h-[92vh] min-h-[620px] max-h-[980px] flex items-end overflow-hidden bg-[#181816]"
    >
      {/* Multi-Image Crossfading Editorial Backdrop */}
      {HERO_SLIDES.map((slide, idx) => {
        const isActive = idx === activeIndex;
        return (
          <div
            key={slide.src}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-[900ms] ease-[var(--ease-editorial)] ${
              isActive ? 'opacity-100 z-0' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <Image
              src={slide.src}
              alt={locale === 'en' ? slide.altEn : slide.altTr}
              fill
              priority={idx === 0}
              loading={idx === 0 ? undefined : 'eager'}
              sizes="100vw"
              className={`object-cover object-center transition-transform duration-[5500ms] ease-linear motion-reduce:transform-none ${
                isActive ? 'scale-[1.04]' : 'scale-100'
              }`}
            />
          </div>
        );
      })}

      {/* Warm bottom-up ink scrim guaranteeing WCAG contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(24, 24, 22, 0.86) 0%, rgba(24, 24, 22, 0.34) 48%, rgba(24, 24, 22, 0.48) 100%)',
        }}
      />

      <div className="relative z-[2] w-full max-w-[1440px] mx-auto px-5 md:px-10 lg:px-14 pb-12 md:pb-16 lg:pb-20 flex items-end justify-between gap-8">
        <div className="max-w-2xl">
          <p
            data-enter=""
            className="text-[11px] sm:text-xs uppercase tracking-[0.2em] font-medium text-[#FAF9F6]/85 mb-3"
          >
            {dict.hero.eyebrow}
          </p>
          <h1
            data-enter=""
            data-enter-delay="1"
            className="font-display text-4xl sm:text-6xl lg:text-[68px] leading-[1.03] tracking-[-0.02em] font-normal text-[#FAF9F6] text-balance"
          >
            {dict.hero.headline}
          </h1>
          <p
            data-enter=""
            data-enter-delay="2"
            className="mt-4 text-[15px] md:text-[17px] leading-[1.55] text-[#FAF9F6]/90 max-w-xl text-pretty"
          >
            {dict.hero.subhead}
          </p>
          <div data-enter="" data-enter-delay="2" className="mt-8 flex flex-wrap items-center gap-5">
            <Link
              href="/tum-urunler"
              className="group inline-flex items-center justify-center gap-2.5 h-12 px-8 bg-[#D4451E] hover:bg-[#B83714] text-white text-sm font-medium rounded-full active:scale-[0.97] transition-[background-color,transform] duration-200 ease-[var(--ease-silk)]"
            >
              <span>{dict.hero.cta}</span>
              <ArrowRight
                size={16}
                strokeWidth={1.5}
                aria-hidden="true"
                className="transition-transform duration-200 ease-[var(--ease-silk)] group-hover:translate-x-1"
              />
            </Link>

            {/* Mobile quiet slideshow dots placed neatly beside CTA */}
            <div
              role="tablist"
              aria-label={dict.hero.slideAriaPrefix}
              className="flex md:hidden items-center gap-1"
            >
              {HERO_SLIDES.map((slide, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={slide.src}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`${dict.hero.slideAriaPrefix} ${idx + 1} / ${HERO_SLIDES.length}`}
                    onClick={() => setActiveIndex(idx)}
                    className="min-h-[44px] px-1.5 inline-flex items-center justify-center cursor-pointer"
                  >
                    <span
                      className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ease-[var(--ease-silk)] ${
                        isSelected
                          ? 'w-7 bg-[#FAF9F6]'
                          : 'w-2.5 bg-[#FAF9F6]/40 hover:bg-[#FAF9F6]/70'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Desktop right column: Slide dots + downward scroll cue */}
        <div className="hidden md:flex items-end gap-8 shrink-0">
          <div
            role="tablist"
            aria-label={dict.hero.slideAriaPrefix}
            className="flex items-center gap-1.5 pb-1"
          >
            {HERO_SLIDES.map((slide, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={slide.src}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`${dict.hero.slideAriaPrefix} ${idx + 1} / ${HERO_SLIDES.length}`}
                  onClick={() => setActiveIndex(idx)}
                  className="min-h-[44px] px-1 inline-flex items-center justify-center cursor-pointer"
                >
                  <span
                    className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ease-[var(--ease-silk)] ${
                      isSelected
                        ? 'w-7 bg-[#FAF9F6]'
                        : 'w-2.5 bg-[#FAF9F6]/40 hover:bg-[#FAF9F6]/75'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <a
            href="#collections-section"
            aria-label={locale === 'en' ? 'Scroll to collection' : 'Koleksiyona kaydır'}
            className="flex flex-col items-center gap-2.5 text-[#FAF9F6]/80 hover:text-[#FAF9F6] transition-colors duration-200 shrink-0"
          >
            <span className="text-[11px] uppercase tracking-[0.2em] font-medium">
              {locale === 'en' ? 'Scroll' : 'Keşfet'}
            </span>
            <span className="w-8 h-12 rounded-full border border-white/30 flex items-center justify-center">
              <ArrowDown
                size={15}
                strokeWidth={1.5}
                className="animate-hero-float"
                aria-hidden="true"
              />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
