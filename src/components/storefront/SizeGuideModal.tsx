'use client';

import { X } from 'lucide-react';
import { useOverlayDialog } from '@/lib/hooks/useOverlayDialog';
import type { Locale } from '@/types/catalog';

interface SizeGuideRow {
  eu: number;
  cm: string;
  uk: string;
  usMens: string;
}

const SIZE_GUIDE_ROWS: readonly SizeGuideRow[] = [
  { eu: 36, cm: "23.0", uk: "3.5", usMens: "4.5" },
  { eu: 37, cm: "23.7", uk: "4.0", usMens: "5.0" },
  { eu: 38, cm: "24.3", uk: "5.0", usMens: "6.0" },
  { eu: 39, cm: "25.0", uk: "6.0", usMens: "6.5" },
  { eu: 40, cm: "25.7", uk: "6.5", usMens: "7.5" },
  { eu: 41, cm: "26.3", uk: "7.5", usMens: "8.0" },
  { eu: 42, cm: "27.0", uk: "8.0", usMens: "9.0" },
  { eu: 43, cm: "27.7", uk: "9.0", usMens: "10.0" },
  { eu: 44, cm: "28.3", uk: "9.5", usMens: "10.5" },
  { eu: 45, cm: "29.0", uk: "10.5", usMens: "11.5" },
];

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  locale: Locale;
  title: string;
  note: string;
  closeLabel: string;
}

export function SizeGuideModal({
  isOpen,
  onClose,
  locale,
  title,
  note,
  closeLabel,
}: SizeGuideModalProps) {
  useOverlayDialog(isOpen, onClose);

  const colEu = locale === "tr" ? "EU Numara" : "EU Size";
  const colCm = locale === "tr" ? "Ayak (cm)" : "Foot (cm)";
  const colUk = "UK";
  const colUs = "US";

  return (
    <div
      inert={!isOpen}
      aria-hidden={!isOpen}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-size-guide-title"
      className={`fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 transition-opacity duration-200 ${
        isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <div
        className="absolute inset-0 bg-[#1A1918]/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg rounded-3xl border border-[#E6E2DA] bg-[#FAF9F6] p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E2DA] pb-4">
          <h2
            id="pdp-size-guide-title"
            className="font-display text-2xl font-medium tracking-tight text-[#181816] text-balance"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full border border-[#E6E2DA] bg-[#F2EFE9]/70 text-[#181816]/80 transition-colors hover:border-[#181816] hover:text-[#181816] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 max-h-[55vh] overflow-y-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#1A1918]/15 text-[11px] uppercase tracking-[0.14em] text-[#1A1918]/60">
                <th className="py-2.5 pr-3 font-medium">{colEu}</th>
                <th className="py-2.5 px-3 font-medium">{colCm}</th>
                <th className="py-2.5 px-3 font-medium">{colUk}</th>
                <th className="py-2.5 pl-3 font-medium">{colUs}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1918]/10">
              {SIZE_GUIDE_ROWS.map((row) => (
                <tr key={row.eu} className="hover:bg-[#F2EFE9]/60 transition-colors">
                  <td className="tabular-nums py-2.5 pr-3 font-medium text-[#1A1918]">
                    {row.eu}
                  </td>
                  <td className="tabular-nums py-2.5 px-3 text-[#1A1918]/80">{row.cm}</td>
                  <td className="tabular-nums py-2.5 px-3 text-[#1A1918]/75">{row.uk}</td>
                  <td className="tabular-nums py-2.5 pl-3 text-[#1A1918]/75">{row.usMens}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-5 border-t border-[#1A1918]/12 pt-4 text-xs leading-relaxed text-[#1A1918]/70">
          {note}
        </p>
      </div>
    </div>
  );
}
