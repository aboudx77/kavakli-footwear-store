'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, PackageSearch, Search, ShoppingBag } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '@/lib/cart/context';
import { useI18n } from '@/lib/i18n/context';
import {
  getLocalizedCategoryName,
  getLocalizedCategorySlug,
} from '@/lib/utils/catalog-helpers';
import type { Category } from '@/types/catalog';
import { AnnouncementBar } from './AnnouncementBar';
import { LanguageToggle } from './LanguageToggle';
import { MobileNavDrawer } from './MobileNavDrawer';
import { SearchOverlay } from './SearchOverlay';

function getCompactNavLabel(
  category: Category,
  locale: 'tr' | 'en'
): string {
  switch (category.slug_tr) {
    case 'erkek-ayakkabi':
      return locale === 'en' ? 'Men' : 'Erkek';
    case 'kadin-ayakkabi':
      return locale === 'en' ? 'Women' : 'Kadın';
    case 'sneaker-spor':
      return locale === 'en' ? 'Sneakers' : 'Sneaker';
    default:
      return getLocalizedCategoryName(category, locale);
  }
}

interface StoreHeaderProps {
  readonly categories: readonly Category[];
}

export function StoreHeader({ categories }: StoreHeaderProps) {
  const pathname = usePathname();
  const { locale, dict } = useI18n();
  const { totalCount, openBag } = useCart();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCartBumping, setIsCartBumping] = useState(false);
  const prevTotalCountRef = useRef<number | null>(null);
  const bumpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (
      prevTotalCountRef.current !== null &&
      totalCount > prevTotalCountRef.current
    ) {
      setIsCartBumping(true);
      if (bumpTimerRef.current) clearTimeout(bumpTimerRef.current);
      bumpTimerRef.current = setTimeout(() => {
        setIsCartBumping(false);
      }, 380);
    }
    prevTotalCountRef.current = totalCount;
  }, [totalCount]);

  useEffect(() => {
    return () => {
      if (bumpTimerRef.current) clearTimeout(bumpTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isHome = pathname === '/';
  const isTransparent = isHome && !isScrolled;

  const headerClasses = isTransparent
    ? 'bg-gradient-to-b from-[#181816]/55 to-transparent text-[#FAF9F6] border-b border-white/15'
    : 'bg-[#FAF9F6]/92 backdrop-blur-md text-[#181816] border-b border-[#E6E2DA]';

  const positionClasses = isHome
    ? 'fixed top-0 left-0 right-0 z-[var(--z-header)]'
    : 'sticky top-0 z-[var(--z-header)]';

  return (
    <>
      <header
        className={`${positionClasses} ${headerClasses} transition-[background-color,color,border-color] duration-250 ease-[var(--ease-silk)]`}
      >
        <AnnouncementBar lightOnDark={isTransparent} />

        <div className="max-w-[1440px] mx-auto px-4 md:px-10 lg:px-14 h-20 grid grid-cols-[auto_1fr_auto] lg:grid-cols-3 items-center gap-2">
          {/* Left: Mobile menu + Desktop 3 category links */}
          <div className="flex items-center gap-6 justify-self-start">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label={dict.nav.openMenu}
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 rounded-full inline-flex items-center justify-center hover:opacity-75 transition-opacity cursor-pointer"
            >
              <Menu size={20} strokeWidth={1.5} />
            </button>

            <nav
              aria-label={
                locale === 'en' ? 'Primary categories' : 'Ana kategoriler'
              }
              className="hidden lg:flex items-center gap-7"
            >
              {categories.slice(0, 3).map((category) => (
                <Link
                  key={category.id}
                  href={`/${getLocalizedCategorySlug(category, locale)}`}
                  className="text-sm font-medium tracking-[0.02em] whitespace-nowrap hover:opacity-70 transition-opacity duration-150"
                >
                  {getCompactNavLabel(category, locale)}
                </Link>
              ))}
            </nav>
          </div>

          {/* Center: Cormorant Garamond Wordmark */}
          <Link
            href="/"
            className="justify-self-center text-center font-display text-[17px] sm:text-2xl lg:text-3xl font-medium tracking-[0.1em] sm:tracking-[0.16em] whitespace-nowrap"
          >
            {dict.brand.name}
          </Link>

          {/* Right: Search, Pill Language Switcher, Tracking, Bag */}
          <div className="flex items-center justify-end gap-1 sm:gap-3 justify-self-end">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label={dict.nav.searchTitle}
              className="min-h-[44px] min-w-[40px] sm:min-w-[44px] rounded-full inline-flex items-center justify-center hover:opacity-75 transition-opacity duration-150 cursor-pointer"
            >
              <Search size={18} strokeWidth={1.5} />
            </button>

            <div className="hidden sm:block">
              <LanguageToggle compact lightOnDark={isTransparent} />
            </div>

            <Link
              href="/siparis-takip"
              aria-label={dict.nav.orderTracking}
              className="hidden sm:inline-flex min-h-[44px] px-2.5 rounded-full items-center gap-1.5 text-[13px] font-medium whitespace-nowrap hover:opacity-75 transition-opacity duration-150"
            >
              <PackageSearch size={18} strokeWidth={1.5} />
              <span className="hidden xl:inline">{dict.nav.orderTracking}</span>
            </Link>

            <button
              type="button"
              onClick={openBag}
              aria-label={dict.nav.cart}
              className={`min-h-[44px] md:min-h-[38px] px-2.5 sm:px-3 rounded-full border inline-flex items-center gap-1.5 text-[13px] font-medium active:scale-[0.96] transition-[background-color,border-color,transform] duration-150 cursor-pointer shrink-0 ${
                isTransparent
                  ? isCartBumping
                    ? 'border-[#FAF9F6] bg-white/20'
                    : 'border-white/25 hover:bg-white/15'
                  : isCartBumping
                    ? 'border-[#9A5B2C] bg-[#9A5B2C]/12'
                    : 'border-[#E6E2DA] bg-[#F2EFE9]/70 hover:border-[#181816]'
              }`}
            >
              <span
                className={`inline-flex items-center gap-1.5 ${
                  isCartBumping ? 'animate-cart-bump' : ''
                }`}
              >
                <ShoppingBag size={16} strokeWidth={1.5} />
                <span className="tabular-nums text-xs">({totalCount})</span>
              </span>
            </button>
          </div>
        </div>
      </header>

      <SearchOverlay
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />

      <MobileNavDrawer
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        categories={categories}
      />
    </>
  );
}
