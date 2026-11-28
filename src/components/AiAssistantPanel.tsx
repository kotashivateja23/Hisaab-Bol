import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Bot,
  Mic,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { ContractorSummary, LedgerEntry } from "../types/ledger";
import {
  getLanguageOption,
  UI_STRINGS,
  type RegionLanguage,
} from "../utils/i18n";
import { generateId } from "../utils/ledgerStorage";
import {
  answerAssistantLocally,
  generateProactiveSuggestions,
  getProactiveSectionTitle,
} from "../utils/proactiveSuggestions";
import { triggerHaptic } from "../utils/haptics";
import { getLocalDateISO } from "../utils/teluguNumbers";

export interface AssistantActionPayload {
  type: "none" | "record_shift" | "record_payment" | "open_month_view";
  contractorName?: string;
  earnedAmount?: number;
  paidAmount?: number;
  localDate?: string;
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  actionApplied?: boolean;
  localFallback?: boolean;
}

interface AiAssistantPanelProps {
  language: RegionLanguage;
  entries: LedgerEntry[];
  summaries: ContractorSummary[];
  activeMonth: string;
  messages?: AssistantMessage[];
  onMessagesChange?: (
    updater: AssistantMessage[] | ((prev: AssistantMessage[]) => AssistantMessage[])
  ) => void;
  onSpeakText: (text: string) => Promise<boolean>;
  onAssistantAction?: (action: AssistantActionPayload) => void;
  onJumpToVoiceDraft?: () => void;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: {
    results: ArrayLike<{ isFinal: boolean; [index: number]: { transcript: string } }>;
  }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function getPreferredMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Audio read failed."));
    reader.readAsDataURL(blob);
  });
}

function stopStreamTracks(stream: MediaStream | null) {
  if (!stream) return;
  try {
    stream.getTracks().forEach((tr) => {
      try {
        tr.stop();
      } catch {
        // Ignore
      }
    });
  } catch {
    // Ignore
  }
}

