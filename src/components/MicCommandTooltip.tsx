import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Mic, Sparkles, X } from "lucide-react";
import { UI_STRINGS, type RegionLanguage } from "../utils/i18n";
import { triggerHaptic } from "../utils/haptics";

interface MicCommandTooltipProps {
  open: boolean;
  language: RegionLanguage;
  placement?: "desktop" | "mobile";
  onSelectExample: (phrase: string) => void;
  onClose: () => void;
}

export function MicCommandTooltip({
  open,
  language,
  placement = "desktop",
  onSelectExample,
  onClose,
}: MicCommandTooltipProps) {
  const t = UI_STRINGS[language];

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px]"
          />

          <motion.div
            role="dialog"
            aria-modal="false"
            aria-label={t.micTooltipTitle}
            initial={{ opacity: 0, y: placement === "mobile" ? 14 : 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: placement === "mobile" ? 12 : 6, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={
              placement === "mobile"
                ? "fixed bottom-[82px] left-3 right-3 z-50 max-w-md mx-auto bg-[#141413] text-white rounded-2xl border border-[#44403C] p-4 shadow-2xl space-y-2.5"
                : "relative z-50 w-full bg-[#141413] text-white rounded-2xl border border-[#44403C] p-4 shadow-2xl space-y-2.5"
            }
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[#C2410C] text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white truncate">
                    {t.micTooltipTitle}
                  </h3>
                  <p className="text-[11px] text-[#D6D3CD] truncate">
                    {t.micTooltipHint}
                  </p>
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={onClose}
                aria-label={t.closeBtn}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {t.micTooltipExamples.map((example) => (
                <motion.button
                  key={example}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => {
                    triggerHaptic("command_registered");
                    onSelectExample(example);
                    onClose();
                  }}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white/10 hover:bg-[#C2410C] text-left text-xs sm:text-sm font-semibold text-white flex items-center gap-2 transition-colors"
                >
                  <Mic className="w-3.5 h-3.5 text-[#FDBA74] shrink-0" />
                  <span className="truncate">“{example}”</span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
