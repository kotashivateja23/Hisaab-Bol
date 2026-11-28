import { useState } from "react";
import { Trash2, X } from "lucide-react";
import type { EntryType, LedgerEntry } from "../types/ledger";
import { UI_STRINGS, type RegionLanguage } from "../utils/i18n";
import {
  getAmountValidationMessage,
  MAX_DAILY_WAGE_AMOUNT,
  MAX_PAYMENT_AMOUNT,
  validateEntryAmount,
} from "../utils/wageValidation";

interface EditEntryModalProps {
  entry: LedgerEntry;
  language: RegionLanguage;
  onSave: (
    entryId: string,
    patch: { amount: number; type: EntryType; localDate: string }
  ) => void;
  onDelete: (entryId: string) => void;
  onClose: () => void;
}

export function EditEntryModal({
  entry,
  language,
  onSave,
  onDelete,
  onClose,
}: EditEntryModalProps) {
  const t = UI_STRINGS[language];
  const [amount, setAmount] = useState(String(entry.amount));
  const [type, setType] = useState<EntryType>(entry.type);
  const [localDate, setLocalDate] = useState(entry.localDate);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [amountError, setAmountError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateEntryAmount(amount, type);
    if (!check.valid || check.value === null) {
      setAmountError(getAmountValidationMessage(check.reason, type, language));
      return;
    }
    setAmountError(null);
    onSave(entry.id, {
      amount: check.value,
      type,
      localDate,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-entry-title"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#D9D5CC] p-5 shadow-xl">
        <div className="w-10 h-1.5 bg-[#D6D3CD] rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between pb-3 border-b border-[#ECE8DF]">
          <div>
            <h2
              id="edit-entry-title"
              className="text-lg font-bold text-[#141413]"
            >
              {t.editEntryTitle}
            </h2>
            <p className="text-xs text-[#57534E]">{entry.contractorName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#F3F0E8] text-[#57534E]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="pt-4 space-y-4">
          <div>
            <span className="text-xs font-semibold text-[#57534E] block mb-1.5">
              {t.typeFieldLabel}
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#F3F0E8] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setType("earnings");
                  setAmountError(null);
                }}
                className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors ${
                  type === "earnings"
                    ? "bg-white text-[#141413] shadow-xs"
                    : "text-[#57534E]"
                }`}
              >
                {t.workEntryLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setType("payment");
                  setAmountError(null);
                }}
                className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors ${
                  type === "payment"
                    ? "bg-white text-[#15803D] shadow-xs"
                    : "text-[#57534E]"
                }`}
              >
                {t.paymentEntryLabel}
              </button>
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-[#57534E]">
              {t.amountFieldLabel}
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={type === "earnings" ? MAX_DAILY_WAGE_AMOUNT : MAX_PAYMENT_AMOUNT}
              required
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (amountError) setAmountError(null);
              }}
              className="mt-1 w-full min-h-[48px] px-3.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-lg font-bold font-mono-num text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
            />
            {amountError && (
              <p
                role="alert"
                className="mt-1.5 text-xs font-semibold text-[#B91C1C]"
              >
                {amountError}
              </p>
            )}
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-[#57534E]">
              {t.dateLabel}
            </span>
            <input
              type="date"
              required
              value={localDate}
              onChange={(e) => setLocalDate(e.target.value)}
              className="mt-1 w-full min-h-[48px] px-3.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-base text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
            />
          </label>

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="submit"
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-bold transition-colors"
            >
              {t.confirmUpdateLedgerBtn}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-4 rounded-xl border border-[#D9D5CC] text-sm font-semibold text-[#57534E]"
            >
              {t.cancelBtn}
            </button>
          </div>

          <div className="pt-2 border-t border-[#ECE8DF]">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="min-h-[44px] w-full flex items-center justify-center gap-2 text-sm font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] rounded-xl transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.deleteEntryBtn}</span>
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2 bg-[#FEF2F2] p-2.5 rounded-xl">
                <span className="text-xs font-semibold text-[#991B1B]">
                  {t.deleteConfirmPrompt}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onDelete(entry.id)}
                    className="min-h-[40px] px-3 rounded-lg bg-[#B91C1C] text-white text-xs font-bold"
                  >
                    {t.deleteConfirmYes}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[40px] px-3 rounded-lg bg-white border border-[#E5E0D8] text-xs font-semibold text-[#44403C]"
                  >
                    {t.cancelBtn}
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
