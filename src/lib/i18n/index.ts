import type { Locale } from '@/types/catalog';
import { enDictionary } from './en';
import { trDictionary } from './tr';
import type { Dictionary } from './types';

export type { Dictionary } from './types';
export { enDictionary } from './en';
export { trDictionary } from './tr';

export function parseLocale(value?: string | null): Locale {
  return value === 'en' ? 'en' : 'tr';
}

export function getDictionary(locale: Locale = 'tr'): Dictionary {
  return locale === 'en' ? enDictionary : trDictionary;
}