export function AiAssistantPanel({
  language,
  entries,
  summaries,
  activeMonth,
  messages: controlledMessages,
  onMessagesChange,
  onSpeakText,
  onAssistantAction,
  onJumpToVoiceDraft,
}: AiAssistantPanelProps) {
  const t = UI_STRINGS[language];
  const [internalMessages, setInternalMessages] = useState<AssistantMessage[]>([]);
  const messages = controlledMessages ?? internalMessages;
  const setMessages = onMessagesChange ?? setInternalMessages;

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [liveSpeech, setLiveSpeech] = useState("");
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [offlineModeNotice, setOfflineModeNotice] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const srRef = useRef<SpeechRecognitionLike | null>(null);
  const maxTimerRef = useRef<number | null>(null);
  const discardRecordingRef = useRef(false);
  const parallelTextRef = useRef("");
  const chunksRef = useRef<Blob[]>([]);
  const autoSpeakRef = useRef(true);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
  }, [autoSpeak]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length, loading]);

  useEffect(() => {
    return () => {
      if (maxTimerRef.current !== null) {
        window.clearTimeout(maxTimerRef.current);
      }
      if (srRef.current) {
        try {
          srRef.current.stop();
        } catch {
          // Ignore
        }
      }
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      stopStreamTracks(streamRef.current);
      streamRef.current = null;
    };
  }, []);

  const proactiveTitle = useMemo(
    () => getProactiveSectionTitle(language),
    [language]
  );

  const proactiveSuggestions = useMemo(
    () =>
      generateProactiveSuggestions({
        language,
        entries,
        summaries,
      }),
    [language, entries, summaries]
  );

  const buildLedgerContext = () => {
    let monthEarned = 0;
    let monthReceived = 0;
    let allEarned = 0;
    let allReceived = 0;
    for (const e of entries) {
      if (e.type === "earnings") allEarned += e.amount;
      else allReceived += e.amount;
      if (e.localDate.startsWith(activeMonth)) {
        if (e.type === "earnings") monthEarned += e.amount;
        else monthReceived += e.amount;
      }
    }

    const recentEntries = [...entries]
      .sort((a, b) => b.localDate.localeCompare(a.localDate))
      .slice(0, 35)
      .map((e) => ({
        contractor: e.contractorName,
        date: e.localDate,
        type: e.type,
        amount: e.amount,
      }));

    return {
      todayISO: getLocalDateISO(),
      selectedMonth: activeMonth,
      overallSummary: {
        earned: allEarned,
        received: allReceived,
        balanceDue: allEarned - allReceived,
      },
      selectedMonthSummary: {
        earned: monthEarned,
        received: monthReceived,
        balanceDue: monthEarned - monthReceived,
      },
      contractors: summaries.map((s) => ({
        name: s.contractorName,
        totalEarned: s.totalEarned,
        totalReceived: s.totalReceived,
        balanceDue: s.balanceDue,
        shifts: s.earningsCount,
        payments: s.paymentCount,
      })),
      recentEntries,
    };
  };

  const applyAssistantOutcome = (
    reply: string,
    action: AssistantActionPayload | undefined,
    localFallback: boolean
  ) => {
    const hasAction = Boolean(action && action.type && action.type !== "none");
    setMessages((prev) => [
      ...prev,
      {
        id: generateId("asst_a"),
        role: "assistant",
        text: reply,
        actionApplied: hasAction,
        localFallback,
      },
    ]);

    if (hasAction && action && onAssistantAction) {
      onAssistantAction(action);
      triggerHaptic("command_registered");
    } else if (!autoSpeakRef.current) {
      triggerHaptic("command_registered");
    }

    if (autoSpeakRef.current) {
      void onSpeakText(reply);
    }
  };

  const askAssistant = async (question: string) => {
    const clean = question.trim();
    if (!clean || loading) return;

    setErrorMsg(null);
    const userMsg: AssistantMessage = {
      id: generateId("asst_u"),
      role: "user",
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setOfflineModeNotice(t.assistantOfflineNotice);
      const localRes = answerAssistantLocally({
        message: clean,
        language,
        entries,
        summaries,
        activeMonth,
      });
      applyAssistantOutcome(localRes.reply, localRes.action, true);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          language,
          history: messages.slice(-8).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          ledgerContext: buildLedgerContext(),
        }),
      });

      if (!res.ok) {
        if (res.status >= 500 || res.status === 429) {
          setOfflineModeNotice(t.assistantOfflineNotice);
          const localRes = answerAssistantLocally({
            message: clean,
            language,
            entries,
            summaries,
            activeMonth,
          });
          applyAssistantOutcome(localRes.reply, localRes.action, true);
          return;
        }

        setErrorMsg(t.assistantError);
        return;
      }

      setOfflineModeNotice(null);
      const data = (await res.json()) as {
        reply?: string;
        action?: AssistantActionPayload;
      };
      const reply = (data.reply ?? "").trim();
      if (!reply) {
        setErrorMsg(t.assistantError);
        return;
      }

      applyAssistantOutcome(reply, data.action, false);
    } catch {
      setOfflineModeNotice(t.assistantOfflineNotice);
      const localRes = answerAssistantLocally({
        message: clean,
        language,
        entries,
        summaries,
        activeMonth,
      });
      applyAssistantOutcome(localRes.reply, localRes.action, true);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    setInput("");
    await askAssistant(q);
  };

  const stopRecordingAndAsk = (discard = false) => {
    discardRecordingRef.current = discard;
    if (maxTimerRef.current !== null) {
      window.clearTimeout(maxTimerRef.current);
      maxTimerRef.current = null;
    }
    if (srRef.current) {
      try {
        srRef.current.stop();
      } catch {
        // Ignore
      }
      srRef.current = null;
    }
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      try {
        // Stream tracks are stopped inside recorder.onstop to preserve final audio frames
        rec.stop();
      } catch {
        stopStreamTracks(streamRef.current);
        streamRef.current = null;
      }
    } else {
      stopStreamTracks(streamRef.current);
      streamRef.current = null;
    }
    if (discard) {
      setLiveSpeech("");
    }
    setRecording(false);
  };

  const handleMicToggle = async () => {
    if (recording) {
      stopRecordingAndAsk(false);
      return;
    }

    setErrorMsg(null);
    setLiveSpeech("");
    parallelTextRef.current = "";

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setErrorMsg(t.micUnsupportedError);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;
      chunksRef.current = [];
      discardRecordingRef.current = false;
      triggerHaptic("command_registered");

      const SpeechCtor = getSpeechCtor();
      if (SpeechCtor) {
        try {
          const rec = new SpeechCtor();
          rec.lang = getLanguageOption(language).bcp47;
          rec.continuous = true;
          rec.interimResults = true;
          rec.maxAlternatives = 3;
          rec.onresult = (event) => {
            let finalPart = "";
            let interimPart = "";
            for (let i = 0; i < event.results.length; i++) {
              const r = event.results[i];
              const chunk = r[0]?.transcript ?? "";
              if (r.isFinal) finalPart += `${chunk} `;
              else interimPart += chunk;
            }
            const combined = `${finalPart.trim()} ${interimPart}`.trim();
            if (combined) {
              parallelTextRef.current = combined;
              setLiveSpeech(combined);
            }
          };
          rec.onerror = () => {};
          rec.onend = () => {};
          srRef.current = rec;
          rec.start();
        } catch {
          // Optional parallel Web Speech API
        }
      }

      const mimeType = getPreferredMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stopStreamTracks(stream);
        if (streamRef.current === stream) {
          streamRef.current = null;
        }
        if (recorderRef.current === recorder) {
          recorderRef.current = null;
        }

        if (discardRecordingRef.current) {
          setLiveSpeech("");
          return;
        }

        if (!parallelTextRef.current.trim()) {
          await new Promise((r) => setTimeout(r, 90));
        }

        const srFallback = parallelTextRef.current.trim();
        setLiveSpeech("");
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        if (blob.size < 400 && !srFallback) {
          setErrorMsg(t.voiceDidntCatchNotice);
          return;
        }

        setLoading(true);
        try {
          let spoken = "";
          const isOnlineNow =
            typeof navigator === "undefined" || navigator.onLine !== false;

          if (isOnlineNow && blob.size >= 400) {
            try {
              const audioBase64 = await blobToBase64(blob);
              const res = await fetch("/api/voice/transcribe", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  audioBase64,
                  mimeType: blob.type || "audio/webm",
                  knownContractors: summaries.map((s) => s.contractorName),
                  language,
                  speechHint: srFallback || undefined,
                }),
              });
              if (res.ok) {
                const data = (await res.json()) as { transcript?: string };
                spoken = (data.transcript ?? "").trim();
              }
            } catch {
              spoken = "";
            }
          }

          if (!spoken && srFallback) {
            spoken = srFallback;
          }

          setLoading(false);
          if (spoken) {
            await askAssistant(spoken);
          } else {
            setErrorMsg(t.voiceDidntCatchNotice);
          }
        } catch {
          setLoading(false);
          setErrorMsg(t.assistantError);
        }
      };

      recorder.start(250);
      setRecording(true);

      maxTimerRef.current = window.setTimeout(() => {
        if (recorderRef.current && recorderRef.current.state !== "inactive") {
          stopRecordingAndAsk();
        }
      }, 15000);
    } catch {
      stopStreamTracks(streamRef.current);
      streamRef.current = null;
      setRecording(false);
      setErrorMsg(t.micDeniedError);
    }
  };

  return (
    <div
      id="ai-assistant"
      className="bg-white border border-[#D9D5CC] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4"
    >
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#ECE8DF]">
        <div className="flex items-start gap-2.5 min-w-0">
          <Bot className="w-5 h-5 text-[#C2410C] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[#141413]">
              {t.assistantTitle}
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              {t.assistantSubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => setAutoSpeak((prev) => !prev)}
            aria-pressed={autoSpeak}
            aria-label={t.autoSpeakLabel}
            className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-colors ${
              autoSpeak
                ? "bg-[#FFF7ED] border-[#FDBA74] text-[#9A3412]"
                : "bg-[#FAF9F5] border-[#D9D5CC] text-[#57534E]"
            }`}
          >
            {autoSpeak ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">{t.autoSpeakLabel}</span>
          </motion.button>

          {messages.length > 0 && (
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => {
                setMessages([]);
                setErrorMsg(null);
              }}
              aria-label={t.assistantClearBtn}
              className="min-h-[38px] px-2.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-xs font-semibold text-[#57534E] flex items-center gap-1 shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </motion.button>
          )}
        </div>
      </div>

      {/* Chat Thread */}
      <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-[#ECE8DF] text-sm text-[#292524] leading-relaxed">
            {t.assistantWelcome}
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((m, idx) => {
              const isLatestAssistant =
                m.role === "assistant" && idx === messages.length - 1;
              return (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className={`rounded-2xl p-3.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#FFF7ED] border border-[#FED7AA] text-[#141413] ml-6"
                      : "bg-[#FAF9F5] border border-[#D9D5CC] text-[#141413] mr-4 space-y-2"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#57534E]">
                      {m.role === "user" ? t.youLabel : t.assistantTabLabel}
                    </span>
                    {m.role === "assistant" && (
                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        onClick={() => void onSpeakText(m.text)}
                        aria-label={t.assistantSpeakReply}
                        className="min-h-[32px] px-2.5 rounded-lg bg-white border border-[#D9D5CC] hover:bg-[#EFECE4] text-xs font-bold text-[#C2410C] flex items-center gap-1"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{t.assistantSpeakReply}</span>
                      </motion.button>
                    )}
                  </div>
                  <p className="whitespace-pre-line">{m.text}</p>
                  {m.actionApplied && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <p className="text-xs font-semibold text-[#15803D]">
                        {t.assistantActionApplied}
                      </p>
                      {onJumpToVoiceDraft && (
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          type="button"
                          onClick={onJumpToVoiceDraft}
                          className="min-h-[34px] px-3 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1"
                        >
                          <span>{t.assistantReviewDraftBtn}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </motion.button>
                      )}
                    </div>
                  )}
                  {isLatestAssistant && !loading && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {t.assistantFollowUpChips.map((chip) => (
                        <motion.button
                          key={chip}
                          whileTap={{ scale: 0.95 }}
                          type="button"
                          onClick={() => void askAssistant(chip)}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white border border-[#E5E0D8] hover:border-[#C2410C] text-[11px] font-semibold text-[#44403C] hover:text-[#141413] transition-colors"
                        >
                          {chip}
                        </motion.button>
                      ))}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}

        {recording && (
          <div className="p-3 rounded-xl bg-[#FFF7ED] border border-[#FDBA74] text-xs font-semibold text-[#9A3412]">
            {liveSpeech ? `${t.liveHeardPrefix} ${liveSpeech}` : t.statusListening}
          </div>
        )}

        {loading && (
          <div className="p-3 rounded-xl bg-[#FAF9F5] border border-[#ECE8DF] text-xs font-semibold text-[#57534E]">
            {t.statusProcessing}
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Time-of-day & Activity-Aware Proactive Suggestions */}
      <div className="space-y-2 pt-2 border-t border-[#ECE8DF]">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#9A3412]">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>{proactiveTitle}</span>
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {proactiveSuggestions.map((s) => (
            <motion.button
              key={s.id}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => void askAssistant(s.prompt)}
              disabled={loading || recording}
              className="w-full text-left min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E5E0D8] bg-[#FAF9F5] hover:bg-[#F3EFE6] disabled:opacity-50 text-xs sm:text-sm font-semibold text-[#141413] transition-colors"
            >
              {s.label}
            </motion.button>
          ))}
        </div>
      </div>

      {offlineModeNotice && (
        <div className="p-2.5 rounded-xl bg-[#FAF9F5] border border-[#D9D5CC] text-[11px] font-medium text-[#57534E]">
          {offlineModeNotice}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#991B1B]"
        >
          {errorMsg}
        </div>
      )}

      {/* Voice + Text Ask Bar */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-1">
        <motion.button
          whileTap={{ scale: 0.93 }}
          type="button"
          onClick={() => void handleMicToggle()}
          disabled={loading}
          aria-label={recording ? t.stopBtn : t.assistantListenBtn}
          className={`min-h-[48px] min-w-[48px] px-3 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
            recording
              ? "bg-[#9A3412] text-white"
              : "bg-[#FAF9F5] border border-[#D9D5CC] hover:bg-[#EFECE4] text-[#C2410C]"
          }`}
        >
          {recording ? (
            <Square className="w-4 h-4 fill-current" />
          ) : (
            <Mic className="w-5 h-5" />
          )}
        </motion.button>

        {recording && (
          <motion.button
            whileTap={{ scale: 0.93 }}
            type="button"
            onClick={() => stopRecordingAndAsk(true)}
            aria-label={t.micCancelBtn}
            className="min-h-[48px] min-w-[44px] px-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </motion.button>
        )}

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.assistantPlaceholder}
          aria-label={t.assistantPlaceholder}
          className="flex-1 min-h-[48px] px-3.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-sm text-[#141413] placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
        />

        <motion.button
          whileTap={{ scale: 0.94 }}
          type="submit"
          disabled={loading || !input.trim()}
          aria-label={t.sendLabel}
          className="min-h-[48px] min-w-[48px] px-4 rounded-xl bg-[#141413] hover:bg-[#292524] disabled:opacity-50 text-white flex items-center justify-center transition-colors shrink-0"
        >
          <Send className="w-4 h-4" />
        </motion.button>
      </form>
    </div>
  );
}
