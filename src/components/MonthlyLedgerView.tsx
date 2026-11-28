import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Wallet,
} from "lucide-react";
import type { LedgerEntry } from "../types/ledger";
import { UI_STRINGS, type RegionLanguage } from "../utils/i18n";
import {
  formatRegionalFullDate,
  formatRegionalMonthYear,
  formatRupees,
  getLocalDateISO,
} from "../utils/teluguNumbers";
import { ReceivedProgressBar } from "./ReceivedProgressBar";
import { SwipeableLedgerRow } from "./SwipeableLedgerRow";

interface MonthlyLedgerViewProps {
  entries: LedgerEntry[];
  language: RegionLanguage;
  activeMonth: string; // YYYY-MM
  onChangeMonth: (yearMonth: string) => void;
  onEditEntry: (entry: LedgerEntry) => void;
  onDeleteEntry: (entryId: string) => void;
}

function shiftYearMonth(yearMonth: string, delta: number): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function MonthlyLedgerView({
  entries,
  language,
  activeMonth,
  onChangeMonth,
  onEditEntry,
  onDeleteEntry,
}: MonthlyLedgerViewProps) {
  const t = UI_STRINGS[language];
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const todayISO = getLocalDateISO();

  const monthEntries = useMemo(() => {
    return entries
      .filter((e) => e.localDate.startsWith(activeMonth))
      .sort((a, b) => {
        const dateCmp = a.localDate.localeCompare(b.localDate);
        if (dateCmp !== 0) return dateCmp;
        return a.createdAt - b.createdAt;
      });
  }, [entries, activeMonth]);

  const monthTotals = useMemo(() => {
    let earned = 0;
    let received = 0;
    let earningsCount = 0;
    let paymentCount = 0;
    for (const e of monthEntries) {
      if (e.type === "earnings") {
        earned += e.amount;
        earningsCount += 1;
      } else {
        received += e.amount;
        paymentCount += 1;
      }
    }
    return {
      earned,
      received,
      balance: earned - received,
      earningsCount,
      paymentCount,
    };
  }, [monthEntries]);

  const dayAggregates = useMemo(() => {
    const map = new Map<
      string,
      { earned: number; received: number; count: number }
    >();
    for (const e of monthEntries) {
      const curr = map.get(e.localDate) ?? { earned: 0, received: 0, count: 0 };
      if (e.type === "earnings") curr.earned += e.amount;
      else curr.received += e.amount;
      curr.count += 1;
      map.set(e.localDate, curr);
    }
    return map;
  }, [monthEntries]);

  const calendarCells = useMemo(() => {
    const [year, month] = activeMonth.split("-").map(Number);
    const firstWeekday = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();

    const cells: Array<{
      dateISO: string | null;
      dayNum: number | null;
    }> = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ dateISO: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateISO = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ dateISO, dayNum: d });
    }
    return cells;
  }, [activeMonth]);

  const visibleEntries = useMemo(() => {
    if (!selectedDay || !selectedDay.startsWith(activeMonth)) {
      return monthEntries;
    }
    return monthEntries.filter((e) => e.localDate === selectedDay);
  }, [monthEntries, selectedDay, activeMonth]);

  const handleMonthStep = (delta: number) => {
    setSelectedDay(null);
    onChangeMonth(shiftYearMonth(activeMonth, delta));
  };

  return (
    <div className="space-y-4">
      {/* Dedicated Monthly Summary Card Above Monthly Ledger View */}
      <section
        aria-label={t.monthlySummaryTitle}
        className="bg-white border border-[#D9D5CC] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3"
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#ECE8DF]">
          <div className="flex items-center gap-2 min-w-0">
            <Wallet className="w-4 h-4 text-[#C2410C] shrink-0" />
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#57534E] block">
                {t.monthlySummaryTitle}
              </span>
              <h3 className="text-base sm:text-lg font-bold text-[#141413] truncate">
                {formatRegionalMonthYear(activeMonth, language)}
              </h3>
            </div>
          </div>

          <div className="text-xs font-semibold text-[#57534E] text-right shrink-0">
            {monthTotals.earningsCount} {t.workDaysSuffix} ·{" "}
            {monthTotals.paymentCount} {t.paymentsSuffix}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-[#FAF9F5] border border-[#ECE8DF] rounded-xl p-3">
            <span className="text-xs text-[#57534E] block">
              {t.monthEarnedLabel}
            </span>
            <span className="text-lg sm:text-xl font-bold font-mono-num text-[#141413] mt-0.5 block">
              {formatRupees(monthTotals.earned)}
            </span>
          </div>

          <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl p-3">
            <span className="text-xs text-[#166534] block">
              {t.monthReceivedLabel}
            </span>
            <span className="text-lg sm:text-xl font-bold font-mono-num text-[#15803D] mt-0.5 block">
              {formatRupees(monthTotals.received)}
            </span>
          </div>

          <div className="bg-[#FAF9F5] border border-[#ECE8DF] rounded-xl p-3">
            <span className="text-xs text-[#57534E] block">
              {monthTotals.balance >= 0 ? t.monthBalanceLabel : t.overpaidLabel}
            </span>
            <span
              className={`text-lg sm:text-xl font-bold font-mono-num mt-0.5 block ${
                monthTotals.balance > 0
                  ? "text-[#B45309]"
                  : monthTotals.balance === 0
                    ? "text-[#15803D]"
                    : "text-[#141413]"
              }`}
            >
              {formatRupees(Math.abs(monthTotals.balance))}
            </span>
          </div>
        </div>

        {(monthTotals.earned > 0 || monthTotals.received > 0) && (
          <div className="pt-1">
            <ReceivedProgressBar
              earned={monthTotals.earned}
              received={monthTotals.received}
              language={language}
            />
          </div>
        )}
      </section>

      {/* Month Switcher & Calendar Grid */}
      <div className="bg-white border border-[#D9D5CC] rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => handleMonthStep(-1)}
            aria-label="Previous month"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-[#141413] transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </motion.button>

          <h3 className="text-base sm:text-lg font-bold text-[#141413] text-center">
            {formatRegionalMonthYear(activeMonth, language)}
          </h3>

          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => handleMonthStep(1)}
            aria-label="Next month"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-[#141413] transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </motion.button>
        </div>

        {/* Calendar Grid */}
        <div className="pt-2 border-t border-[#ECE8DF]">
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#57534E] pb-1.5">
            {t.weekdaysShort.map((wd) => (
              <div key={wd}>{wd}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell.dateISO || cell.dayNum === null) {
                return <div key={`empty-${idx}`} className="min-h-[44px]" />;
              }
              const agg = dayAggregates.get(cell.dateISO);
              const isSelected = selectedDay === cell.dateISO;
              const isToday = cell.dateISO === todayISO;

              return (
                <button
                  key={cell.dateISO}
                  type="button"
                  onClick={() =>
                    setSelectedDay(isSelected ? null : cell.dateISO)
                  }
                  className={`min-h-[46px] p-1 rounded-xl border text-left flex flex-col justify-between transition-colors ${
                    isSelected
                      ? "bg-[#C2410C] border-[#C2410C] text-white"
                      : agg
                        ? "bg-[#FAF9F5] border-[#D9D5CC] hover:bg-[#F2EDE2] text-[#141413]"
                        : isToday
                          ? "bg-white border-[#C2410C]/50 text-[#141413]"
                          : "bg-white border-transparent hover:bg-[#FAF9F5] text-[#57534E]"
                  }`}
                >
                  <span className="text-xs font-bold leading-none">
                    {cell.dayNum}
                  </span>
                  {agg && (
                    <span
                      className={`text-[10px] font-mono-num leading-tight truncate w-full ${
                        isSelected
                          ? "text-white/95"
                          : agg.earned > 0 && agg.received > 0
                            ? "text-[#9A3412] font-bold"
                            : agg.received > 0
                              ? "text-[#15803D] font-bold"
                              : "text-[#141413] font-semibold"
                      }`}
                    >
                      {agg.earned > 0
                        ? `₹${agg.earned}`
                        : `+₹${agg.received}`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {selectedDay && selectedDay.startsWith(activeMonth) && (
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#ECE8DF] text-xs">
            <span className="font-semibold text-[#44403C]">
              {t.selectedDayFilterPrefix}{" "}
              {formatRegionalFullDate(selectedDay, language)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedDay(null)}
              className="min-h-[36px] px-3 rounded-lg bg-[#FAF9F5] border border-[#D9D5CC] font-bold text-[#141413]"
            >
              {t.showFullMonthBtn}
            </button>
          </div>
        )}
      </div>

      {/* Filtered Entries for Active Month (or Selected Day) */}
      {visibleEntries.length === 0 ? (
        <div className="bg-white border border-[#D9D5CC] rounded-2xl p-5 text-sm text-[#57534E]">
          {t.monthNoEntries}
        </div>
      ) : (
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium text-[#78716C] px-1">
            {t.swipeHintLabel}
          </p>
          <div className="bg-white border border-[#D9D5CC] rounded-2xl divide-y divide-[#ECE8DF] overflow-hidden">
            <AnimatePresence initial={false}>
              {visibleEntries.map((entry) => (
                <SwipeableLedgerRow
                  key={entry.id}
                  entry={entry}
                  language={language}
                  onEdit={onEditEntry}
                  onDelete={onDeleteEntry}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
