import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getLanguageOption,
  UI_STRINGS,
  type RegionLanguage,
} from "../utils/i18n";
import { triggerHaptic } from "../utils/haptics";
import { stripWakePhrase } from "../utils/teluguParser";

export type VoiceStatus = "idle" | "listening" | "processing" | "speaking";
export type WakeStatus = "off" | "standby" | "waking" | "error";
export type SpeechRateOption = 1 | 0.85;

const AUTO_SPEAK_STORAGE_KEY = "hisaab_bol_auto_speak_v1";
const SPEECH_RATE_STORAGE_KEY = "hisaab_bol_speech_rate_v1";
const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

export interface MicErrorState {
  code: "denied" | "not_found" | "unsupported" | "failed";
  message: string;
}

interface UseVoiceControllerOptions {
  knownContractors: string[];
  language: RegionLanguage;
  onWakeTriggered?: () => void;
  onTranscriptReady: (transcript: string) => Promise<{
    replyText: string;
    expectFollowUpMic: boolean;
  }>;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart?: (() => void) | null;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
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
    reader.onerror = () => reject(new Error("Failed to read audio."));
    reader.readAsDataURL(blob);
  });
}

function stopMediaStream(stream: MediaStream | null) {
  if (!stream) return;
  try {
    stream.getTracks().forEach((t) => {
      try {
        t.stop();
      } catch {
        // Ignore track stop errors
      }
    });
  } catch {
    // Ignore
  }
}

