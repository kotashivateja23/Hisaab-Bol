import { useMemo, useState } from "react";
import { FileDown, X } from "lucide-react";
import type { ContractorRecord, LedgerEntry } from "../types/ledger";
import { UI_STRINGS, type RegionLanguage } from "../utils/i18n";
import { buildContractorMonthlyReportData } from "../utils/pdfReport";
import { formatRegionalMonthYear, formatRupees } from "../utils/teluguNumbers";

interface ContractorPdfModalProps {
  contractors: ContractorRecord[];
  entries: LedgerEntry[];
  language: RegionLanguage;
  defaultContractorId: string;
  defaultMonth: string;
  busy: boolean;
  onExport: (contractorId: string, yearMonth: string) => Promise<void>;
  onClose: () => void;
}

export function ContractorPdfModal({
  contractors,
  entries,
  language,
  defaultContractorId,
  defaultMonth,
  busy,
  onExport,
  onClose,
}: ContractorPdfModalProps) {
  const t = UI_STRINGS[language];
  const [contractorId, setContractorId] = useState<string>(() => {
    if (
      defaultContractorId !== "all" &&
      contractors.some((c) => c.id === defaultContractorId)
    ) {
      return defaultContractorId;
    }
    return contractors[0]?.id ?? "";
  });
  const [yearMonth, setYearMonth] = useState<string>(defaultMonth);

  const selectedContractor = useMemo(
    () => contractors.find((c) => c.id === contractorId) ?? contractors[0],
    [contractors, contractorId]
  );

  const preview = useMemo(() => {
    if (!selectedContractor) return null;
    return buildContractorMonthlyReportData({
      contractor: selectedContractor,
      entries,
      yearMonth,
    });
  }, [selectedContractor, entries, yearMonth]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-export-title"
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-[#D9D5CC] shadow-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#ECE8DF]">
          <div className="flex items-center gap-2 min-w-0">
            <FileDown className="w-5 h-5 text-[#C2410C] shrink-0" />
            <h2
              id="pdf-export-title"
              className="text-lg font-bold text-[#141413] truncate"
            >
              {t.pdfModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#F3F0E8] text-[#57534E] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="pdf-contractor-select"
              className="block text-xs font-bold text-[#44403C] mb-1.5"
            >
              {t.pdfContractorLabel}
            </label>
            <select
              id="pdf-contractor-select"
              value={selectedContractor?.id ?? ""}
              onChange={(e) => setContractorId(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-sm font-semibold text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
            >
              {contractors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="pdf-month-input"
              className="block text-xs font-bold text-[#44403C] mb-1.5"
            >
              {t.pdfMonthLabel} · {formatRegionalMonthYear(yearMonth, language)}
            </label>
            <input
              id="pdf-month-input"
              type="month"
              value={yearMonth}
              onChange={(e) => {
                if (e.target.value) setYearMonth(e.target.value);
              }}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-sm font-semibold text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
            />
          </div>

          {preview && (
            <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-[#ECE8DF] space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#57534E]">
                <span className="font-bold text-[#141413] truncate">
                  {preview.contractorName}
                </span>
                <span>
                  {preview.shiftsCount} {t.workDaysSuffix} ·{" "}
                  {preview.paymentsCount} {t.paymentsSuffix}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#ECE8DF]">
                <div>
                  <span className="text-[11px] text-[#57534E] block">
                    {t.monthEarnedLabel}
                  </span>
                  <span className="text-sm font-bold font-mono-num text-[#141413]">
                    {formatRupees(preview.monthEarned)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[#166534] block">
                    {t.monthReceivedLabel}
                  </span>
                  <span className="text-sm font-bold font-mono-num text-[#15803D]">
                    {formatRupees(preview.monthReceived)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[#57534E] block">
                    {preview.monthBalance >= 0
                      ? t.monthBalanceLabel
                      : t.overpaidLabel}
                  </span>
                  <span
                    className={`text-sm font-bold font-mono-num ${
                      preview.monthBalance > 0
                        ? "text-[#B45309]"
                        : "text-[#15803D]"
                    }`}
                  >
                    {formatRupees(Math.abs(preview.monthBalance))}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-4 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-sm font-bold text-[#44403C]"
          >
            {t.closeBtn}
          </button>
          <button
            type="button"
            disabled={!selectedContractor || busy}
            onClick={() => {
              if (!selectedContractor) return;
              void onExport(selectedContractor.id, yearMonth);
            }}
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <FileDown className="w-4 h-4" />
            <span>{busy ? t.pdfGeneratingLabel : t.pdfDownloadNowBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
