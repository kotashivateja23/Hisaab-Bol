import { useState } from "react";
import { X, Smartphone, Mic, Volume2, RotateCcw, Globe } from "lucide-react";
import {
  REGION_LANGUAGES,
  UI_STRINGS,
  type RegionLanguage,
} from "../utils/i18n";
import { PWAInstallButton } from "./PWAInstallButton";
import { AppLogo } from "./AppLogo";

interface SetupGuideModalProps {
  language: RegionLanguage;
  onChangeLanguage: (lang: RegionLanguage) => void;
  onClose: () => void;
  onResetLedger: () => void;
  onTryUtterance: (text: string) => void;
}

export function SetupGuideModal({
  language,
  onChangeLanguage,
  onClose,
  onResetLedger,
  onTryUtterance,
}: SetupGuideModalProps) {
  const t = UI_STRINGS[language];
  const [confirmReset, setConfirmReset] = useState(false);

  const examples = [
    { label: t.exampleShiftLabel, phrase: t.exampleShiftPhrase },
    { label: t.exampleMixedLabel, phrase: t.exampleMixedPhrase },
    { label: t.examplePaymentLabel, phrase: t.examplePaymentPhrase },
    { label: t.exampleBalanceLabel, phrase: t.exampleBalancePhrase },
    { label: t.exampleHistoryLabel, phrase: t.exampleHistoryPhrase },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-guide-title"
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-[#D9D5CC] p-5 shadow-xl">
        <div className="w-10 h-1.5 bg-[#D6D3CD] rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between pb-3 border-b border-[#ECE8DF]">
          <h2
            id="setup-guide-title"
            className="text-lg font-bold text-[#141413] flex items-center gap-2.5"
          >
            <AppLogo size={28} />
            <span>{t.setupBtn}</span>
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

        <div className="pt-4 space-y-5 text-sm text-[#292524]">
          {/* Language Picker */}
          <section className="space-y-2">
            <h3 className="font-bold text-[#141413] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#C2410C]" />
              <span>{t.languageLabel}</span>
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {REGION_LANGUAGES.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onChangeLanguage(opt.code)}
                  className={`min-h-[46px] px-3 py-2 rounded-xl border text-left transition-colors ${
                    language === opt.code
                      ? "bg-[#C2410C] border-[#C2410C] text-white"
                      : "bg-[#FAF9F5] border-[#D9D5CC] text-[#141413] hover:bg-[#F2EDE2]"
                  }`}
                >
                  <span className="font-bold block text-sm">
                    {opt.nativeLabel}
                  </span>
                  <span
                    className={`text-[11px] block ${
                      language === opt.code
                        ? "text-white/85"
                        : "text-[#57534E]"
                    }`}
                  >
                    {opt.regionLabel}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-2.5 bg-[#FFF7ED] border border-[#FED7AA] rounded-2xl p-4">
            <h3 className="font-bold text-[#141413] flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#C2410C]" />
              <span>{t.installModalTitle}</span>
            </h3>
            <p className="text-xs text-[#44403C]">
              {t.installModalSubtitle}
            </p>
            <PWAInstallButton language={language} variant="card" />
            <ul className="space-y-1 text-xs text-[#44403C] list-disc pl-4 pt-1">
              <li>
                <strong>Android (Chrome):</strong> {t.installAndroidStep2}
              </li>
              <li>
                <strong>iPhone / iPad (Safari):</strong> {t.installIosStep1} {t.installIosStep2}
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-[#141413] flex items-center gap-2">
              <Mic className="w-4 h-4 text-[#C2410C]" />
              <span>Voice &amp; Audio Behavior</span>
            </h3>
            <p className="text-[#44403C]">
              Supports Telugu (Telangana), Hindi, Tamil, Marathi, and English
              (including mixed English numbers). Microphone recognition pauses
              automatically while spoken replies play back.
            </p>
            <p className="text-[#44403C] flex items-start gap-2">
              <Volume2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
              <span>
                If site noise is loud or audio is unavailable, replies appear in
                text with manual typing and confirmation buttons.
              </span>
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-bold text-[#141413]">
              Try Voice Phrases (Tap to test)
            </h3>
            <div className="space-y-2">
              {examples.map((ex) => (
                <button
                  key={ex.phrase}
                  type="button"
                  onClick={() => {
                    onTryUtterance(ex.phrase);
                    onClose();
                  }}
                  className="w-full text-left p-3 rounded-xl border border-[#E5E0D8] bg-[#FAF9F5] hover:bg-[#F2EDE2] transition-colors"
                >
                  <span className="text-xs font-semibold text-[#9A3412] block">
                    {ex.label}
                  </span>
                  <span className="text-sm font-semibold text-[#141413]">
                    “{ex.phrase}”
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="pt-3 border-t border-[#ECE8DF]">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] font-bold text-sm hover:bg-[#FEE2E2] transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset All Ledger Data</span>
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-2">
                <p className="text-xs font-bold text-[#991B1B]">
                  {t.deleteConfirmPrompt}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetLedger();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="flex-1 min-h-[44px] rounded-xl bg-[#B91C1C] text-white text-xs font-bold"
                  >
                    {t.deleteConfirmYes}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[44px] px-4 rounded-xl bg-white border border-[#D9D5CC] text-xs font-semibold text-[#44403C]"
                  >
                    {t.cancelBtn}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
