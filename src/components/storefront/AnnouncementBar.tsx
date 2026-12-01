'use client';

import { useI18n } from '@/lib/i18n/context';

interface AnnouncementBarProps {
  readonly lightOnDark?: boolean;
}

export function AnnouncementBar({ lightOnDark = false }: AnnouncementBarProps) {
  const { dict } = useI18n();

  return (
    <div
      className={`min-h-8 flex items-center justify-center px-4 py-1.5 text-[11px] sm:text-xs font-medium tracking-[0.04em] text-center tabular-nums border-b transition-colors duration-250 ease-[var(--ease-silk)] ${
        lightOnDark
          ? 'bg-[#181816]/35 text-[#FAF9F6]/90 border-white/15'
          : 'bg-[#F2EFE9]/80 text-[#57534E] border-[#E6E2DA]'
      }`}
    >
      <p className="max-w-[1440px] mx-auto truncate">{dict.announcement.message}</p>
    </div>
  );
}
