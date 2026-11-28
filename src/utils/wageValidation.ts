import type { EntryType } from "../types/ledger";
import { UI_STRINGS, type RegionLanguage } from "./i18n";

export const MIN_ENTRY_AMOUNT = 1;
export const MAX_DAILY_WAGE_AMOUNT = 15000;
export const MAX_PAYMENT_AMOUNT = 100000;

export type AmountValidationReason =
  | "invalid"
  | "negative_or_zero"
  | "exceeds_max";

export interface AmountValidationResult {
  valid: boolean;
  value: number | null;
  reason?: AmountValidationReason;
  maxAllowed: number;
}

export function getMaxAmountForType(type: EntryType): number {
  return type === "earnings" ? MAX_DAILY_WAGE_AMOUNT : MAX_PAYMENT_AMOUNT;
}

export function validateEntryAmount(
  raw: number | string | null | undefined,
  type: EntryType,
  options?: { allowZero?: boolean }
): AmountValidationResult {
  const maxAllowed = getMaxAmountForType(type);
  const allowZero = Boolean(options?.allowZero);

  if (raw === null || raw === undefined) {
    return { valid: false, value: null, reason: "invalid", maxAllowed };
  }

  const trimmed = typeof raw === "string" ? raw.trim() : String(raw);
  if (!trimmed) {
    return { valid: false, value: null, reason: "invalid", maxAllowed };
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return { valid: false, value: null, reason: "invalid", maxAllowed };
  }

  const rounded = Math.round(parsed);

  if (rounded < 0 || (!allowZero && rounded === 0)) {
    return {
      valid: false,
      value: null,
      reason: "negative_or_zero",
      maxAllowed,
    };
  }

  if (rounded > maxAllowed) {
    return {
      valid: false,
      value: null,
      reason: "exceeds_max",
      maxAllowed,
    };
  }

  return { valid: true, value: rounded, maxAllowed };
}

export function getAmountValidationMessage(
  reason: AmountValidationReason | undefined,
  type: EntryType,
  lang: RegionLanguage
): string {
  const t = UI_STRINGS[lang];
  if (reason === "negative_or_zero") {
    return t.errAmountNegativeOrZero;
  }
  if (reason === "exceeds_max") {
    return type === "earnings" ? t.errWageExceedsMax : t.errPaymentExceedsMax;
  }
  return t.errAmountInvalid;
}
