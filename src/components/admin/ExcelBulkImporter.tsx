'use client';

import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';
import {
  buildSampleCsvContent,
  parseSpreadsheetBuffer,
  type ParsedSpreadsheetResult,
} from '@/lib/utils/excel-parser';
import { formatPrice } from '@/lib/utils/pricing';
import { validateImportFileMeta } from '@/lib/validations/product-import';
import type { Category } from '@/types/catalog';

export function ExcelBulkImporter({
  categories,
}: {
  readonly categories: readonly Category[];
}) {
  const router = useRouter();
  const { locale, dict } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ParsedSpreadsheetResult | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const processSelectedFile = async (file: File | undefined) => {
    setImportSuccess(null);
    setFileError(null);
    setPreview(null);
    setSelectedFile(null);

    if (!file) return;

    const metaCheck = validateImportFileMeta({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (!metaCheck.valid) {
      setFileError(dict.admin.selectFileError);
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseSpreadsheetBuffer(buffer, file.name, categories);
      setSelectedFile(file);
      setPreview(parsed);
    } catch {
      setFileError(dict.admin.selectFileError);
    }
  };

  const handleDownloadTemplate = () => {
    const csv = buildSampleCsvContent();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'kavakli-product-template.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = async () => {
    if (
      !selectedFile ||
      !preview ||
      preview.missingHeaders.length > 0 ||
      preview.errors.length > 0 ||
      preview.validRows.length === 0 ||
      isImporting
    ) {
      return;
    }

    setIsImporting(true);
    setFileError(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const res = await fetch('/api/admin/products/import', {
        method: 'POST',
        body: formData,
      });

      const data = (await res.json()) as {
        created?: number;
        updated?: number;
        rowCount?: number;
        error?: string;
      };

      if (!res.ok) {
        setFileError(dict.errors.generic);
        return;
      }

      setImportSuccess(
        `${dict.admin.importSuccessPrefix} +${data.created ?? 0} / ${data.updated ?? 0} (${data.rowCount ?? 0})`
      );
      setSelectedFile(null);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      router.refresh();
    } catch {
      setFileError(dict.errors.generic);
    } finally {
      setIsImporting(false);
    }
  };

  const canCommit =
    Boolean(selectedFile && preview) &&
    preview?.missingHeaders.length === 0 &&
    preview?.errors.length === 0 &&
    (preview?.validRows.length ?? 0) > 0;

  return (
    <section className="p-6 md:p-7 bg-sand border border-[#E6E2DA] rounded-3xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <FileSpreadsheet
            size={20}
            strokeWidth={1.5}
            className="text-cognac"
            aria-hidden="true"
          />
          <h2 className="font-display text-2xl font-medium text-ink">
            {dict.admin.bulkImport}
          </h2>
        </div>

        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="min-h-[44px] px-5 inline-flex items-center gap-2 border border-[#E6E2DA] bg-canvas rounded-full text-xs font-medium text-ink hover:border-ink transition-colors cursor-pointer"
        >
          <Download size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>{dict.admin.downloadTemplate}</span>
        </button>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void processSelectedFile(e.dataTransfer.files[0]);
        }}
        className={`p-6 md:p-8 border border-dashed rounded-2xl text-center transition-colors ${
          isDragging
            ? 'border-cognac bg-canvas'
            : 'border-[var(--border-strong)] bg-canvas/75 hover:border-ink'
        }`}
      >
        <Upload
          size={24}
          strokeWidth={1.5}
          className="mx-auto text-cognac mb-3"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-ink">{dict.admin.excelDropTitle}</p>
        <p className="text-xs text-muted mt-1.5 max-w-2xl mx-auto leading-relaxed">
          {dict.admin.excelDropHint}
        </p>

        <div className="mt-4">
          <label className="min-h-[44px] px-6 inline-flex items-center justify-center bg-[#181816] text-[#FAF9F6] text-xs uppercase tracking-[0.12em] font-medium rounded-full hover:bg-[#9A5B2C] transition-colors cursor-pointer">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.csv"
              onChange={(e) => void processSelectedFile(e.target.files?.[0])}
              className="sr-only"
            />
            <span>{selectedFile ? selectedFile.name : dict.admin.bulkImport}</span>
          </label>
        </div>
      </div>

      {fileError && (
        <div
          role="alert"
          className="p-4 bg-canvas border border-[#B91C1C]/35 rounded-2xl flex items-center gap-2.5 text-sm text-[#991B1B]"
        >
          <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" />
          <span>{fileError}</span>
        </div>
      )}

      {importSuccess && (
        <div
          role="status"
          className="p-4 bg-canvas border border-[var(--status-success)]/40 rounded-2xl flex items-center gap-2.5 text-sm text-[var(--status-success)]"
        >
          <CheckCircle2 size={16} strokeWidth={1.5} aria-hidden="true" />
          <span>{importSuccess}</span>
        </div>
      )}

      {/* Structured Preview Diagnostics */}
      {preview && (
        <div className="bg-canvas border border-[#E6E2DA] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
              <span className="font-medium text-[var(--status-success)]">
                {dict.admin.validRowsLabel}: {preview.validRows.length}
              </span>
              <span
                className={
                  preview.errors.length > 0 || preview.missingHeaders.length > 0
                    ? 'font-medium text-[#B91C1C]'
                    : 'text-muted'
                }
              >
                {dict.admin.errorRowsLabel}:{' '}
                {preview.errors.length + preview.missingHeaders.length}
              </span>
            </div>

            <button
              type="button"
              disabled={!canCommit || isImporting}
              onClick={handleConfirmImport}
              className="min-h-[44px] px-6 bg-[#181816] text-[#FAF9F6] text-xs uppercase tracking-[0.12em] font-medium rounded-full hover:bg-[#9A5B2C] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isImporting ? dict.admin.importing : dict.admin.confirmImport}
            </button>
          </div>

          {preview.missingHeaders.length > 0 && (
            <div className="p-3.5 bg-[#B91C1C]/8 border border-[#B91C1C]/30 rounded-xl text-xs text-[#991B1B]">
              {locale === 'en'
                ? 'Missing required headers'
                : 'Eksik zorunlu sütunlar'}
              : {preview.missingHeaders.join(', ')}
            </div>
          )}

          {(preview.errors.length > 0 || preview.validRows.length > 0) && (
            <div className="overflow-x-auto max-h-72 border border-[#E6E2DA] rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-sand sticky top-0">
                  <tr className="border-b border-[var(--border-hairline)] uppercase tracking-[0.06em] text-muted">
                    <th className="py-2.5 px-3 font-medium">{dict.admin.rowColumn}</th>
                    <th className="py-2.5 px-3 font-medium">{dict.admin.skuLabel}</th>
                    <th className="py-2.5 px-3 font-medium">{dict.admin.statusColumn}</th>
                    <th className="py-2.5 px-3 font-medium">{dict.admin.reasonColumn}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {preview.errors.map((err) => (
                    <tr key={`err-${err.rowNumber}-${err.sku}`} className="bg-[#B91C1C]/5">
                      <td className="py-2 px-3 tabular-nums font-medium">{err.rowNumber}</td>
                      <td className="py-2 px-3 tabular-nums">{err.sku}</td>
                      <td className="py-2 px-3 text-[#B91C1C] font-medium">
                        {locale === 'en' ? 'Error' : 'Hatalı'}
                      </td>
                      <td className="py-2 px-3 text-[#991B1B]">
                        {locale === 'en' ? err.messageEn : err.messageTr}
                      </td>
                    </tr>
                  ))}
                  {preview.validRows.slice(0, 25).map((row) => (
                    <tr key={`ok-${row.rowNumber}-${row.sku}`}>
                      <td className="py-2 px-3 tabular-nums">{row.rowNumber}</td>
                      <td className="py-2 px-3 tabular-nums font-medium">{row.sku}</td>
                      <td className="py-2 px-3 text-[var(--status-success)] font-medium">
                        {locale === 'en' ? 'Valid' : 'Geçerli'}
                      </td>
                      <td className="py-2 px-3 text-secondary tabular-nums">
                        {locale === 'en' ? row.name_en : row.name_tr} · EU {row.size} ·{' '}
                        {formatPrice(row.base_price, locale)} · {row.stock_quantity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
