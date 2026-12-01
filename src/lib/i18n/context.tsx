'use client';

import { useRouter } from 'next/navigation';
import React, { createContext, useCallback, useContext, useState } from 'react';
import type { Locale } from '@/types/catalog';
import { getDictionary } from './index';
import type { Dictionary } from './types';

interface I18nContextValue {
  readonly locale: Locale;
  readonly dict: Dictionary;
  readonly setLocale: (next: Locale) => void;
  readonly toggleLocale: () => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  initialLocale = 'tr',
  children,
}: {
  readonly initialLocale?: Locale;
  readonly children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback(
    (next: Locale) => {
      if (typeof document !== 'undefined') {
        document.cookie = `locale=${next}; path=/; max-age=31536000; SameSite=Lax`;
        document.documentElement.lang = next;
      }
      setLocaleState(next);
      if (next !== locale) {
        router.refresh();
      }
    },
    [locale, router]
  );

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'tr' ? 'en' : 'tr');
  }, [locale, setLocale]);

  const dict = getDictionary(locale);

  return (
    <I18nContext.Provider value={{ locale, dict, setLocale, toggleLocale }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside an I18nProvider');
  }
  return ctx;
}
