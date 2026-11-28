import { useState } from "react";
import { motion } from "motion/react";
import {
  Download,
  MoreVertical,
  PlusSquare,
  Share,
  X,
} from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import { UI_STRINGS, type RegionLanguage } from "../utils/i18n";
import { AppLogo } from "./AppLogo";

interface PWAInstallButtonProps {
  language: RegionLanguage;
  variant?: "header" | "card" | "banner";
}

export function PWAInstallButton({
  language,
  variant = "header",
}: PWAInstallButtonProps) {
  const t = UI_STRINGS[language];
  const { isInstallable, isInstalled, isIOS, isAndroid, install } =
    usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Hide completely when already running inside an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === "accepted") {
        return;
      }
      if (outcome === "dismissed") {
        return;
      }
    }
    setShowGuideModal(true);
  };

  const buttonClass =
    variant === "card"
      ? "w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-colors whitespace-nowrap"
      : variant === "banner"
        ? "min-h-[42px] px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-xs transition-colors whitespace-nowrap shrink-0"
        : "min-h-[40px] px-3 py-1.5 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap shrink-0";

  return (
    <>
      <motion.button
        whileTap={{ scale: 0.96 }}
        type="button"
        onClick={() => void handleInstallClick()}
        aria-label={t.installAppBtn}
        data-platform={isIOS ? "ios" : isAndroid ? "android" : "desktop"}
        className={buttonClass}
      >
        {isIOS && !isInstallable ? (
          <Share className="w-4 h-4 shrink-0" />
        ) : (
          <Download className="w-4 h-4 shrink-0" />
        )}
        <span>{t.installAppBtn}</span>
      </motion.button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-[#D9D5CC] p-5 shadow-xl space-y-4">
            <div className="w-10 h-1.5 bg-[#D6D3CD] rounded-full mx-auto sm:hidden" />
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#ECE8DF]">
              <div className="flex items-start gap-2.5">
                <AppLogo size={40} />
                <div>
                  <h2
                    id="pwa-install-title"
                    className="text-lg font-bold text-[#141413]"
                  >
                    {t.installModalTitle}
                  </h2>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    {t.installModalSubtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label={t.closeBtn}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#F3F0E8] text-[#57534E] shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInstallable && (
              <button
                type="button"
                onClick={async () => {
                  const res = await install();
                  if (res === "accepted") setShowGuideModal(false);
                }}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>{t.installAndroidNowBtn}</span>
              </button>
            )}

            {/* Context-aware iOS section first on iOS, Android section first on Android/Desktop */}
            {isIOS ? (
              <>
                <IOSSteps t={t} highlight />
                <AndroidSteps t={t} />
              </>
            ) : (
              <>
                <AndroidSteps t={t} highlight={isAndroid || !isIOS} />
                <IOSSteps t={t} />
              </>
            )}

            <p className="text-xs font-medium text-[#166534] bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl px-3.5 py-2.5">
              {t.installOfflineReadyNote}
            </p>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full min-h-[44px] rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-sm font-bold text-[#141413] transition-colors"
            >
              {t.closeBtn}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function IOSSteps({
  t,
  highlight = false,
}: {
  t: (typeof UI_STRINGS)[RegionLanguage];
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-3.5 space-y-2.5 ${
        highlight
          ? "bg-[#FFF7ED] border-[#FDBA74]"
          : "bg-[#FAF9F5] border-[#E5E0D8]"
      }`}
    >
      <h3 className="text-sm font-bold text-[#141413] flex items-center gap-2">
        <Share className="w-4 h-4 text-[#C2410C] shrink-0" />
        <span>{t.installIosTitle}</span>
      </h3>
      <ol className="space-y-2 text-xs text-[#292524] list-decimal pl-4">
        <li className="leading-relaxed">
          <span className="inline-flex items-center gap-1 align-middle">
            {t.installIosStep1}
          </span>
        </li>
        <li className="leading-relaxed">
          <span className="inline-flex items-center gap-1">
            {t.installIosStep2}
            <PlusSquare className="w-3.5 h-3.5 text-[#C2410C] inline shrink-0" />
          </span>
        </li>
        <li className="leading-relaxed">{t.installIosStep3}</li>
      </ol>
    </div>
  );
}

function AndroidSteps({
  t,
  highlight = false,
}: {
  t: (typeof UI_STRINGS)[RegionLanguage];
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-3.5 space-y-2.5 ${
        highlight
          ? "bg-[#FFF7ED] border-[#FDBA74]"
          : "bg-[#FAF9F5] border-[#E5E0D8]"
      }`}
    >
      <h3 className="text-sm font-bold text-[#141413] flex items-center gap-2">
        <MoreVertical className="w-4 h-4 text-[#C2410C] shrink-0" />
        <span>{t.installAndroidTitle}</span>
      </h3>
      <ol className="space-y-2 text-xs text-[#292524] list-decimal pl-4">
        <li className="leading-relaxed">{t.installAndroidStep1}</li>
        <li className="leading-relaxed">{t.installAndroidStep2}</li>
      </ol>
    </div>
  );
}
