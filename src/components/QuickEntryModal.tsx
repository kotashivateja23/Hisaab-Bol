import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Briefcase, Calendar, Check, IndianRupee, PlusCircle, X } from "lucide-react";
import type {
  ContractorRecord,
  ContractorSummary,
  EntryType,
  PendingDraft,
} from "../types/ledger";
import { UI_STRINGS, type RegionLanguage } from "../utils/i18n";
import { generateId, normalizeContractorDisplayName } from "../utils/ledgerStorage";
import { formatRupees, getLocalDateISO } from "../utils/teluguNumbers";
import {
  getAmountValidationMessage,
  MAX_DAILY_WAGE_AMOUNT,
  MAX_PAYMENT_AMOUNT,
  validateEntryAmount,
} from "../utils/wageValidation";

interface QuickEntryModalProps {
  language: RegionLanguage;
  contractors: ContractorRecord[];
  summaries: ContractorSummary[];
  initialContractorName?: string;
  initialType?: EntryType;
  initialAmount?: number;
  busy?: boolean;
  onSubmitEntry: (draft: PendingDraft) => Promise<void>;
  onClose: () => void;
}

export function QuickEntryModal({
  language,
  contractors,
  summaries,
  initialContractorName = "",
  initialType = "earnings",
  initialAmount,
  busy = false,
  onSubmitEntry,
  onClose,
}: QuickEntryModalProps) {
  const t = UI_STRINGS[language];
  const [entryType, setEntryType] = useState<EntryType>(initialType);
  const [contractorName, setContractorName] = useState(initialContractorName);
  const [amountInput, setAmountInput] = useState(
    initialAmount && initialAmount > 0 ? String(initialAmount) : ""
  );
  const [localDate, setLocalDate] = useState(() => getLocalDateISO());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedSummary = useMemo(() => {
    const clean = contractorName.trim().toLowerCase();
    if (!clean) return null;
    return (
      summaries.find((s) => s.contractorName.toLowerCase() === clean) ?? null
    );
  }, [summaries, contractorName]);

  const presetAmounts = useMemo(() => {
    const base =
      entryType === "earnings" ? [500, 700, 800, 1000] : [500, 1000, 2000, 5000];
    if (
      entryType === "payment" &&
      selectedSummary &&
      selectedSummary.balanceDue > 0 &&
      !base.includes(selectedSummary.balanceDue)
    ) {
      return [selectedSummary.balanceDue, ...base.slice(0, 3)];
    }
    return base;
  }, [entryType, selectedSummary]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const normalizedName = normalizeContractorDisplayName(
      contractorName.trim(),
      language
    );
    if (!normalizedName) {
      setErrorMsg(t.quickEntryContractorPlaceholder);
      return;
    }

    const check = validateEntryAmount(amountInput, entryType);
    if (!check.valid || check.value === null) {
      setErrorMsg(getAmountValidationMessage(check.reason, entryType, language));
      return;
    }

    const existing = contractors.find(
      (c) => c.name.toLowerCase() === normalizedName.toLowerCase()
    );

    const draft: PendingDraft = {
      draftId: generateId("drf"),
      kind: entryType === "earnings" ? "shift" : "payment",
      contractorId: existing?.id,
      contractorName: existing?.name ?? normalizedName,
      localDate: localDate || getLocalDateISO(),
      earnedAmount: entryType === "earnings" ? check.value : null,
      paidAmount: entryType === "payment" ? check.value : 0,
      confirmed: false,
    };

    await onSubmitEntry(draft);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-entry-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-[#D9D5CC] p-5 shadow-xl space-y-4"
      >
        <div className="w-10 h-1.5 bg-[#D6D3CD] rounded-full mx-auto mb-1 sm:hidden" />

        <div className="flex items-center justify-between pb-3 border-b border-[#ECE8DF]">
          <h2
            id="quick-entry-title"
            className="text-lg font-bold text-[#141413] flex items-center gap-2"
          >
            <PlusCircle className="w-5 h-5 text-[#C2410C]" />
            <span>{t.quickEntryTitle}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#F3F0E8] text-[#57534E]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          {/* Type Switcher */}
          <div>
            <span className="text-xs font-semibold text-[#57534E] block mb-1.5">
              {t.typeFieldLabel}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEntryType("earnings");
                  setErrorMsg(null);
                }}
                className={`min-h-[44px] px-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  entryType === "earnings"
                    ? "bg-[#C2410C] border-[#C2410C] text-white"
                    : "bg-[#FAF9F5] border-[#D9D5CC] text-[#44403C]"
                }`}
              >
                <Briefcase className="w-4 h-4 shrink-0" />
                <span>{t.workEntryLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEntryType("payment");
                  setErrorMsg(null);
                }}
                className={`min-h-[44px] px-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  entryType === "payment"
                    ? "bg-[#15803D] border-[#15803D] text-white"
                    : "bg-[#FAF9F5] border-[#D9D5CC] text-[#44403C]"
                }`}
              >
                <IndianRupee className="w-4 h-4 shrink-0" />
                <span>{t.paymentEntryLabel}</span>
              </button>
            </div>
          </div>

          {/* Contractor Name + Recent Contractor Chips */}
          <div className="space-y-2">
            <label className="block">
              <span className="text-xs font-semibold text-[#57534E]">
                {t.contractorNameLabel}
              </span>
              <input
                type="text"
                required
                value={contractorName}
                onChange={(e) => {
                  setContractorName(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder={t.quickEntryContractorPlaceholder}
                className="mt-1 w-full min-h-[46px] px-3.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-sm font-semibold text-[#141413] placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
              />
            </label>

            {contractors.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {contractors.slice(0, 6).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setContractorName(c.name)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                      contractorName.trim().toLowerCase() ===
                      c.name.toLowerCase()
                        ? "bg-[#FFF7ED] border-[#C2410C] text-[#9A3412]"
                        : "bg-[#FAF9F5] border-[#E5E0D8] text-[#44403C] hover:bg-[#EFECE4]"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Amount + Preset Chips */}
          <div className="space-y-2">
            <label className="block">
              <span className="text-xs font-semibold text-[#57534E]">
                {t.amountFieldLabel}
              </span>
              <div className="relative mt-1">
                <IndianRupee className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="number"
                  inputMode="numeric"
                  required
                  min={1}
                  max={
                    entryType === "earnings"
                      ? MAX_DAILY_WAGE_AMOUNT
                      : MAX_PAYMENT_AMOUNT
                  }
                  value={amountInput}
                  onChange={(e) => {
                    setAmountInput(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder={t.amountPlaceholder}
                  className="w-full min-h-[48px] pl-9 pr-3.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-base font-bold font-mono-num text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                />
              </div>
            </label>

            <div className="flex flex-wrap gap-1.5">
              {presetAmounts.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setAmountInput(String(amt));
                    setErrorMsg(null);
                  }}
                  className="min-h-[36px] px-3 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-xs font-bold font-mono-num text-[#141413] transition-colors"
                >
                  {formatRupees(amt)}
                </button>
              ))}
            </div>
          </div>

          {/* Date */}
          <label className="block">
            <span className="text-xs font-semibold text-[#57534E] flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>{t.dateLabel}</span>
            </span>
            <input
              type="date"
              required
              value={localDate}
              onChange={(e) => setLocalDate(e.target.value)}
              className="mt-1 w-full min-h-[44px] px-3.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-sm font-semibold text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
            />
          </label>

          {errorMsg && (
            <p
              role="alert"
              className="text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-2"
            >
              {errorMsg}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <motion.button
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={busy}
              className={`flex-1 min-h-[48px] px-4 rounded-xl text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 ${
                entryType === "earnings"
                  ? "bg-[#C2410C] hover:bg-[#9A3412]"
                  : "bg-[#15803D] hover:bg-[#166534]"
              }`}
            >
              <Check className="w-4 h-4" />
              <span>{busy ? t.savingEntryLabel : t.confirmSaveBtn}</span>
            </motion.button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-4 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-sm font-bold text-[#44403C]"
            >
              {t.cancelBtn}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
