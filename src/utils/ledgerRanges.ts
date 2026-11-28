import type { LedgerEntry } from "../types/ledger";
import { getLocalDateISO, shiftLocalDateISO } from "./teluguNumbers";

export type HistoryRangeMode =
  | "all"
  | "last_7_days"
  | "month"
  | "last_3_months"
  | "last_6_months";

export interface WeeklySummaryResult {
  startDate: string;
  endDate: string;
  earned: number;
  received: number;
  balance: number;
  earningsCount: number;
  paymentCount: number;
  totalEntries: number;
  entries: LedgerEntry[];
}

export function parseLocalDateISO(localDate: string): Date {
  const parts = localDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return new Date();
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const parts = yearMonth.split("-").map(Number);
  const year = parts[0];
  const month = parts[1];
  if (!Number.isFinite(year) || !Number.isFinite(month)) {
    return getLocalDateISO().slice(0, 7);
  }
  const d = new Date(year, month - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Returns the inclusive 7-day local YYYY-MM-DD window ending on `anchorDateISO`
 * (today + the preceding 6 calendar days = 7 days total).
 */
export function getWeeklyDateBounds(
  anchorDateISO: string = getLocalDateISO()
): { startDate: string; endDate: string } {
  const anchor = parseLocalDateISO(anchorDateISO);
  return {
    startDate: shiftLocalDateISO(-6, anchor),
    endDate: getLocalDateISO(anchor),
  };
}

export function isEntryInLast7Days(
  entry: Pick<LedgerEntry, "localDate">,
  anchorDateISO: string = getLocalDateISO()
): boolean {
  const { startDate, endDate } = getWeeklyDateBounds(anchorDateISO);
  return entry.localDate >= startDate && entry.localDate <= endDate;
}

export function computeWeeklySummary(
  entries: readonly LedgerEntry[],
  anchorDateISO: string = getLocalDateISO()
): WeeklySummaryResult {
  const { startDate, endDate } = getWeeklyDateBounds(anchorDateISO);
  const weeklyEntries = entries
    .filter((e) => e.localDate >= startDate && e.localDate <= endDate)
    .sort((a, b) => {
      const dateCmp = a.localDate.localeCompare(b.localDate);
      if (dateCmp !== 0) return dateCmp;
      return a.createdAt - b.createdAt;
    });

  let earned = 0;
  let received = 0;
  let earningsCount = 0;
  let paymentCount = 0;

  for (const e of weeklyEntries) {
    if (e.type === "earnings") {
      earned += e.amount;
      earningsCount += 1;
    } else {
      received += e.amount;
      paymentCount += 1;
    }
  }

  return {
    startDate,
    endDate,
    earned,
    received,
    balance: earned - received,
    earningsCount,
    paymentCount,
    totalEntries: weeklyEntries.length,
    entries: weeklyEntries,
  };
}

export interface WeeklyDayBreakdown {
  localDate: string;
  dayOfWeek: number; // 0 (Sun) - 6 (Sat)
  earned: number;
  received: number;
  count: number;
}

export function computeWeeklyDailyBreakdown(
  entries: readonly LedgerEntry[],
  anchorDateISO: string = getLocalDateISO()
): WeeklyDayBreakdown[] {
  const anchor = parseLocalDateISO(anchorDateISO);
  const days: WeeklyDayBreakdown[] = [];
  const byDate = new Map<string, WeeklyDayBreakdown>();

  for (let delta = -6; delta <= 0; delta++) {
    const iso = shiftLocalDateISO(delta, anchor);
    const d = parseLocalDateISO(iso);
    const bucket: WeeklyDayBreakdown = {
      localDate: iso,
      dayOfWeek: d.getDay(),
      earned: 0,
      received: 0,
      count: 0,
    };
    days.push(bucket);
    byDate.set(iso, bucket);
  }

  for (const e of entries) {
    const bucket = byDate.get(e.localDate);
    if (!bucket) continue;
    bucket.count += 1;
    if (e.type === "earnings") {
      bucket.earned += e.amount;
    } else {
      bucket.received += e.amount;
    }
  }

  return days;
}

/**
 * Returns inclusive YYYY-MM bounds for month / multi-month range modes.
 * For "last_3_months" and "last_6_months", anchors to `anchorMonth` (defaults to current calendar month).
 */
export function getRangeMonthBounds(
  mode: HistoryRangeMode,
  selectedMonth: string,
  anchorMonth: string = getLocalDateISO().slice(0, 7)
): { startMonth: string | null; endMonth: string | null } {
  if (mode === "all" || mode === "last_7_days") {
    return { startMonth: null, endMonth: null };
  }
  if (mode === "month") {
    return { startMonth: selectedMonth, endMonth: selectedMonth };
  }
  const monthsBack = mode === "last_3_months" ? 2 : 5;
  return {
    startMonth: shiftYearMonth(anchorMonth, -monthsBack),
    endMonth: anchorMonth,
  };
}

export function isEntryInHistoryRange(
  entry: Pick<LedgerEntry, "localDate">,
  mode: HistoryRangeMode,
  selectedMonth: string,
  anchorMonth: string = getLocalDateISO().slice(0, 7),
  anchorDateISO: string = getLocalDateISO()
): boolean {
  if (mode === "last_7_days") {
    return isEntryInLast7Days(entry, anchorDateISO);
  }
  const { startMonth, endMonth } = getRangeMonthBounds(
    mode,
    selectedMonth,
    anchorMonth
  );
  if (!startMonth || !endMonth) return true;
  const entryMonth = entry.localDate.slice(0, 7);
  return entryMonth >= startMonth && entryMonth <= endMonth;
}

