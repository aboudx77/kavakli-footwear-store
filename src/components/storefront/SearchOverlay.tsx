'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useOverlayDialog } from '@/lib/hooks/useOverlayDialog';
import { useI18n } from '@/lib/i18n/context';
import { formatPrice } from '@/lib/utils/pricing';

interface SearchResultItem {
  readonly id: string;
  readonly name_tr: string;
  readonly name_en: string;
  readonly slug_tr: string;
  readonly slug_en: string;
  readonly base_price: number;
  readonly discount_price: number | null;
  readonly featured_image: string;
  readonly category_name_tr: string;
  readonly category_name_en: string;
}

interface SearchOverlayProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export function SearchOverlay({ isOpen, onClose }: SearchOverlayProps) {
  const { locale, dict } = useI18n();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<readonly SearchResultItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useOverlayDialog(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      window.clearTimeout(focusTimer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }

    const controller = new AbortController();
    const debounce = window.setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await fetch(
          `/api/products/search?q=${encodeURIComponent(trimmed)}&locale=${locale}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as { results: SearchResultItem[] };
          setResults(data.results);
        }
      } catch {
        // Ignore aborted fetches
      } finally {
        setIsLoading(false);
      }
    }, 220);

    return () => {
      controller.abort();
      window.clearTimeout(debounce);
    };
  }, [query, locale, isOpen]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    if (!val.trim()) {
      setResults([]);
    }
  };

  return (
    <div
      inert={!isOpen}
      aria-hidden={!isOpen}
      role="dialog"
      aria-modal="true"
      aria-label={dict.nav.searchTitle}
      className={`fixed inset-0 z-[var(--z-modal)] transition-opacity duration-200 ${
        isOpen
          ? 'opacity-100 pointer-events-auto'
          : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#1A1918]/35 backdrop-blur-[2px]"
      />
      <div
        className={`relative bg-canvas border-b border-[var(--border-hairline)] px-5 md:px-10 lg:px-14 py-6 transition-transform duration-300 ease-[var(--ease-enter)] ${
          isOpen ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        <div className="max-w-[1440px] mx-auto">
          <div className="flex items-center gap-3 border-b border-[var(--border-strong)] pb-3">
            <Search size={18} strokeWidth={1.5} className="text-muted shrink-0" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder={dict.nav.searchPlaceholder}
              className="w-full bg-transparent text-base text-ink placeholder:text-muted focus:outline-none"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label={dict.nav.closeMenu}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-ink hover:text-cognac transition-colors duration-150 cursor-pointer"
            >
              <X size={20} strokeWidth={1.5} />
            </button>
          </div>

          <div className="mt-5 max-h-[60vh] overflow-y-auto">
            {!query.trim() ? (
              <p className="text-sm text-secondary py-4">{dict.nav.searchPrompt}</p>
            ) : isLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-2">
                {[1, 2, 3, 4].map((idx) => (
                  <div key={idx} className="space-y-2">
                    <div className="aspect-[4/5] bg-sand rounded-2xl" />
                    <div className="h-4 w-3/4 bg-sand rounded-full" />
                  </div>
                ))}
              </div>
            ) : results.length === 0 ? (
              <p className="text-sm text-secondary py-6">{dict.nav.searchEmpty}</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5 py-2">
                {results.map((item) => {
                  const name = locale === 'en' ? item.name_en : item.name_tr;
                  const slug = locale === 'en' ? item.slug_en : item.slug_tr;
                  const catName =
                    locale === 'en'
                      ? item.category_name_en
                      : item.category_name_tr;
                  const price = item.discount_price ?? item.base_price;

                  return (
                    <Link
                      key={item.id}
                      href={`/urun/${slug}`}
                      onClick={onClose}
                      className="group block"
                    >
                      <div className="relative aspect-[4/5] bg-sand rounded-2xl border border-[#E6E2DA]/70 overflow-hidden mb-2">
                        <Image
                          src={item.featured_image}
                          alt={name}
                          fill
                          sizes="(max-width: 768px) 50vw, 25vw"
                          className="object-cover editorial-image-zoom"
                        />
                      </div>
                      <p className="text-[12px] text-muted">{catName}</p>
                      <p className="text-[14px] font-medium text-ink group-hover:text-cognac transition-colors duration-150">
                        {name}
                      </p>
                      <p className="text-[13px] text-secondary tabular-nums mt-0.5">
                        {formatPrice(price, locale)}
                      </p>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
