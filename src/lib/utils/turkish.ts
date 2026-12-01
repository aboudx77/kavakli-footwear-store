const TURKISH_CHAR_MAP: Record<string, string> = {
  İ: 'i',
  I: 'i',
  ı: 'i',
  Ş: 's',
  ş: 's',
  Ğ: 'g',
  ğ: 'g',
  Ü: 'u',
  ü: 'u',
  Ö: 'o',
  ö: 'o',
  Ç: 'c',
  ç: 'c',
};

function mapTurkishChars(input: string): string {
  let out = '';
  for (const ch of input) {
    out += TURKISH_CHAR_MAP[ch] ?? ch;
  }
  return out;
}

/**
 * Generates an ASCII-safe URL slug from Turkish or English text.
 */
export function slugifyTurkish(input: string): string {
  return mapTurkishChars(input)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Normalizes Turkish and English search strings for accent-insensitive matching.
 */
export function normalizeTurkishSearch(input: string): string {
  return mapTurkishChars(input.trim())
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Validates and normalizes Turkish mobile phone numbers to +905XXXXXXXXX format.
 * Returns null if the number is not a valid Turkish mobile number.
 */
export function validateTurkishPhone(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  let national = digits;

  if (digits.startsWith('90') && digits.length === 12) {
    national = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 11) {
    national = digits.slice(1);
  }

  if (!/^5\d{9}$/.test(national)) {
    return null;
  }

  return `+90${national}`;
}
