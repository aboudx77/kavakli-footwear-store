import { describe, expect, it } from 'vitest';
import { enDictionary } from '@/lib/i18n/en';
import { trDictionary } from '@/lib/i18n/tr';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      keys.push(...flattenKeys(value as Record<string, unknown>, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

function getLeafValues(obj: Record<string, unknown>, prefix = ''): Array<[string, unknown]> {
  const entries: Array<[string, unknown]> = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      entries.push(...getLeafValues(value as Record<string, unknown>, fullKey));
    } else {
      entries.push([fullKey, value]);
    }
  }
  return entries;
}

describe('Bilingual i18n dictionary parity', () => {
  it('has identical key sets in tr and en dictionaries', () => {
    const trKeys = flattenKeys(trDictionary as unknown as Record<string, unknown>);
    const enKeys = flattenKeys(enDictionary as unknown as Record<string, unknown>);
    expect(trKeys).toEqual(enKeys);
    expect(trKeys.length).toBeGreaterThan(60);
  });

  it('has no empty strings or placeholder values in tr or en', () => {
    for (const [key, val] of getLeafValues(trDictionary as unknown as Record<string, unknown>)) {
      expect(typeof val, `tr.${key}`).toBe('string');
      expect((val as string).trim().length, `tr.${key}`).toBeGreaterThan(0);
    }
    for (const [key, val] of getLeafValues(enDictionary as unknown as Record<string, unknown>)) {
      expect(typeof val, `en.${key}`).toBe('string');
      expect((val as string).trim().length, `en.${key}`).toBeGreaterThan(0);
    }
  });
});
