import { motion } from "motion/react";
import { UI_STRINGS, type RegionLanguage } from "../utils/i18n";
import { formatRupees } from "../utils/teluguNumbers";

interface ReceivedProgressBarProps {
  earned: number;
  received: number;
  language: RegionLanguage;
  compact?: boolean;
  labelPrefix?: string;
}

export function computeReceivedProgress(earned: number, received: number): {
  ratio: number;
  percent: number;
  displayPercent: string;
} {
  if (earned <= 0) {
    if (received > 0) {
      return { ratio: 1, percent: 100, displayPercent: "100%+" };
    }
    return { ratio: 0, percent: 0, displayPercent: "0%" };
  }
  const rawRatio = Math.max(0, received / earned);
  const clampedRatio = Math.min(1, rawRatio);
  const percent = Math.round(rawRatio * 100);
  const displayPercent = percent > 100 ? "100%+" : `${percent}%`;
  return { ratio: clampedRatio, percent: Math.min(100, percent), displayPercent };
}

export function ReceivedProgressBar({
  earned,
  received,
  language,
  compact = false,
  labelPrefix,
}: ReceivedProgressBarProps) {
  const t = UI_STRINGS[language];
  const { ratio, percent, displayPercent } = computeReceivedProgress(
    earned,
    received
  );
  const label = labelPrefix
    ? `${labelPrefix} · ${t.receivedRatioLabel}`
    : t.receivedRatioLabel;

  return (
    <div className={compact ? "space-y-1.5" : "space-y-2"}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#57534E] truncate">{label}</span>
        <div className="flex items-center gap-1.5 shrink-0 font-mono-num">
          <span
            className={`font-bold ${
              percent >= 100
                ? "text-[#15803D]"
                : percent > 0
                  ? "text-[#141413]"
                  : "text-[#78716C]"
            }`}
          >
            {displayPercent}
          </span>
          {!compact && earned > 0 && (
            <span className="text-[11px] text-[#78716C]">
              ({formatRupees(received)} / {formatRupees(earned)})
            </span>
          )}
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="w-full h-2 rounded-full bg-[#EAE5DA] overflow-hidden"
      >
        <motion.div
          initial={false}
          animate={{ scaleX: ratio }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformOrigin: "left center" }}
          className={`h-full w-full rounded-full ${
            percent >= 100
              ? "bg-[#15803D]"
              : percent >= 50
                ? "bg-[#16A34A]"
                : percent > 0
                  ? "bg-[#D97706]"
                  : "bg-[#D6D3CD]"
          }`}
        />
      </div>
    </div>
  );
}
