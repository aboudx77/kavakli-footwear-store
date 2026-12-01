'use client';

import { useI18n } from '@/lib/i18n/context';

interface LanguageToggleProps {
  readonly lightOnDark?: boolean;
  readonly compact?: boolean;
}

export function LanguageToggle({
  lightOnDark = false,
  compact = false,
}: LanguageToggleProps) {
  const { locale, setLocale, dict } = useI18n();

  const containerStyle = lightOnDark
    ? 'border-white/25 bg-white/10 text-[#FAF9F6]/75'
    : 'border-[#E6E2DA] bg-[#F2EFE9]/80 text-[#57534E]';

  const activeStyle = lightOnDark
    ? 'bg-[#FAF9F6] text-[#181816]'
    : 'bg-[#181816] text-[#FAF9F6]';

  const inactiveStyle = lightOnDark
    ? 'hover:text-[#FAF9F6]'
    : 'hover:text-[#181816]';

  const btnSizeClass = compact
    ? 'min-h-[30px] px-2.5 text-[11px]'
    : 'min-h-[44px] sm:min-h-[34px] min-w-[44px] sm:min-w-[36px] px-3 text-xs';

  return (
    <div
      role="group"
      aria-label={dict.nav.languageLabel}
      className={`inline-flex items-center rounded-full border p-0.5 font-medium tracking-[0.06em] transition-colors duration-200 ${containerStyle}`}
    >
      <button
        type="button"
        onClick={() => setLocale('tr')}
        aria-pressed={locale === 'tr'}
        className={`${btnSizeClass} rounded-full inline-flex items-center justify-center transition-[background-color,color] duration-150 cursor-pointer ${
          locale === 'tr' ? activeStyle : inactiveStyle
        }`}
      >
        TR
      </button>
      <button
        type="button"
        onClick={() => setLocale('en')}
        aria-pressed={locale === 'en'}
        className={`${btnSizeClass} rounded-full inline-flex items-center justify-center transition-[background-color,color] duration-150 cursor-pointer ${
          locale === 'en' ? activeStyle : inactiveStyle
        }`}
      >
        EN
      </button>
    </div>
  );
}