export function useVoiceController({
  knownContractors,
  language,
  onWakeTriggered,
  onTranscriptReady,
}: UseVoiceControllerOptions) {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [micError, setMicError] = useState<MicErrorState | null>(null);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [needsTapToReply, setNeedsTapToReply] = useState(false);
  const [noSpeechNotice, setNoSpeechNotice] = useState(false);

  const [autoSpeakEnabled, setAutoSpeakEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(AUTO_SPEAK_STORAGE_KEY);
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });
  const [speechRate, setSpeechRate] = useState<SpeechRateOption>(() => {
    try {
      return localStorage.getItem(SPEECH_RATE_STORAGE_KEY) === "0.85"
        ? 0.85
        : 1;
    } catch {
      return 1;
    }
  });

  const [wakeModeEnabled, setWakeModeEnabled] = useState(false);
  const [wakeStatus, setWakeStatus] = useState<WakeStatus>("off");
  const wakeSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const meterCtxRef = useRef<AudioContext | null>(null);
  const playbackCtxRef = useRef<AudioContext | null>(null);
  const keepAliveCtxRef = useRef<AudioContext | null>(null);
  const keepAliveOscRef = useRef<OscillatorNode | null>(null);
  const sharedAudioElRef = useRef<HTMLAudioElement | null>(null);
  const audioElUnlockedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const statusRef = useRef<VoiceStatus>("idle");
  const discardRecordingRef = useRef(false);
  const maxTimerRef = useRef<number | null>(null);

  // Parallel Web Speech API recognition during active recording
  const activeSrRef = useRef<SpeechRecognitionLike | null>(null);
  const parallelTranscriptRef = useRef<string>("");

  // Continuous wake-word standby recognition + wake lock + lifecycle state
  const wakeModeRef = useRef(false);
  const wakeSrRef = useRef<SpeechRecognitionLike | null>(null);
  const wakeRestartTimerRef = useRef<number | null>(null);
  const wakeDebounceTimerRef = useRef<number | null>(null);
  const wakeBackoffMsRef = useRef(0);
  const wakeHandlingRef = useRef(false);
  const wakeTurnOwnedRef = useRef(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  // Stable refs for callbacks & changing inputs so effects never thrash
  const languageRef = useRef<RegionLanguage>(language);
  const autoSpeakRef = useRef<boolean>(autoSpeakEnabled);
  const speechRateRef = useRef<SpeechRateOption>(speechRate);
  const knownContractorsRef = useRef<string[]>(knownContractors);
  const onWakeTriggeredRef = useRef(onWakeTriggered);
  const onTranscriptReadyRef = useRef(onTranscriptReady);

  const setStatusSync = useCallback((next: VoiceStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    knownContractorsRef.current = knownContractors;
  }, [knownContractors]);

  useEffect(() => {
    onWakeTriggeredRef.current = onWakeTriggered;
  }, [onWakeTriggered]);

  useEffect(() => {
    onTranscriptReadyRef.current = onTranscriptReady;
  }, [onTranscriptReady]);

  useEffect(() => {
    wakeModeRef.current = wakeModeEnabled;
  }, [wakeModeEnabled]);

  useEffect(() => {
    autoSpeakRef.current = autoSpeakEnabled;
  }, [autoSpeakEnabled]);

  useEffect(() => {
    speechRateRef.current = speechRate;
  }, [speechRate]);

  const unlockAudio = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx && !playbackCtxRef.current) {
        playbackCtxRef.current = new AudioCtx();
      }
      if (playbackCtxRef.current?.state === "suspended") {
        void playbackCtxRef.current.resume().catch(() => {});
      }
      if (!sharedAudioElRef.current) {
        const el = new Audio();
        el.preload = "auto";
        sharedAudioElRef.current = el;
      }
      // Prime HTMLAudioElement synchronously inside user gesture for iOS Safari / Android Chrome
      if (!audioElUnlockedRef.current && sharedAudioElRef.current) {
        const el = sharedAudioElRef.current;
        audioElUnlockedRef.current = true;
        el.muted = true;
        el.src = SILENT_WAV_DATA_URI;
        void el
          .play()
          .then(() => {
            el.pause();
            el.muted = false;
          })
          .catch(() => {
            el.muted = false;
          });
      }
    } catch {
      // Optional unlock
    }
  }, []);

  const stopSilentKeepAlive = useCallback(() => {
    if (keepAliveOscRef.current) {
      try {
        keepAliveOscRef.current.stop();
        keepAliveOscRef.current.disconnect();
      } catch {
        // Ignore
      }
      keepAliveOscRef.current = null;
    }
    if (keepAliveCtxRef.current) {
      keepAliveCtxRef.current.close().catch(() => {});
      keepAliveCtxRef.current = null;
    }
  }, []);

  const startSilentKeepAlive = useCallback(() => {
    if (typeof window === "undefined" || keepAliveCtxRef.current) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0; // Silent keep-alive for background audio session retention
      osc.frequency.value = 180;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }
      keepAliveCtxRef.current = ctx;
      keepAliveOscRef.current = osc;
    } catch {
      // Optional keep-alive
    }
  }, []);

  const playChime = useCallback(() => {
    try {
      unlockAudio();
      const ctx = playbackCtxRef.current;
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [587.33, 880]; // D5 -> A5 warm chime
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.001, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.18);
      });
    } catch {
      // Ignore chime errors
    }
  }, [unlockAudio]);

  const stopWakeRecognition = useCallback(() => {
    if (wakeRestartTimerRef.current !== null) {
      window.clearTimeout(wakeRestartTimerRef.current);
      wakeRestartTimerRef.current = null;
    }
    if (wakeDebounceTimerRef.current !== null) {
      window.clearTimeout(wakeDebounceTimerRef.current);
      wakeDebounceTimerRef.current = null;
    }
    if (wakeSrRef.current) {
      const rec = wakeSrRef.current;
      wakeSrRef.current = null;
      rec.onstart = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // Ignore
      }
      try {
        rec.abort?.();
      } catch {
        // Ignore
      }
    }
  }, []);

  const stopParallelSr = useCallback(() => {
    if (activeSrRef.current) {
      const rec = activeSrRef.current;
      activeSrRef.current = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // Ignore
      }
    }
  }, []);

  const stopMicHardware = useCallback(
    (discard = false) => {
      discardRecordingRef.current = discard;
      if (maxTimerRef.current !== null) {
        window.clearTimeout(maxTimerRef.current);
        maxTimerRef.current = null;
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      stopParallelSr();
      if (meterCtxRef.current) {
        meterCtxRef.current.close().catch(() => {});
        meterCtxRef.current = null;
      }
      setAudioLevel(0);

      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
          return;
        } catch {
          // Fall through to force stream cleanup
        }
      }
      stopMediaStream(streamRef.current);
      streamRef.current = null;
      mediaRecorderRef.current = null;
    },
    [stopParallelSr]
  );

  const startWakeStandbyRef = useRef<() => void>(() => {});

  const scheduleWakeStandbyResume = useCallback((delayMs = 420) => {
    if (!wakeModeRef.current || wakeHandlingRef.current) return;
    if (wakeRestartTimerRef.current !== null) {
      window.clearTimeout(wakeRestartTimerRef.current);
    }
    wakeRestartTimerRef.current = window.setTimeout(() => {
      wakeRestartTimerRef.current = null;
      if (
        wakeModeRef.current &&
        !wakeHandlingRef.current &&
        statusRef.current === "idle"
      ) {
        startWakeStandbyRef.current();
      }
    }, delayMs);
  }, []);

  const finishWakeTurn = useCallback(() => {
    wakeHandlingRef.current = false;
    wakeTurnOwnedRef.current = false;
    if (wakeModeRef.current && statusRef.current === "idle") {
      setWakeStatus("standby");
      scheduleWakeStandbyResume(450);
    } else if (!wakeModeRef.current) {
      setWakeStatus("off");
    }
  }, [scheduleWakeStandbyResume]);

  const stopPlayback = useCallback(() => {
    if (sharedAudioElRef.current) {
      try {
        sharedAudioElRef.current.pause();
        sharedAudioElRef.current.removeAttribute("src");
        sharedAudioElRef.current.load();
      } catch {
        // Ignore
      }
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    if (statusRef.current === "speaking") {
      setStatusSync("idle");
      if (wakeModeRef.current && !wakeHandlingRef.current) {
        scheduleWakeStandbyResume(400);
      }
    }
  }, [scheduleWakeStandbyResume, setStatusSync]);

  const speakWithBrowserFallback = useCallback(
    (text: string): Promise<boolean> => {
      return new Promise((resolve) => {
        if (typeof window === "undefined" || !("speechSynthesis" in window)) {
          resolve(false);
          return;
        }
        const synth = window.speechSynthesis;
        const bcp47 = getLanguageOption(languageRef.current).bcp47;
        const langPrefix = languageRef.current.toLowerCase();

        const attemptSpeak = () => {
          const voices = synth.getVoices();
          const exactVoice = voices.find((v) =>
            v.lang.toLowerCase().startsWith(langPrefix)
          );
          const indianVoiceFallback =
            langPrefix === "en"
              ? voices.find((v) => v.lang.toLowerCase().includes("en"))
              : voices.find((v) => v.lang.toLowerCase().includes("in"));
          const chosenVoice = exactVoice || indianVoiceFallback;

          try {
            synth.cancel();
            const utter = new SpeechSynthesisUtterance(text);
            if (chosenVoice) {
              utter.voice = chosenVoice;
              utter.lang = chosenVoice.lang;
            } else {
              utter.lang = bcp47;
            }
            utter.rate = speechRateRef.current < 1 ? 0.84 : 0.98;

            let settled = false;
            let hasStarted = false;
            const finish = (ok: boolean) => {
              if (settled) return;
              settled = true;
              window.clearTimeout(safetyTimer);
              resolve(ok);
            };
            const safetyTimer = window.setTimeout(
              () => finish(hasStarted),
              Math.min(16000, Math.max(3500, text.length * 140))
            );

            utter.onstart = () => {
              hasStarted = true;
            };
            utter.onend = () => finish(true);
            utter.onerror = () => finish(false);
            synth.speak(utter);
          } catch {
            resolve(false);
          }
        };

        if (synth.getVoices().length > 0) {
          attemptSpeak();
          return;
        }

        let started = false;
        const onVoices = () => {
          if (started) return;
          started = true;
          synth.removeEventListener?.("voiceschanged", onVoices);
          attemptSpeak();
        };
        synth.addEventListener?.("voiceschanged", onVoices);
        window.setTimeout(() => {
          if (!started) {
            started = true;
            synth.removeEventListener?.("voiceschanged", onVoices);
            attemptSpeak();
          }
        }, 350);
      });
    },
    []
  );

  const speakReply = useCallback(
    async (
      text: string,
      options?: { force?: boolean }
    ): Promise<boolean> => {
      const clean = text.trim();
      if (!clean) return false;
      if (!autoSpeakRef.current && !options?.force) {
        if (wakeModeRef.current && !wakeHandlingRef.current) {
          scheduleWakeStandbyResume(350);
        }
        return true;
      }

      stopWakeRecognition();
      stopMicHardware(true);
      stopPlayback();
      setStatusSync("speaking");
      setAudioUnavailable(false);

      let spokeOk = false;
      const online =
        typeof navigator === "undefined" || navigator.onLine !== false;

      if (online) {
        try {
          const res = await fetch("/api/voice/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: clean, language: languageRef.current }),
          });

          if (res.ok) {
            const data = (await res.json()) as {
              audioBase64?: string;
              mimeType?: string;
            };
            if (data.audioBase64) {
              const audio = sharedAudioElRef.current ?? new Audio();
              sharedAudioElRef.current = audio;
              audio.muted = false;
              audio.playbackRate = speechRateRef.current;
              audio.src = `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`;

              spokeOk = await new Promise<boolean>((resolve) => {
                let settled = false;
                const done = (ok: boolean) => {
                  if (settled) return;
                  settled = true;
                  window.clearTimeout(audioSafetyTimer);
                  audio.onended = null;
                  audio.onerror = null;
                  resolve(ok);
                };
                const audioSafetyTimer = window.setTimeout(
                  () => done(false),
                  22000
                );
                audio.onended = () => done(true);
                audio.onerror = () => done(false);
                audio.play().catch(() => done(false));
              });
            }
          }
        } catch {
          // Fall through to browser speech synthesis
        }
      }

      if (!spokeOk) {
        spokeOk = await speakWithBrowserFallback(clean);
      }

      if (!spokeOk) {
        setAudioUnavailable(true);
      } else {
        triggerHaptic("speech_done");
      }
      setStatusSync("idle");

      if (wakeModeRef.current && !wakeHandlingRef.current) {
        scheduleWakeStandbyResume(450);
      }

      return spokeOk;
    },
    [
      scheduleWakeStandbyResume,
      setStatusSync,
      speakWithBrowserFallback,
      stopMicHardware,
      stopPlayback,
      stopWakeRecognition,
    ]
  );

  const startListening = useCallback(
    async (isAutoResume = false): Promise<boolean> => {
      const strings = UI_STRINGS[languageRef.current];
      unlockAudio();
      stopWakeRecognition();

      if (statusRef.current === "speaking") {
        stopPlayback();
      }
      if (statusRef.current === "listening") {
        stopMicHardware(false);
        return true;
      }

      setMicError(null);
      setNoSpeechNotice(false);
      setNeedsTapToReply(false);
      setLiveTranscript("");
      parallelTranscriptRef.current = "";

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setMicError({
          code: "unsupported",
          message: strings.micUnsupportedError,
        });
        if (wakeTurnOwnedRef.current) {
          finishWakeTurn();
        }
        return false;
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

        if (!isAutoResume) {
          playChime();
          triggerHaptic("command_registered");
        }

        // Parallel Web Speech API capture for live captions + instant offline/fallback transcript
        const SpeechCtor = getSpeechRecognitionCtor();
        if (SpeechCtor) {
          try {
            const rec = new SpeechCtor();
            rec.lang = getLanguageOption(languageRef.current).bcp47;
            rec.continuous = true;
            rec.interimResults = true;
            rec.maxAlternatives = 3;
            let committedFinals = "";
            rec.onresult = (event) => {
              let interim = "";
              let nextFinals = "";
              for (let i = 0; i < event.results.length; i++) {
                const res = event.results[i];
                const piece = res[0]?.transcript ?? "";
                if (res.isFinal) {
                  nextFinals += `${piece} `;
                } else {
                  interim += piece;
                }
              }
              committedFinals = nextFinals.trim();
              const combined = `${committedFinals} ${interim}`.trim();
              if (combined) {
                parallelTranscriptRef.current = combined;
                setLiveTranscript(combined);
              }
            };
            rec.onerror = () => {
              // Parallel SR optional; MediaRecorder still collects audio
            };
            rec.onend = () => {
              // Command completes when MediaRecorder stops
            };
            activeSrRef.current = rec;
            rec.start();
          } catch {
            // Optional parallel SR
          }
        }

        const mimeType = getPreferredMimeType();
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          const ctx = new AudioCtx();
          meterCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 512;
          src.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          let speechDetected = false;
          let lastSpeechAt = 0;
          let ambientSum = 0;
          let ambientCount = 0;
          const startTime = Date.now();

          const tick = () => {
            if (statusRef.current !== "listening") return;
            analyser.getByteTimeDomainData(dataArray);
            let sumSq = 0;
            for (let i = 0; i < dataArray.length; i++) {
              const v = (dataArray[i] - 128) / 128;
              sumSq += v * v;
            }
            const rms = Math.sqrt(sumSq / dataArray.length);
            setAudioLevel(Math.min(1, rms * 5.5));

            const now = Date.now();
            const elapsed = now - startTime;
            if (elapsed < 320) {
              ambientSum += rms;
              ambientCount += 1;
            } else {
              const ambientRms =
                ambientCount > 0 ? ambientSum / ambientCount : 0.014;
              const speechThreshold = Math.min(
                0.085,
                Math.max(0.022, ambientRms * 1.9)
              );
              if (rms > speechThreshold) {
                speechDetected = true;
                lastSpeechAt = now;
              } else if (
                speechDetected &&
                elapsed > 900 &&
                now - lastSpeechAt > 1450
              ) {
                stopMicHardware(false);
                return;
              }
            }
            rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
        } catch {
          // AudioContext optional; manual stop still works
        }

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = async () => {
          stopParallelSr();
          stopMediaStream(stream);
          if (streamRef.current === stream) {
            streamRef.current = null;
          }
          if (mediaRecorderRef.current === recorder) {
            mediaRecorderRef.current = null;
          }

          if (discardRecordingRef.current) {
            return;
          }

          if (!parallelTranscriptRef.current.trim()) {
            await new Promise((r) => setTimeout(r, 90));
          }

          const srTranscript = parallelTranscriptRef.current.trim();
          const blob = new Blob(chunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });

          if (blob.size < 400 && !srTranscript) {
            setStatusSync("idle");
            setLiveTranscript("");
            setNoSpeechNotice(true);
            const outcome = await onTranscriptReadyRef.current("");
            await speakReply(outcome.replyText);
            if (outcome.expectFollowUpMic) {
              setNeedsTapToReply(true);
            }
            if (wakeTurnOwnedRef.current) {
              finishWakeTurn();
            }
            return;
          }

          setStatusSync("processing");
          let transcript = "";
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
                  knownContractors: knownContractorsRef.current,
                  language: languageRef.current,
                  speechHint: srTranscript || undefined,
                }),
              });
              if (res.ok) {
                const data = (await res.json()) as { transcript?: string };
                transcript = (data.transcript ?? "").trim();
              }
            } catch {
              transcript = "";
            }
          }

          if (!transcript && srTranscript) {
            transcript = srTranscript;
          }

          setLiveTranscript("");
          if (!transcript) {
            setNoSpeechNotice(true);
          }
          const outcome = await onTranscriptReadyRef.current(transcript);
          await speakReply(outcome.replyText);

          if (outcome.expectFollowUpMic) {
            const startedFollowUp = await startListening(true);
            if (!startedFollowUp) {
              setNeedsTapToReply(true);
              if (wakeTurnOwnedRef.current) {
                finishWakeTurn();
              }
            }
          } else if (wakeTurnOwnedRef.current) {
            finishWakeTurn();
          }
        };

        setStatusSync("listening");
        recorder.start(250);

        maxTimerRef.current = window.setTimeout(() => {
          if (statusRef.current === "listening") {
            stopMicHardware(false);
          }
        }, 15000);
        return true;
      } catch (err) {
        stopMicHardware(true);
        setStatusSync("idle");
        setLiveTranscript("");
        if (wakeTurnOwnedRef.current) {
          finishWakeTurn();
        }
        if (isAutoResume) {
          setNeedsTapToReply(true);
          return false;
        }
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setMicError({
            code: "denied",
            message: strings.micDeniedError,
          });
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setMicError({
            code: "not_found",
            message: strings.micNotFoundError,
          });
        } else {
          setMicError({
            code: "failed",
            message: strings.micFailedError,
          });
        }
        return false;
      }
    },
    [
      finishWakeTurn,
      playChime,
      setStatusSync,
      speakReply,
      stopMicHardware,
      stopParallelSr,
      stopPlayback,
      stopWakeRecognition,
      unlockAudio,
    ]
  );

  const executeWakeTrigger = useCallback(
    (remainder: string) => {
      if (wakeHandlingRef.current) return;
      wakeHandlingRef.current = true;
      stopWakeRecognition();
      setWakeStatus("waking");
      onWakeTriggeredRef.current?.();
      playChime();
      triggerHaptic("wake");

      if (remainder.length >= 2) {
        // One-breath wake + command (e.g., "OK Hisaab, Ramesh 700 work")
        void (async () => {
          try {
            setStatusSync("processing");
            const outcome = await onTranscriptReadyRef.current(remainder);
            await speakReply(outcome.replyText);
            if (outcome.expectFollowUpMic && wakeModeRef.current) {
              wakeTurnOwnedRef.current = true;
              const started = await startListening(true);
              if (started) return;
            }
            finishWakeTurn();
          } catch {
            finishWakeTurn();
          }
        })();
      } else {
        // Standalone wake phrase ("OK Hisaab" / "Hey Hisaab"): greet and open primary mic cleanly
        void (async () => {
          try {
            const greeting = UI_STRINGS[languageRef.current].wakeModeGreeting;
            await speakReply(greeting);
            // Allow mic hardware a brief settle window after releasing wake SR
            await new Promise((r) => setTimeout(r, 180));
            if (wakeModeRef.current && statusRef.current === "idle") {
              wakeTurnOwnedRef.current = true;
              const started = await startListening(false);
              if (started) {
                // finishWakeTurn() will run when recorder.onstop finishes this turn
                return;
              }
            }
            finishWakeTurn();
          } catch {
            finishWakeTurn();
          }
        })();
      }
    },
    [
      finishWakeTurn,
      playChime,
      setStatusSync,
      speakReply,
      startListening,
      stopWakeRecognition,
    ]
  );

  const startWakeStandby = useCallback(() => {
    if (
      !wakeModeRef.current ||
      statusRef.current !== "idle" ||
      wakeHandlingRef.current ||
      wakeSrRef.current
    ) {
      return;
    }
    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) {
      setWakeStatus("error");
      return;
    }

    stopWakeRecognition();

    try {
      const rec = new SpeechCtor();
      rec.lang = getLanguageOption(languageRef.current).bcp47;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 3;

      rec.onstart = () => {
        wakeBackoffMsRef.current = 0;
        if (wakeModeRef.current && !wakeHandlingRef.current) {
          setWakeStatus("standby");
        }
      };

      rec.onresult = (event) => {
        if (
          !wakeModeRef.current ||
          wakeHandlingRef.current ||
          statusRef.current !== "idle"
        ) {
          return;
        }
        wakeBackoffMsRef.current = 0;

        let matchedRemainder = "";
        let foundWake = false;
        let hasFinalInChunk = false;

        const startIdx = Math.max(0, event.resultIndex - 1);
        for (let i = startIdx; i < event.results.length; i++) {
          const res = event.results[i];
          if (res.isFinal) hasFinalInChunk = true;
          for (let alt = 0; alt < res.length; alt++) {
            const candidate = (res[alt]?.transcript ?? "").trim();
            if (!candidate) continue;
            const parsed = stripWakePhrase(candidate);
            if (parsed.wakeDetected) {
              foundWake = true;
              matchedRemainder = parsed.remainder;
              break;
            }
            // Check pair across two consecutive chunks in case "OK" and "Hisaab" split across boundaries
            if (i + 1 < event.results.length) {
              const nextChunk = (event.results[i + 1]?.[0]?.transcript ?? "").trim();
              if (nextChunk) {
                const combined = `${candidate} ${nextChunk}`.trim();
                const parsedCombined = stripWakePhrase(combined);
                if (parsedCombined.wakeDetected) {
                  foundWake = true;
                  matchedRemainder = parsedCombined.remainder;
                  break;
                }
              }
            }
          }
          if (foundWake) break;
        }

        if (!foundWake) return;

        // If user already spoke a full command after wake phrase and it's final or >= 3 words, act immediately
        if (
          matchedRemainder.length >= 2 &&
          (hasFinalInChunk || matchedRemainder.split(/\s+/).length >= 3)
        ) {
          if (wakeDebounceTimerRef.current !== null) {
            window.clearTimeout(wakeDebounceTimerRef.current);
            wakeDebounceTimerRef.current = null;
          }
          executeWakeTrigger(matchedRemainder);
          return;
        }

        // Brief debounce (~450ms) so one-breath commands aren't truncated mid-sentence
        if (wakeDebounceTimerRef.current !== null) {
          window.clearTimeout(wakeDebounceTimerRef.current);
        }
        const capturedRemainder = matchedRemainder;
        wakeDebounceTimerRef.current = window.setTimeout(() => {
          wakeDebounceTimerRef.current = null;
          if (
            wakeModeRef.current &&
            !wakeHandlingRef.current &&
            statusRef.current === "idle"
          ) {
            executeWakeTrigger(capturedRemainder);
          }
        }, 450);
      };

      rec.onerror = (ev) => {
        if (!wakeModeRef.current) return;
        const code = ev?.error || "";
        if (code === "not-allowed" || code === "service-not-allowed") {
          setWakeModeEnabled(false);
          wakeModeRef.current = false;
          stopSilentKeepAlive();
          setWakeStatus("error");
          setMicError({
            code: "denied",
            message: UI_STRINGS[languageRef.current].micDeniedError,
          });
          return;
        }

        stopWakeRecognition();
        if (
          wakeModeRef.current &&
          statusRef.current === "idle" &&
          !wakeHandlingRef.current
        ) {
          if (code === "no-speech" || code === "aborted") {
            wakeBackoffMsRef.current = 0;
            scheduleWakeStandbyResume(320);
            return;
          }
          const nextDelay = Math.min(
            3500,
            Math.max(550, (wakeBackoffMsRef.current || 500) * 1.5)
          );
          wakeBackoffMsRef.current = nextDelay;
          scheduleWakeStandbyResume(nextDelay);
        }
      };

      rec.onend = () => {
        wakeSrRef.current = null;
        if (
          wakeModeRef.current &&
          statusRef.current === "idle" &&
          !wakeHandlingRef.current
        ) {
          const delay =
            typeof document !== "undefined" && document.visibilityState === "hidden"
              ? Math.min(3500, Math.max(650, wakeBackoffMsRef.current || 650))
              : 380;
          wakeBackoffMsRef.current = delay;
          scheduleWakeStandbyResume(delay);
        }
      };

      wakeSrRef.current = rec;
      rec.start();
      setWakeStatus("standby");
    } catch {
      wakeSrRef.current = null;
      if (wakeModeRef.current) {
        scheduleWakeStandbyResume(750);
      } else {
        setWakeStatus("error");
      }
    }
  }, [
    executeWakeTrigger,
    scheduleWakeStandbyResume,
    stopSilentKeepAlive,
    stopWakeRecognition,
  ]);

  useEffect(() => {
    startWakeStandbyRef.current = startWakeStandby;
  }, [startWakeStandby]);

  const startListeningRef = useRef(startListening);
  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const stopPlaybackRef = useRef(stopPlayback);
  useEffect(() => {
    stopPlaybackRef.current = stopPlayback;
  }, [stopPlayback]);

  // Stable effect: only restarts when wakeModeEnabled or language changes (never on ledger/contractor updates)
  useEffect(() => {
    let active = true;

    const enableWakeSupport = async () => {
      if (!wakeModeEnabled) {
        if (wakeLockRef.current) {
          void wakeLockRef.current.release().catch(() => {});
          wakeLockRef.current = null;
        }
        stopSilentKeepAlive();
        stopWakeRecognition();
        setWakeStatus("off");
        return;
      }

      startSilentKeepAlive();

      if (typeof navigator !== "undefined" && "wakeLock" in navigator) {
        try {
          const lock = await (
            navigator as unknown as {
              wakeLock: {
                request: (t: "screen") => Promise<{ release: () => Promise<void> }>;
              };
            }
          ).wakeLock.request("screen");
          if (active) {
            wakeLockRef.current = lock;
          } else {
            void lock.release().catch(() => {});
          }
        } catch {
          // Optional Screen Wake Lock
        }
      }

      if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: UI_STRINGS[languageRef.current].brandTitle,
            artist: UI_STRINGS[languageRef.current].wakeModeStandbyHint,
          });
          navigator.mediaSession.setActionHandler("play", () => {
            onWakeTriggeredRef.current?.();
            void startListeningRef.current(false);
          });
          navigator.mediaSession.setActionHandler("pause", () => {
            stopPlaybackRef.current();
          });
        } catch {
          // Optional MediaSession
        }
      }

      if (statusRef.current === "idle" && !wakeHandlingRef.current) {
        stopWakeRecognition();
        startWakeStandbyRef.current();
      }
    };

    void enableWakeSupport();

    const handleResumeCheck = () => {
      if (
        document.visibilityState === "visible" &&
        wakeModeRef.current &&
        statusRef.current === "idle" &&
        !wakeHandlingRef.current
      ) {
        wakeBackoffMsRef.current = 0;
        startWakeStandbyRef.current();
      }
    };

    document.addEventListener("visibilitychange", handleResumeCheck);
    window.addEventListener("focus", handleResumeCheck);

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", handleResumeCheck);
      window.removeEventListener("focus", handleResumeCheck);
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [language, stopSilentKeepAlive, stopWakeRecognition, wakeModeEnabled]);

  const toggleWakeMode = useCallback(() => {
    unlockAudio();
    if (!wakeSupported) {
      setWakeStatus("error");
      return;
    }

    const turningOn = !wakeModeRef.current;
    if (!turningOn) {
      wakeModeRef.current = false;
      wakeHandlingRef.current = false;
      wakeTurnOwnedRef.current = false;
      setWakeModeEnabled(false);
      stopWakeRecognition();
      stopSilentKeepAlive();
      setWakeStatus("off");
      return;
    }

    setMicError(null);
    wakeBackoffMsRef.current = 0;
    wakeHandlingRef.current = false;
    wakeTurnOwnedRef.current = false;
    wakeModeRef.current = true;
    setWakeModeEnabled(true);
    playChime();

    // Prime microphone permission synchronously inside user tap gesture before continuous standby
    if (
      typeof navigator !== "undefined" &&
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia
    ) {
      void navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          stopMediaStream(stream);
          if (wakeModeRef.current && statusRef.current === "idle") {
            startWakeStandbyRef.current();
          }
        })
        .catch(() => {
          wakeModeRef.current = false;
          setWakeModeEnabled(false);
          stopSilentKeepAlive();
          setWakeStatus("error");
          setMicError({
            code: "denied",
            message: UI_STRINGS[languageRef.current].micDeniedError,
          });
        });
    } else if (statusRef.current === "idle") {
      startWakeStandbyRef.current();
    }
  }, [
    playChime,
    stopSilentKeepAlive,
    stopWakeRecognition,
    unlockAudio,
    wakeSupported,
  ]);

  useEffect(() => {
    return () => {
      stopWakeRecognition();
      stopSilentKeepAlive();
      stopMicHardware(true);
      stopPlayback();
    };
  }, [stopMicHardware, stopPlayback, stopSilentKeepAlive, stopWakeRecognition]);

  const stopAndProcess = useCallback(() => {
    if (statusRef.current === "listening") {
      stopMicHardware(false);
    }
  }, [stopMicHardware]);

  const cancelListening = useCallback(() => {
    stopMicHardware(true);
    setLiveTranscript("");
    setStatusSync("idle");
    if (wakeTurnOwnedRef.current) {
      finishWakeTurn();
    } else if (wakeModeRef.current && !wakeHandlingRef.current) {
      scheduleWakeStandbyResume(400);
    }
  }, [finishWakeTurn, scheduleWakeStandbyResume, setStatusSync, stopMicHardware]);

  const clearMicError = useCallback(() => setMicError(null), []);
  const clearNoSpeechNotice = useCallback(() => setNoSpeechNotice(false), []);

  const toggleAutoSpeak = useCallback(() => {
    unlockAudio();
    setAutoSpeakEnabled((prev) => {
      const next = !prev;
      autoSpeakRef.current = next;
      try {
        localStorage.setItem(AUTO_SPEAK_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      if (!next) {
        stopPlayback();
      }
      return next;
    });
  }, [stopPlayback, unlockAudio]);

  const toggleSpeechRate = useCallback(() => {
    setSpeechRate((prev) => {
      const next: SpeechRateOption = prev === 1 ? 0.85 : 1;
      speechRateRef.current = next;
      try {
        localStorage.setItem(SPEECH_RATE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  return {
    status,
    audioLevel,
    liveTranscript,
    micError,
    noSpeechNotice,
    clearNoSpeechNotice,
    audioUnavailable,
    needsTapToReply,
    setNeedsTapToReply,
    autoSpeakEnabled,
    toggleAutoSpeak,
    speechRate,
    toggleSpeechRate,
    wakeModeEnabled,
    wakeStatus,
    wakeSupported,
    toggleWakeMode,
    startListening,
    stopAndProcess,
    cancelListening,
    speakReply,
    stopPlayback,
    clearMicError,
  };
}
