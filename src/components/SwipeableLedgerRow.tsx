import { useRef, useState } from "react";
import { motion, useMotionValue, useTransform, animate } from "motion/react";
import { AlertCircle, CheckCircle2, Edit3, Trash2 } from "lucide-react";
import type { LedgerEntry } from "../types/ledger";
import { UI_STRINGS, type RegionLanguage } from "../utils/i18n";
import { formatRegionalFullDate, formatRupees } from "../utils/teluguNumbers";
import { triggerHaptic } from "../utils/haptics";

interface SwipeableLedgerRowProps {
  entry: LedgerEntry;
  language: RegionLanguage;
  onEdit: (entry: LedgerEntry) => void;
  onDelete: (entryId: string) => void;
}

export function SwipeableLedgerRow({
  entry,
  language,
  onEdit,
  onDelete,
}: SwipeableLedgerRowProps) {
  const t = UI_STRINGS[language];
  const isPayment = entry.type === "payment";
  const x = useMotionValue(0);
  const [swipedOpenDelete, setSwipedOpenDelete] = useState(false);
  const isDraggingRef = useRef(false);

  const editOpacity = useTransform(x, [12, 68], [0, 1]);
  const deleteOpacity = useTransform(x, [-12, -68], [0, 1]);

  const snapTo = (target: number) => {
    animate(x, target, { type: "spring", stiffness: 420, damping: 34 });
  };

  const handleRowTap = () => {
    if (isDraggingRef.current) return;
    if (swipedOpenDelete) {
      setSwipedOpenDelete(false);
      snapTo(0);
    }
  };

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden bg-[#FAF9F5]"
    >
      {/* Background Swipe Action Layer */}
      <div
        className="absolute inset-0 flex items-center justify-between px-4 pointer-events-none select-none"
        aria-hidden={!swipedOpenDelete}
      >
        <motion.div
          style={{ opacity: editOpacity }}
          className="flex items-center gap-1.5 text-xs font-bold text-[#C2410C] bg-[#FFF7ED] border border-[#FDBA74] px-3 py-1.5 rounded-xl"
        >
          <Edit3 className="w-3.5 h-3.5 shrink-0" />
          <span>{t.editBtn}</span>
        </motion.div>

        <motion.button
          type="button"
          style={{ opacity: swipedOpenDelete ? 1 : deleteOpacity }}
          onClick={() => {
            triggerHaptic("saved");
            onDelete(entry.id);
          }}
          tabIndex={swipedOpenDelete ? 0 : -1}
          aria-label={`${entry.contractorName} ${formatRupees(entry.amount)} ${t.deleteShortLabel}`}
          className={`min-h-[40px] px-3.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors ${
            swipedOpenDelete ? "pointer-events-auto" : "pointer-events-none"
          }`}
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" />
          <span>{t.deleteShortLabel}</span>
        </motion.button>
      </div>

      {/* Foreground Draggable Entry Card */}
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: -145, right: 108 }}
        dragElastic={0.14}
        style={{ x, touchAction: "pan-y" }}
        onDragStart={() => {
          isDraggingRef.current = true;
        }}
        onDragEnd={(_event, info) => {
          window.setTimeout(() => {
            isDraggingRef.current = false;
          }, 80);

          if (info.offset.x > 68) {
            setSwipedOpenDelete(false);
            triggerHaptic("command_registered");
            snapTo(0);
            onEdit(entry);
            return;
          }

          if (info.offset.x < -128) {
            setSwipedOpenDelete(false);
            triggerHaptic("saved");
            onDelete(entry.id);
            return;
          }

          if (info.offset.x < -52) {
            setSwipedOpenDelete(true);
            triggerHaptic("command_registered");
            snapTo(-96);
            return;
          }

          setSwipedOpenDelete(false);
          snapTo(0);
        }}
        onClick={handleRowTap}
        className="relative z-10 bg-white px-4 py-3.5 flex items-center justify-between gap-2 sm:gap-3 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#141413]">
            {isPayment ? (
              <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-[#C2410C] shrink-0" />
            )}
            <span className="shrink-0">
              {isPayment ? t.paymentEntryLabel : t.workEntryLabel}
            </span>
            <span aria-hidden="true" className="text-[#A8A29E]">
              ·
            </span>
            <span className="truncate">{entry.contractorName}</span>
          </div>
          <div className="text-xs text-[#57534E] pl-6">
            {formatRegionalFullDate(entry.localDate, language)}
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <span
            className={`text-base font-bold font-mono-num ${
              isPayment ? "text-[#15803D]" : "text-[#141413]"
            }`}
          >
            {isPayment ? "+" : ""}
            {formatRupees(entry.amount)}
          </span>
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(entry);
            }}
            aria-label={`${entry.contractorName} ${formatRupees(entry.amount)} ${t.editBtn}`}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl hover:bg-[#F3F0E8] text-[#57534E] hover:text-[#141413] transition-colors"
          >
            <Edit3 className="w-4 h-4" />
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
