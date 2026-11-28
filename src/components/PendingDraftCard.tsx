import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Check, X, Edit3 } from "lucide-react";
import type { PendingDraft } from "../types/ledger";
import { UI_STRINGS, type RegionLanguage } from "../utils/i18n";
import {
  formatRegionalFullDate,
  formatRupees,
  getLocalDateISO,
  shiftLocalDateISO,
} from "../utils/teluguNumbers";
import {
  getAmountValidationMessage,
  MAX_DAILY_WAGE_AMOUNT,
  MAX_PAYMENT_AMOUNT,
  validateEntryAmount,
} from "../utils/wageValidation";

interface PendingDraftCardProps {
  draft: PendingDraft;
  language: RegionLanguage;
  isSaving?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onClarifyType: (type: "earnings" | "payment") => void;
  onSelectContractor: (name: string) => void;
  onProvideAmount: (amount: number) => void;
  onProvideDate: (localDate: string) => void;
  onManualUpdateDraft: (patch: {
    contractorName?: string;
    earnedAmount?: number | null;
    paidAmount?: number | null;
    localDate?: string;
  }) => void;
}

export function PendingDraftCard({
  draft,
  language,
  isSaving = false,
  onConfirm,
  onCancel,
  onClarifyType,
  onSelectContractor,
  onProvideAmount,
  onProvideDate,
  onManualUpdateDraft,
}: PendingDraftCardProps) {
  const t = UI_STRINGS[language];
  const [editingFields, setEditingFields] = useState(false);
  const [quickAmount, setQuickAmount] = useState("");
  const [manualContractor, setManualContractor] = useState(
    draft.contractorName ?? ""
  );
  const [manualEarned, setManualEarned] = useState(
    draft.earnedAmount !== null ? String(draft.earnedAmount) : ""
  );
  const [manualPaid, setManualPaid] = useState(
    draft.paidAmount !== null ? String(draft.paidAmount) : ""
  );
  const [manualDate, setManualDate] = useState(draft.localDate);
  const [amountError, setAmountError] = useState<string | null>(null);

  useEffect(() => {
    setEditingFields(false);
    setQuickAmount("");
    setAmountError(null);
    setManualContractor(draft.contractorName ?? "");
    setManualEarned(
      draft.earnedAmount !== null ? String(draft.earnedAmount) : ""
    );
    setManualPaid(draft.paidAmount !== null ? String(draft.paidAmount) : "");
    setManualDate(draft.localDate);
  }, [
    draft.draftId,
    draft.contractorName,
    draft.earnedAmount,
    draft.paidAmount,
    draft.localDate,
  ]);

  if (draft.confirmed) {
    return null;
  }

  const openManualEditor = () => {
    setAmountError(null);
    setManualContractor(draft.contractorName ?? "");
    setManualEarned(
      draft.earnedAmount !== null ? String(draft.earnedAmount) : ""
    );
    setManualPaid(draft.paidAmount !== null ? String(draft.paidAmount) : "");
    setManualDate(draft.localDate);
    setEditingFields(true);
  };

  const applyManualEdit = (e: React.FormEvent) => {
    e.preventDefault();
    setAmountError(null);

    let nextEarned = draft.earnedAmount;
    if (draft.kind === "shift") {
      const earnedCheck = validateEntryAmount(manualEarned, "earnings");
      if (!earnedCheck.valid || earnedCheck.value === null) {
        setAmountError(
          getAmountValidationMessage(earnedCheck.reason, "earnings", language)
        );
        return;
      }
      nextEarned = earnedCheck.value;
    }

    let nextPaid = draft.paidAmount;
    if (draft.kind === "payment") {
      const paidCheck = validateEntryAmount(manualPaid, "payment");
      if (!paidCheck.valid || paidCheck.value === null) {
        setAmountError(
          getAmountValidationMessage(paidCheck.reason, "payment", language)
        );
        return;
      }
      nextPaid = paidCheck.value;
    } else if (manualPaid.trim() === "") {
      nextPaid = 0;
    } else {
      const paidCheck = validateEntryAmount(manualPaid, "payment", {
        allowZero: true,
      });
      if (!paidCheck.valid || paidCheck.value === null) {
        setAmountError(
          getAmountValidationMessage(paidCheck.reason, "payment", language)
        );
        return;
      }
      nextPaid = paidCheck.value;
    }

    onManualUpdateDraft({
      contractorName: manualContractor.trim() || draft.contractorName,
      earnedAmount: nextEarned,
      paidAmount: nextPaid,
      localDate: manualDate || draft.localDate,
    });
    setEditingFields(false);
  };

  return (
    <div
      className="bg-white border border-[#D9D5CC] rounded-2xl p-4 sm:p-5 shadow-sm"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#ECE8DF]">
        <div>
          <p className="text-xs font-semibold text-[#9A3412]">
            {t.draftPendingHeader}
          </p>
          <h3 className="text-lg font-bold text-[#141413] mt-0.5">
            {draft.contractorName || t.contractorFallback}
          </h3>
        </div>
        {(draft.kind === "shift" || draft.kind === "payment") && (
          <button
            type="button"
            onClick={openManualEditor}
            className="min-h-[44px] px-3 flex items-center gap-1.5 text-xs font-semibold text-[#44403C] hover:text-[#141413] hover:bg-[#F3F0E8] rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <Edit3 className="w-4 h-4" />
            <span>{t.editBtn}</span>
          </button>
        )}
      </div>

      {draft.kind === "needs_contractor_disambiguation" &&
        draft.candidateContractors && (
          <div className="pt-4 space-y-3">
            <p className="text-sm font-semibold text-[#141413]">
              {t.whichAccountQuestion}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {draft.candidateContractors.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectContractor(c.name)}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#F3EFE6] text-left font-bold text-[#141413] transition-colors"
                >
                  {c.name}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] w-full rounded-xl border border-[#E5E0D8] text-sm font-semibold text-[#57534E] hover:bg-[#F5F2EB] transition-colors"
            >
              {t.cancelFullBtn}
            </button>
          </div>
        )}

      {draft.kind === "ambiguous_single_amount" && (
        <div className="pt-4 space-y-3">
          <div className="flex items-baseline justify-between text-sm text-[#44403C]">
            <span>{formatRegionalFullDate(draft.localDate, language)}</span>
            <span className="text-xl font-bold font-mono-num text-[#141413]">
              {formatRupees(draft.ambiguousAmount ?? 0)}
            </span>
          </div>
          <p className="text-sm font-semibold text-[#9A3412]">
            {t.ambiguousPrompt}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onClarifyType("earnings")}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#F2EDE2] text-sm font-bold text-[#141413] transition-colors"
            >
              {t.earnedChoiceBtn}
            </button>
            <button
              type="button"
              onClick={() => onClarifyType("payment")}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-sm font-bold text-white transition-colors"
            >
              {draft.contractorName} {t.receivedChoiceSuffix}
            </button>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] w-full rounded-xl border border-[#E5E0D8] text-sm font-semibold text-[#57534E] hover:bg-[#F5F2EB] transition-colors"
          >
            {t.cancelBtn}
          </button>
        </div>
      )}

      {draft.kind === "needs_wage_amount" && (
        <div className="pt-4 space-y-3">
          <div className="text-xs text-[#57534E]">
            {t.dateLabel}:{" "}
            <span className="font-semibold text-[#141413]">
              {formatRegionalFullDate(draft.localDate, language)}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {[500, 700, 800, 1000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onProvideAmount(preset)}
                className="min-h-[42px] px-3.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-sm font-bold font-mono-num text-[#141413] transition-colors"
              >
                {formatRupees(preset)}
              </button>
            ))}
          </div>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              const check = validateEntryAmount(quickAmount, "earnings");
              if (!check.valid || check.value === null) {
                setAmountError(
                  getAmountValidationMessage(check.reason, "earnings", language)
                );
                return;
              }
              setAmountError(null);
              onProvideAmount(check.value);
              setQuickAmount("");
            }}
            className="space-y-2"
          >
            <div className="flex gap-2">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_DAILY_WAGE_AMOUNT}
                placeholder={t.wagePlaceholder}
                value={quickAmount}
                onChange={(e) => {
                  setQuickAmount(e.target.value);
                  if (amountError) setAmountError(null);
                }}
                className="flex-1 min-h-[48px] px-3.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-base font-mono-num text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
              />
              <button
                type="submit"
                className="min-h-[48px] px-5 rounded-xl bg-[#C2410C] text-white text-sm font-bold hover:bg-[#9A3412] transition-colors whitespace-nowrap shrink-0"
              >
                {t.okBtn}
              </button>
            </div>
            {amountError && (
              <p
                role="alert"
                className="text-xs font-semibold text-[#B91C1C]"
              >
                {amountError}
              </p>
            )}
          </form>
        </div>
      )}

      {draft.kind === "needs_payment_amount" && (
        <div className="pt-4 space-y-3">
          {draft.earnedAmount !== null && draft.earnedAmount > 0 && (
            <div className="flex items-center justify-between text-sm text-[#44403C]">
              <span>
                {t.earnedWageLabel} (
                {formatRegionalFullDate(draft.localDate, language)})
              </span>
              <span className="font-bold font-mono-num text-[#141413]">
                {formatRupees(draft.earnedAmount)}
              </span>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {[200, 300, 500, 1000].map((preset) => (
              <motion.button
                key={preset}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => onProvideAmount(preset)}
                className="min-h-[42px] px-3.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] hover:bg-[#DCFCE7] text-sm font-bold font-mono-num text-[#15803D] transition-colors"
              >
                {formatRupees(preset)}
              </motion.button>
            ))}
          </div>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              const check = validateEntryAmount(quickAmount, "payment");
              if (!check.valid || check.value === null) {
                setAmountError(
                  getAmountValidationMessage(check.reason, "payment", language)
                );
                return;
              }
              setAmountError(null);
              onProvideAmount(check.value);
              setQuickAmount("");
            }}
            className="space-y-2"
          >
            <div className="flex gap-2">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_PAYMENT_AMOUNT}
                placeholder={t.amountPlaceholder}
                value={quickAmount}
                onChange={(e) => {
                  setQuickAmount(e.target.value);
                  if (amountError) setAmountError(null);
                }}
                className="flex-1 min-h-[48px] px-3.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-base font-mono-num text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
              />
              <button
                type="submit"
                className="min-h-[48px] px-5 rounded-xl bg-[#C2410C] text-white text-sm font-bold hover:bg-[#9A3412] transition-colors whitespace-nowrap shrink-0"
              >
                {t.okBtn}
              </button>
            </div>
            {amountError && (
              <p
                role="alert"
                className="text-xs font-semibold text-[#B91C1C]"
              >
                {amountError}
              </p>
            )}
          </form>
        </div>
      )}

      {draft.kind === "needs_date" && (
        <div className="pt-4 space-y-3">
          <p className="text-sm font-semibold text-[#9A3412]">
            {t.pickDatePrompt}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onProvideDate(getLocalDateISO())}
              className="min-h-[44px] px-4 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-sm font-bold text-[#141413]"
            >
              {t.todayWord}
            </button>
            <button
              type="button"
              onClick={() => onProvideDate(shiftLocalDateISO(-1))}
              className="min-h-[44px] px-4 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-sm font-bold text-[#141413]"
            >
              {t.yesterdayWord}
            </button>
            <input
              type="date"
              value={draft.localDate}
              onChange={(e) => {
                if (e.target.value) onProvideDate(e.target.value);
              }}
              className="min-h-[44px] px-3 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-sm text-[#141413]"
            />
          </div>
        </div>
      )}

      {(draft.kind === "shift" || draft.kind === "payment") && (
        <div className="pt-3.5 space-y-4">
          {!editingFields ? (
            <>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-xs text-[#57534E] block">
                    {t.dateLabel}
                  </span>
                  <span className="font-semibold text-[#141413]">
                    {formatRegionalFullDate(draft.localDate, language)}
                  </span>
                </div>
                {draft.kind === "shift" && (
                  <div>
                    <span className="text-xs text-[#57534E] block">
                      {t.earnedWageLabel}
                    </span>
                    <span className="text-lg font-bold font-mono-num text-[#141413]">
                      {formatRupees(draft.earnedAmount ?? 0)}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-xs text-[#57534E] block">
                    {t.paidCashLabel}
                  </span>
                  <span className="text-lg font-bold font-mono-num text-[#15803D]">
                    {formatRupees(draft.paidAmount ?? 0)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  disabled={isSaving}
                  onClick={onConfirm}
                  className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Check className="w-5 h-5" />
                  <span>{isSaving ? t.savingEntryLabel : t.confirmSaveBtn}</span>
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  disabled={isSaving}
                  onClick={onCancel}
                  className="min-h-[48px] px-5 py-2.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] disabled:opacity-60 text-[#44403C] text-sm font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <X className="w-4 h-4" />
                  <span>{t.cancelBtn}</span>
                </motion.button>
              </div>
            </>
          ) : (
            <form noValidate onSubmit={applyManualEdit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-semibold text-[#57534E]">
                    {t.contractorNameLabel}
                  </span>
                  <input
                    type="text"
                    value={manualContractor}
                    onChange={(e) => setManualContractor(e.target.value)}
                    className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-sm font-semibold text-[#141413]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#57534E]">
                    {t.dateLabel}
                  </span>
                  <input
                    type="date"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-sm text-[#141413]"
                  />
                </label>
                {draft.kind === "shift" && (
                  <label className="block">
                    <span className="text-xs font-semibold text-[#57534E]">
                      {t.wageRupeesLabel}
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={MAX_DAILY_WAGE_AMOUNT}
                      value={manualEarned}
                      onChange={(e) => {
                        setManualEarned(e.target.value);
                        if (amountError) setAmountError(null);
                      }}
                      className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-sm font-mono-num text-[#141413]"
                    />
                  </label>
                )}
                <label className="block">
                  <span className="text-xs font-semibold text-[#57534E]">
                    {t.paidRupeesLabel}
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={draft.kind === "shift" ? 0 : 1}
                    max={MAX_PAYMENT_AMOUNT}
                    value={manualPaid}
                    onChange={(e) => {
                      setManualPaid(e.target.value);
                      if (amountError) setAmountError(null);
                    }}
                    className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-sm font-mono-num text-[#141413]"
                  />
                </label>
              </div>
              {amountError && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-2"
                >
                  {amountError}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#C2410C] text-white text-sm font-bold hover:bg-[#9A3412] transition-colors"
                >
                  {t.applyChangesBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAmountError(null);
                    setEditingFields(false);
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-[#D9D5CC] text-sm font-semibold text-[#57534E]"
                >
                  {t.cancelBtn}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
