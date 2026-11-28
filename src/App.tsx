import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  BadgeIndianRupee,
  BookOpen,
  Bot,
  Calendar,
  CalendarDays,
  CalendarRange,
  Check,
  Cloud,
  FileDown,
  Gauge,
  HardDrive,
  HelpCircle,
  List,
  Mic,
  MicOff,
  PlusCircle,
  Radio,
  RotateCcw,
  Search,
  Send,
  Share2,
  Sparkles,
  Square,
  User as UserIcon,
  UserCheck,
  Volume2,
  VolumeX,
  Wallet,
  WifiOff,
  X,
} from "lucide-react";
import { auth, googleProvider } from "./firebase";
import type {
  ContractorRecord,
  ConversationMessage,
  EntryType,
  LedgerEntry,
  PendingDraft,
} from "./types/ledger";
import {
  calculateContractorSummaries,
  clearAllLedgerData,
  deleteLedgerEntry,
  findContractorCandidates,
  generateId,
  loadContractors,
  loadEntries,
  normalizeContractorDisplayName,
  saveDraftAtomically,
  updateLedgerEntry,
} from "./utils/ledgerStorage";
import {
  deleteAllFirestoreEntries,
  deleteFirestoreEntry,
  ensureUserProfile,
  isVerifiedAuthUser,
  saveDraftToFirestore,
  subscribeToUserLedger,
  syncLocalEntriesToFirestore,
  updateFirestoreEntry,
  updateUserProfileDoc,
  type UserProfileDoc,
} from "./utils/firestoreLedger";
import {
  formatRegionalDate,
  formatRegionalFullDate,
  formatRegionalMonthYear,
  formatRupees,
  getLocalDateISO,
  shiftLocalDateISO,
} from "./utils/teluguNumbers";
import {
  parseUtteranceLocal,
  type DateResolution,
  type ParsedIntentType,
  type ParsedUtterance,
} from "./utils/teluguParser";
import {
  buildDraftReadback,
  confirmDraftTransition,
  processParsedUtterance,
} from "./utils/conversationEngine";
import {
  computeWeeklyDailyBreakdown,
  computeWeeklySummary,
  getRangeMonthBounds,
  isEntryInHistoryRange,
  type HistoryRangeMode,
} from "./utils/ledgerRanges";
import {
  generateProactiveSuggestions,
  getProactiveSectionTitle,
} from "./utils/proactiveSuggestions";
import {
  loadSavedLanguage,
  REGION_LANGUAGES,
  saveLanguage,
  UI_STRINGS,
  type RegionLanguage,
} from "./utils/i18n";
import { triggerHaptic } from "./utils/haptics";
import { generateAndDownloadContractorPdf } from "./utils/pdfReport";
import { validateEntryAmount } from "./utils/wageValidation";
import { useOnlineStatus } from "./hooks/useOnlineStatus";
import { usePWAInstall } from "./hooks/usePWAInstall";
import { useVoiceController } from "./hooks/useVoiceController";
import { PendingDraftCard } from "./components/PendingDraftCard";
import { EditEntryModal } from "./components/EditEntryModal";
import { SetupGuideModal } from "./components/SetupGuideModal";
import { MonthlyLedgerView } from "./components/MonthlyLedgerView";
import { UserAccountModal } from "./components/UserAccountModal";
import { ContractorPdfModal } from "./components/ContractorPdfModal";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { QuickEntryModal } from "./components/QuickEntryModal";
import { ReceivedProgressBar } from "./components/ReceivedProgressBar";
import { AppLogo } from "./components/AppLogo";
import { MicCommandTooltip } from "./components/MicCommandTooltip";
import { SwipeableLedgerRow } from "./components/SwipeableLedgerRow";
import {
  AiAssistantPanel,
  type AssistantActionPayload,
  type AssistantMessage,
} from "./components/AiAssistantPanel";

const VALID_INTENTS = new Set<ParsedIntentType>([
  "confirm",
  "cancel",
  "replay",
  "check_balance",
  "check_history",
  "record_shift",
  "record_payment",
  "ambiguous_amount",
  "clarify_type",
  "correct_draft",
  "provide_amount",
  "provide_date",
  "select_contractor",
  "unclear",
]);

function mapAiDate(dateType?: string, explicitDateISO?: string): DateResolution {
  if (explicitDateISO && /^\d{4}-\d{2}-\d{2}$/.test(explicitDateISO)) {
    return { type: "explicit", localDate: explicitDateISO };
  }
  if (dateType === "yesterday") {
    return { type: "yesterday", localDate: shiftLocalDateISO(-1) };
  }
  if (dateType === "day_before_yesterday") {
    return { type: "day_before_yesterday", localDate: shiftLocalDateISO(-2) };
  }
  if (dateType === "unclear") {
    return { type: "unclear" };
  }
  if (dateType === "today") {
    return { type: "today", localDate: getLocalDateISO() };
  }
  return { type: "omitted", localDate: getLocalDateISO() };
}

function mapFirebaseAuthError(err: unknown, lang: RegionLanguage): string {
  const t = UI_STRINGS[lang];
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: string }).code ?? "")
      : "";
  if (code === "auth/invalid-email") return t.authErrInvalidEmail;
  if (
    code === "auth/invalid-credential" ||
    code === "auth/wrong-password" ||
    code === "auth/user-not-found"
  ) {
    return t.authErrInvalidCredential;
  }
  if (code === "auth/email-already-in-use") return t.authErrEmailInUse;
  if (code === "auth/weak-password") return t.authErrWeakPassword;
  if (code === "auth/too-many-requests") return t.authErrTooManyRequests;
  if (code === "auth/operation-not-allowed") return t.authErrOperationDisabled;
  if (code === "auth/network-request-failed") return t.authErrNetwork;
  return t.authErrGeneric;
}

export default function App() {
  const [language, setLanguage] = useState<RegionLanguage>(() =>
    loadSavedLanguage()
  );
  const t = UI_STRINGS[language];

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [authVerified, setAuthVerified] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileDoc | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showAccountModal, setShowAccountModal] = useState(false);

  const [entries, setEntries] = useState<LedgerEntry[]>(() => loadEntries());
  const [contractors, setContractors] = useState<ContractorRecord[]>(() =>
    loadContractors()
  );
  const [localEntriesCount, setLocalEntriesCount] = useState<number>(
    () => loadEntries().length
  );

  const [leftTab, setLeftTab] = useState<"voice" | "assistant">("voice");
  const [pendingDraft, setPendingDraft] = useState<PendingDraft | null>(null);
  const [pendingQueryAfterDisambig, setPendingQueryAfterDisambig] = useState<
    "check_balance" | "check_history" | null
  >(null);
  const [lastSpokenReply, setLastSpokenReply] = useState<string | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([]);
  const [selectedContractorId, setSelectedContractorId] = useState<string>("all");
  const [ledgerView, setLedgerView] = useState<"list" | "month">("list");
  const [historyRange, setHistoryRange] = useState<HistoryRangeMode>("all");
  const [showWeeklySummary, setShowWeeklySummary] = useState(false);
  const [activeMonth, setActiveMonth] = useState<string>(() =>
    getLocalDateISO().slice(0, 7)
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [textInput, setTextInput] = useState("");
  const [editingEntry, setEditingEntry] = useState<LedgerEntry | null>(null);
  const [quickEntryPreset, setQuickEntryPreset] = useState<{
    contractorName?: string;
    type?: EntryType;
    amount?: number;
  } | null>(null);
  const [copiedContractorId, setCopiedContractorId] = useState<string | null>(
    null
  );
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [dismissedInstallBanner, setDismissedInstallBanner] = useState(false);
  const [micTooltipSource, setMicTooltipSource] = useState<
    "desktop" | "mobile" | null
  >(null);

  const { isOnline, reconnectedCount } = useOnlineStatus();
  const { isInstalled: isPwaInstalled } = usePWAInstall();
  const syncedUidRef = useRef<string | null>(null);
  const savingDraftRef = useRef(false);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);
  const isCloudMode = authVerified && isVerifiedAuthUser(authUser);

  const handleLanguageChange = useCallback(
    (nextLang: RegionLanguage) => {
      setLanguage(nextLang);
      saveLanguage(nextLang);
      if (isVerifiedAuthUser(authUser)) {
        void updateUserProfileDoc(authUser.uid, {
          preferredLanguage: nextLang,
        });
      }
    },
    [authUser]
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Listen to Firebase Auth state changes
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthUid(user?.uid ?? null);
      setAuthVerified(isVerifiedAuthUser(user));
      setAuthError(null);
    });
    return () => {
      unsubAuth();
    };
  }, []);

  // Wire private owner-only Firestore ledger whenever a verified account becomes active
  useEffect(() => {
    let cancelled = false;
    let unsubLedger: (() => void) | null = null;
    const currentUser = auth.currentUser;

    if (authVerified && authUid && currentUser && currentUser.uid === authUid) {
      void (async () => {
        try {
          const profile = await ensureUserProfile(
            currentUser,
            loadSavedLanguage()
          );
          if (cancelled) return;
          setUserProfile(profile);
          if (profile.preferredLanguage) {
            setLanguage(profile.preferredLanguage);
            saveLanguage(profile.preferredLanguage);
          }

          let latestCloudContractors: ContractorRecord[] = [];
          let latestCloudEntries: LedgerEntry[] = [];
          let initialContractorsLoaded = false;
          let initialEntriesLoaded = false;

          const maybeAutoSync = async () => {
            if (
              cancelled ||
              !initialContractorsLoaded ||
              !initialEntriesLoaded ||
              syncedUidRef.current === currentUser.uid
            ) {
              return;
            }
            syncedUidRef.current = currentUser.uid;
            const localEnts = loadEntries();
            const localCtrs = loadContractors();
            setLocalEntriesCount(localEnts.length);
            if (localEnts.length > 0) {
              await syncLocalEntriesToFirestore(
                currentUser,
                localCtrs,
                localEnts,
                latestCloudContractors,
                latestCloudEntries,
                profile.preferredLanguage
              );
              clearAllLedgerData();
              setLocalEntriesCount(0);
            }
          };

          unsubLedger = subscribeToUserLedger(
            currentUser.uid,
            (cloudCtrs) => {
              if (cancelled) return;
              latestCloudContractors = cloudCtrs;
              initialContractorsLoaded = true;
              setContractors(cloudCtrs);
              void maybeAutoSync();
            },
            (cloudEnts) => {
              if (cancelled) return;
              latestCloudEntries = cloudEnts;
              initialEntriesLoaded = true;
              setEntries(cloudEnts);
              void maybeAutoSync();
            }
          );
        } catch (err) {
          if (!cancelled) {
            setAuthError(
              err instanceof Error ? err.message : "Failed to load account."
            );
          }
        }
      })();
    } else {
      syncedUidRef.current = null;
      setUserProfile(null);
      const localEnts = loadEntries();
      setContractors(loadContractors());
      setEntries(localEnts);
      setLocalEntriesCount(localEnts.length);
    }

    return () => {
      cancelled = true;
      if (unsubLedger) unsubLedger();
    };
  }, [authUid, authVerified]);

  // Automatically sync any local queued entries once connectivity returns
  useEffect(() => {
    if (reconnectedCount === 0 || !isOnline || !isVerifiedAuthUser(authUser)) {
      return;
    }
    const localEnts = loadEntries();
    if (localEnts.length === 0) return;
    const localCtrs = loadContractors();
    void (async () => {
      try {
        const synced = await syncLocalEntriesToFirestore(
          authUser,
          localCtrs,
          localEnts,
          contractors,
          entries,
          language
        );
        clearAllLedgerData();
        setLocalEntriesCount(0);
        if (synced > 0) {
          setSyncNotice(t.backOnlineSyncNotice);
        }
      } catch {
        // Keep local entries safely queued if network drops again
      }
    })();
  }, [reconnectedCount, isOnline, authUser, contractors, entries, language, t.backOnlineSyncNotice]);

  const stateRef = useRef({
    entries,
    contractors,
    pendingDraft,
    pendingQueryAfterDisambig,
    lastSpokenReply,
    language,
    authUser,
  });

  useEffect(() => {
    stateRef.current = {
      entries,
      contractors,
      pendingDraft,
      pendingQueryAfterDisambig,
      lastSpokenReply,
      language,
      authUser,
    };
  }, [
    entries,
    contractors,
    pendingDraft,
    pendingQueryAfterDisambig,
    lastSpokenReply,
    language,
    authUser,
  ]);

  const summaries = useMemo(
    () => calculateContractorSummaries(entries),
    [entries]
  );

  const overallTotals = useMemo(() => {
    let earned = 0;
    let received = 0;
    for (const s of summaries) {
      earned += s.totalEarned;
      received += s.totalReceived;
    }
    return {
      earned,
      received,
      due: earned - received,
    };
  }, [summaries]);

  const selectedContractorSummary = useMemo(() => {
    if (selectedContractorId === "all") return null;
    return (
      summaries.find((s) => s.contractorId === selectedContractorId) ?? null
    );
  }, [summaries, selectedContractorId]);

  // Filter entries by selected contractor AND search query (contractor name or date)
  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (
        selectedContractorId !== "all" &&
        e.contractorId !== selectedContractorId
      ) {
        return false;
      }
      if (!q) return true;
      const nameMatch = e.contractorName.toLowerCase().includes(q);
      const isoMatch = e.localDate.toLowerCase().includes(q);
      const formattedDate = formatRegionalFullDate(
        e.localDate,
        language
      ).toLowerCase();
      const dateLabelMatch = formattedDate.includes(q);
      return nameMatch || isoMatch || dateLabelMatch;
    });
  }, [entries, selectedContractorId, searchQuery, language]);

  // Apply quick date range filter (All / Active Month / Last 3 Months / Last 6 Months) & sort
  const chronologicalEntries = useMemo(() => {
    return filteredEntries
      .filter((e) => isEntryInHistoryRange(e, historyRange, activeMonth))
      .sort((a, b) => {
        const dateCmp = a.localDate.localeCompare(b.localDate);
        if (dateCmp !== 0) return dateCmp;
        return a.createdAt - b.createdAt;
      });
  }, [filteredEntries, historyRange, activeMonth]);

  const listRangeBounds = useMemo(() => {
    if (historyRange === "all") return null;
    return getRangeMonthBounds(
      historyRange,
      activeMonth,
      getLocalDateISO().slice(0, 7)
    );
  }, [historyRange, activeMonth]);

  const listRangeTotals = useMemo(() => {
    let earned = 0;
    let received = 0;
    let earningsCount = 0;
    let paymentCount = 0;
    for (const e of chronologicalEntries) {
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
  }, [chronologicalEntries]);

  const weeklySummary = useMemo(
    () => computeWeeklySummary(filteredEntries, getLocalDateISO()),
    [filteredEntries]
  );

  const weeklyDailyBreakdown = useMemo(
    () => computeWeeklyDailyBreakdown(filteredEntries, getLocalDateISO()),
    [filteredEntries]
  );

  const proactiveSuggestions = useMemo(
    () => generateProactiveSuggestions({ language, entries, summaries }),
    [language, entries, summaries]
  );

  const proactiveTitle = useMemo(
    () => getProactiveSectionTitle(language),
    [language]
  );

  const appendMessages = useCallback(
    (workerText: string | null, appText: string, audioUnavailableFlag = false) => {
      setMessages((prev) => {
        const next = [...prev];
        if (workerText && workerText.trim()) {
          next.push({
            id: generateId("msg"),
            role: "worker",
            text: workerText.trim(),
            timestamp: Date.now(),
          });
        }
        next.push({
          id: generateId("msg"),
          role: "app",
          text: appText,
          timestamp: Date.now() + 1,
          audioUnavailable: audioUnavailableFlag,
        });
        return next.slice(-12);
      });
    },
    []
  );

  const handleTranscriptReady = useCallback(
    async (
      rawTranscript: string
    ): Promise<{ replyText: string; expectFollowUpMic: boolean }> => {
      const snapshot = stateRef.current;
      const trimmed = rawTranscript.trim();

      let parsed: ParsedUtterance = parseUtteranceLocal(
        trimmed,
        snapshot.contractors,
        snapshot.pendingDraft
      );

      if (trimmed && !parsed.confident) {
        try {
          const res = await fetch("/api/voice/understand", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              transcript: trimmed,
              knownContractors: snapshot.contractors.map((c) => c.name),
              pendingDraft: snapshot.pendingDraft,
              todayISO: getLocalDateISO(),
              language: snapshot.language,
            }),
          });
          if (res.ok) {
            const aiData = (await res.json()) as {
              intent?: string;
              contractorName?: string;
              earnedAmount?: number;
              paidAmount?: number;
              singleAmount?: number;
              clarifiedType?: string;
              paidMentionedWithoutAmount?: boolean;
              dateType?: string;
              explicitDateISO?: string;
            };
            const intent =
              aiData.intent && VALID_INTENTS.has(aiData.intent as ParsedIntentType)
                ? (aiData.intent as ParsedIntentType)
                : "unclear";
            parsed = {
              intent,
              contractorName: aiData.contractorName || parsed.contractorName,
              earnedAmount:
                typeof aiData.earnedAmount === "number" && aiData.earnedAmount > 0
                  ? Math.round(aiData.earnedAmount)
                  : parsed.earnedAmount,
              paidAmount:
                typeof aiData.paidAmount === "number" && aiData.paidAmount >= 0
                  ? Math.round(aiData.paidAmount)
                  : parsed.paidAmount,
              singleAmount:
                typeof aiData.singleAmount === "number" && aiData.singleAmount > 0
                  ? Math.round(aiData.singleAmount)
                  : parsed.singleAmount,
              clarifiedType:
                aiData.clarifiedType === "payment" ||
                aiData.clarifiedType === "earnings"
                  ? aiData.clarifiedType
                  : parsed.clarifiedType,
              paidMentionedWithoutAmount:
                aiData.paidMentionedWithoutAmount ??
                parsed.paidMentionedWithoutAmount,
              dateInfo: mapAiDate(aiData.dateType, aiData.explicitDateISO),
              confident: true,
              rawTranscript: trimmed,
            };
          }
        } catch {
          // Proceed with local parsed result if AI endpoint is unreachable
        }
      }

      const verifiedUser = isVerifiedAuthUser(snapshot.authUser)
        ? snapshot.authUser
        : null;

      setSaveError(null);
      const outcome = processParsedUtterance(parsed, {
        ...snapshot,
        skipLocalSave: Boolean(verifiedUser),
      });

      if (verifiedUser && outcome.confirmedDraftToPersist) {
        if (savingDraftRef.current) {
          return {
            replyText: UI_STRINGS[snapshot.language].savingEntryLabel,
            expectFollowUpMic: false,
          };
        }
        savingDraftRef.current = true;
        setIsSavingDraft(true);
        try {
          const res = await saveDraftToFirestore(
            verifiedUser,
            outcome.confirmedDraftToPersist,
            snapshot.contractors,
            snapshot.entries,
            snapshot.language
          );
          if (res.savedContractorId) {
            setSelectedContractorId(res.savedContractorId);
          }
        } catch {
          const errReply = UI_STRINGS[snapshot.language].saveErrorRetry;
          setSaveError(errReply);
          setLastSpokenReply(errReply);
          appendMessages(trimmed || null, errReply);
          return {
            replyText: errReply,
            expectFollowUpMic: false,
          };
        } finally {
          savingDraftRef.current = false;
          setIsSavingDraft(false);
        }
      } else {
        setEntries(outcome.entries);
        setContractors(outcome.contractors);
        if (outcome.focusContractorId) {
          setSelectedContractorId(outcome.focusContractorId);
        }
      }

      setPendingDraft(outcome.pendingDraft);
      setPendingQueryAfterDisambig(outcome.pendingQueryAfterDisambig ?? null);
      setLastSpokenReply(outcome.lastSpokenReply);

      appendMessages(trimmed || null, outcome.replyText);

      const didSaveEntry =
        Boolean(outcome.confirmedDraftToPersist) ||
        Boolean(outcome.focusContractorId) ||
        Boolean(outcome.pendingDraft?.confirmed);
      if (didSaveEntry) {
        triggerHaptic("saved");
      } else if (parsed.intent !== "unclear") {
        triggerHaptic("command_registered");
      }

      return {
        replyText: outcome.replyText,
        expectFollowUpMic: outcome.expectFollowUpMic,
      };
    },
    [appendMessages]
  );

  const knownContractorNames = useMemo(
    () => contractors.map((c) => c.name),
    [contractors]
  );

  const handleWakeTriggered = useCallback(() => {
    setLeftTab("voice");
  }, []);

  const voice = useVoiceController({
    knownContractors: knownContractorNames,
    language,
    onWakeTriggered: handleWakeTriggered,
    onTranscriptReady: handleTranscriptReady,
  });

  const submitTypedUtterance = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      setLeftTab("voice");
      voice.clearMicError();
      voice.setNeedsTapToReply(false);
      const outcome = await handleTranscriptReady(clean);
      await voice.speakReply(outcome.replyText);
      if (outcome.expectFollowUpMic) {
        voice.setNeedsTapToReply(true);
      }
    },
    [handleTranscriptReady, voice]
  );

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = textInput.trim();
    if (!value) return;
    setTextInput("");
    await submitTypedUtterance(value);
  };

  const handleConfirmDraftButton = async () => {
    if (savingDraftRef.current) return;
    const snapshot = stateRef.current;
    const verifiedUser = isVerifiedAuthUser(snapshot.authUser)
      ? snapshot.authUser
      : null;

    setSaveError(null);
    const outcome = confirmDraftTransition({
      ...snapshot,
      skipLocalSave: Boolean(verifiedUser),
    });

    if (verifiedUser && outcome.confirmedDraftToPersist) {
      savingDraftRef.current = true;
      setIsSavingDraft(true);
      try {
        const res = await saveDraftToFirestore(
          verifiedUser,
          outcome.confirmedDraftToPersist,
          snapshot.contractors,
          snapshot.entries,
          snapshot.language
        );
        if (res.savedContractorId) {
          setSelectedContractorId(res.savedContractorId);
        }
      } catch {
        const errReply = t.saveErrorRetry;
        setSaveError(errReply);
        setLastSpokenReply(errReply);
        await voice.speakReply(errReply);
        return;
      } finally {
        savingDraftRef.current = false;
        setIsSavingDraft(false);
      }
    } else {
      setEntries(outcome.entries);
      setContractors(outcome.contractors);
      if (outcome.focusContractorId) {
        setSelectedContractorId(outcome.focusContractorId);
      }
    }

    setPendingDraft(outcome.pendingDraft);
    setLastSpokenReply(outcome.lastSpokenReply);
    appendMessages(t.confirmSaveBtn, outcome.replyText);
    voice.setNeedsTapToReply(false);
    triggerHaptic("saved");
    await voice.speakReply(outcome.replyText);
  };

  const handleAssistantAction = useCallback(
    (action: AssistantActionPayload) => {
      if (action.type === "open_month_view") {
        setLedgerView("month");
        return;
      }
      if (
        (action.type === "record_shift" || action.type === "record_payment") &&
        action.contractorName
      ) {
        const normName = normalizeContractorDisplayName(
          action.contractorName,
          language
        );
        const candidates = findContractorCandidates(normName, contractors);
        const matched = candidates.length === 1 ? candidates[0] : undefined;
        const localDate =
          action.localDate && /^\d{4}-\d{2}-\d{2}$/.test(action.localDate)
            ? action.localDate
            : getLocalDateISO();

        const earnedCheck =
          action.earnedAmount !== undefined
            ? validateEntryAmount(action.earnedAmount, "earnings")
            : null;
        const validEarned =
          earnedCheck?.valid && earnedCheck.value !== null ? earnedCheck.value : null;

        const paidCheck =
          action.paidAmount !== undefined
            ? validateEntryAmount(action.paidAmount, "payment", {
                allowZero: action.type === "record_shift",
              })
            : null;
        const validPaid =
          paidCheck?.valid && paidCheck.value !== null ? paidCheck.value : null;

        const nextDraft: PendingDraft =
          action.type === "record_payment"
            ? {
                draftId: generateId("drf"),
                kind: validPaid && validPaid > 0 ? "payment" : "needs_payment_amount",
                contractorId: matched?.id,
                contractorName: matched?.name ?? normName,
                localDate,
                earnedAmount: null,
                paidAmount: validPaid && validPaid > 0 ? validPaid : null,
                confirmed: false,
              }
            : {
                draftId: generateId("drf"),
                kind:
                  validEarned && validEarned > 0 ? "shift" : "needs_wage_amount",
                contractorId: matched?.id,
                contractorName: matched?.name ?? normName,
                localDate,
                earnedAmount: validEarned && validEarned > 0 ? validEarned : null,
                paidAmount: validPaid && validPaid > 0 ? validPaid : 0,
                confirmed: false,
              };

        setPendingDraft(nextDraft);
        setLeftTab("voice");
      }
    },
    [contractors, language]
  );

  const handleCancelDraftButton = async () => {
    const cancelledByLang: Record<RegionLanguage, string> = {
      te: "సరే, రద్దు చేశాను. నమోదు చేయలేదు.",
      hi: "ठीक है, रद्द कर दिया। दर्ज नहीं किया।",
      ta: "சரி, ரத்து செய்தேன். பதிவு செய்யவில்லை.",
      mr: "ठीक आहे, रद्द केले. नोंद केली नाही.",
      en: "Okay, cancelled. Nothing was saved.",
    };
    const reply = cancelledByLang[language];
    setPendingDraft(null);
    setPendingQueryAfterDisambig(null);
    setLastSpokenReply(reply);
    appendMessages(t.cancelBtn, reply);
    voice.setNeedsTapToReply(false);
    await voice.speakReply(reply);
  };

  const handleClarifyTypeButton = async (type: "earnings" | "payment") => {
    const phrase =
      type === "payment"
        ? `${pendingDraft?.contractorName ?? ""} paid`
        : "wage earned";
    await submitTypedUtterance(phrase);
  };

  const handleSelectContractorButton = async (name: string) => {
    await submitTypedUtterance(name);
  };

  const handleProvideAmountButton = async (amount: number) => {
    await submitTypedUtterance(String(amount));
  };

  const handleProvideDateButton = async (localDate: string) => {
    await submitTypedUtterance(localDate);
  };

  const handleManualUpdateDraft = async (patch: {
    contractorName?: string;
    earnedAmount?: number | null;
    paidAmount?: number | null;
    localDate?: string;
  }) => {
    if (!pendingDraft) return;
    const updated: PendingDraft = {
      ...pendingDraft,
      contractorName: patch.contractorName ?? pendingDraft.contractorName,
      contractorId:
        patch.contractorName &&
        patch.contractorName !== pendingDraft.contractorName
          ? undefined
          : pendingDraft.contractorId,
      earnedAmount:
        patch.earnedAmount !== undefined
          ? patch.earnedAmount
          : pendingDraft.earnedAmount,
      paidAmount:
        patch.paidAmount !== undefined
          ? patch.paidAmount
          : pendingDraft.paidAmount,
      localDate: patch.localDate ?? pendingDraft.localDate,
      dateUnclear: false,
    };
    const prefixByLang: Record<RegionLanguage, string> = {
      te: "సవరించాను.",
      hi: "सुधार दिया।",
      ta: "திருத்திவிட்டேன்.",
      mr: "दुरुस्त केले.",
      en: "Updated.",
    };
    const reply = `${prefixByLang[language]} ${buildDraftReadback(updated, language)}`;
    setPendingDraft(updated);
    setLastSpokenReply(reply);
    appendMessages(null, reply);
    triggerHaptic("command_registered");
    await voice.speakReply(reply);
  };

  const handleReplay = async () => {
    if (!lastSpokenReply) return;
    await voice.speakReply(lastSpokenReply, { force: true });
  };

  const handleSpeakWeeklySummary = async () => {
    const { earned, received, balance } = weeklySummary;
    const contractorPrefix = selectedContractorSummary
      ? `${selectedContractorSummary.contractorName} — `
      : "";
    const absBal = Math.abs(balance);
    const spokenByLang: Record<RegionLanguage, string> = {
      te: `${contractorPrefix}గత 7 రోజుల లెక్క: సంపాదించినది ${earned} రూపాయలు, అందినది ${received} రూపాయలు, ${balance >= 0 ? `రావాలి ${absBal}` : `ఎక్కువ ${absBal}`} రూపాయలు.`,
      hi: `${contractorPrefix}पिछले 7 दिनों का हिसाब: कुल कमाई ${earned} रुपये, मिले ${received} रुपये, ${balance >= 0 ? `बाक़ी ${absBal}` : `अधिक ${absBal}`} रुपये।`,
      ta: `${contractorPrefix}கடந்த 7 நாட்கள் கணக்கு: சம்பாதித்தது ${earned} ரூபாய், பெற்றது ${received} ரூபாய், ${balance >= 0 ? `வர வேண்டியது ${absBal}` : `அதிகம் ${absBal}`} ரூபாய்.`,
      mr: `${contractorPrefix}मागील 7 दिवसांचा हिशोब: कमावलेली मजुरी ${earned} रुपये, मिळालेले ${received} रुपये, ${balance >= 0 ? `येणे बाकी ${absBal}` : `जास्त ${absBal}`} रुपये.`,
      en: `${contractorPrefix}Last 7 days summary: earned ${earned} rupees, received ${received} rupees, ${balance >= 0 ? `balance due ${absBal}` : `overpaid ${absBal}`} rupees.`,
    };
    const text = spokenByLang[language];
    setLastSpokenReply(text);
    await voice.speakReply(text, { force: true });
  };

  const handleSpeakOverallSummary = async () => {
    const { earned, received, due } = overallTotals;
    const absDue = Math.abs(due);
    const spokenByLang: Record<RegionLanguage, string> = {
      te: `మొత్తం లెక్క: సంపాదించినది ${earned} రూపాయలు, అందినది ${received} రూపాయలు, ${due >= 0 ? `ఇంకా రావాలి ${absDue}` : `ఎక్కువగా వచ్చినది ${absDue}`} రూపాయలు.`,
      hi: `कुल हिसाब: कुल कमाई ${earned} रुपये, मिले ${received} रुपये, ${due >= 0 ? `बाक़ी लेना ${absDue}` : `अधिक मिला ${absDue}`} रुपये।`,
      ta: `மொத்த கணக்கு: சம்பாதித்தது ${earned} ரூபாய், பெற்றது ${received} ரூபாய், ${due >= 0 ? `வர வேண்டியது ${absDue}` : `அதிகம் ${absDue}`} ரூபாய்.`,
      mr: `एकूण हिशोब: कमावलेली मजुरी ${earned} रुपये, मिळालेले ${received} रुपये, ${due >= 0 ? `येणे बाकी ${absDue}` : `जास्त ${absDue}`} रुपये.`,
      en: `Overall balance: total earned ${earned} rupees, received ${received} rupees, ${due >= 0 ? `balance due ${absDue}` : `overpaid ${absDue}`} rupees.`,
    };
    const text = spokenByLang[language];
    setLastSpokenReply(text);
    await voice.speakReply(text, { force: true });
  };

  const handleSaveEditedEntry = async (
    entryId: string,
    patch: { amount: number; type: EntryType; localDate: string }
  ) => {
    if (isVerifiedAuthUser(authUser)) {
      await updateFirestoreEntry(authUser.uid, entryId, patch);
    } else {
      const next = updateLedgerEntry(entryId, patch);
      setEntries(next);
    }
    setEditingEntry(null);
    const updatedByLang: Record<RegionLanguage, string> = {
      te: "నమోదు చేసిన వివరం మార్చాను. కొత్త లెక్క అప్‌డేట్ అయింది.",
      hi: "दर्ज विवरण सुधार दिया। नया हिसाब अपडेट हो गया।",
      ta: "பதிவு திருத்தப்பட்டது. புதிய கணக்கு புதுப்பிக்கப்பட்டது.",
      mr: "नोंदवलेला तपशील दुरुस्त केला. नवीन हिशोब अपडेट झाला.",
      en: "Entry updated. Balances recalculated.",
    };
    const reply = updatedByLang[language];
    setLastSpokenReply(reply);
    appendMessages(null, reply);
    triggerHaptic("saved");
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (isVerifiedAuthUser(authUser)) {
      await deleteFirestoreEntry(authUser.uid, entryId);
    } else {
      const next = deleteLedgerEntry(entryId);
      setEntries(next);
    }
    setEditingEntry(null);
    const deletedByLang: Record<RegionLanguage, string> = {
      te: "ఎంట్రీ తొలగించాను. లెక్క అప్‌డేట్ అయింది.",
      hi: "एंट्री हटा दी। हिसाब अपडेट हो गया।",
      ta: "பதிவு நீக்கப்பட்டது. கணக்கு புதுப்பிக்கப்பட்டது.",
      mr: "नोंद हटवली. हिशोब अपडेट झाला.",
      en: "Entry deleted. Balances updated.",
    };
    const reply = deletedByLang[language];
    setLastSpokenReply(reply);
    appendMessages(null, reply);
    triggerHaptic("saved");
  };

  const handleResetLedger = async () => {
    if (isVerifiedAuthUser(authUser)) {
      await deleteAllFirestoreEntries(
        authUser.uid,
        entries.map((e) => e.id)
      );
    } else {
      clearAllLedgerData();
      setEntries([]);
      setContractors([]);
      setLocalEntriesCount(0);
    }
    setPendingDraft(null);
    setPendingQueryAfterDisambig(null);
    setLastSpokenReply(null);
    setMessages([]);
    setAssistantMessages([]);
    setSelectedContractorId("all");
    setSearchQuery("");
  };

  const handleSignInGoogle = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: string }).code ?? "")
          : "";
      if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        setAuthError(mapFirebaseAuthError(err, language));
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignInEmail = async (email: string, password: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err, language));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCreateAccount = async (
    name: string,
    email: string,
    password: string
  ) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      await sendEmailVerification(cred.user);
      setAuthUser(auth.currentUser);
      setAuthUid(cred.user.uid);
      setAuthVerified(isVerifiedAuthUser(cred.user));
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err, language));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSendPasswordReset = async (email: string): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email);
      return true;
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err, language));
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResendVerification = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
      return true;
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err, language));
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRefreshVerification = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await auth.currentUser.reload();
      const refreshed = auth.currentUser;
      const verified = isVerifiedAuthUser(refreshed);
      setAuthUser(refreshed);
      setAuthUid(refreshed?.uid ?? null);
      setAuthVerified(verified);
      return verified;
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err, language));
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
      setPendingDraft(null);
      setAssistantMessages([]);
      setSelectedContractorId("all");
      setShowAccountModal(false);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err, language));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUpdateProfile = async (patch: {
    displayName: string;
    preferredLanguage: RegionLanguage;
  }) => {
    if (!isVerifiedAuthUser(authUser)) return;
    await updateUserProfileDoc(authUser.uid, patch);
    setUserProfile((prev) =>
      prev
        ? {
            ...prev,
            displayName: patch.displayName,
            preferredLanguage: patch.preferredLanguage,
            updatedAt: Date.now(),
          }
        : prev
    );
    handleLanguageChange(patch.preferredLanguage);
  };

  const handleManualSyncLocal = async (): Promise<number> => {
    if (!isVerifiedAuthUser(authUser)) return 0;
    const localEnts = loadEntries();
    const localCtrs = loadContractors();
    const synced = await syncLocalEntriesToFirestore(
      authUser,
      localCtrs,
      localEnts,
      contractors,
      entries,
      language
    );
    clearAllLedgerData();
    setLocalEntriesCount(0);
    return synced;
  };

  const handleQuickEntrySave = async (draft: PendingDraft) => {
    if (savingDraftRef.current) return;
    const verifiedUser =
      authVerified && isVerifiedAuthUser(authUser) ? authUser : null;

    setSaveError(null);
    if (verifiedUser) {
      savingDraftRef.current = true;
      setIsSavingDraft(true);
      try {
        const res = await saveDraftToFirestore(
          verifiedUser,
          draft,
          contractors,
          entries,
          language
        );
        if (res.savedContractorId) {
          setSelectedContractorId(res.savedContractorId);
        }
      } catch {
        setSaveError(t.saveErrorRetry);
        return;
      } finally {
        savingDraftRef.current = false;
        setIsSavingDraft(false);
      }
    } else {
      const saved = saveDraftAtomically(draft, language);
      if (saved.saved) {
        setEntries(saved.entries);
        setContractors(saved.contractors);
        setLocalEntriesCount(saved.entries.length);
        if (saved.createdEntries[0]?.contractorId) {
          setSelectedContractorId(saved.createdEntries[0].contractorId);
        }
      }
    }

    const readback = buildDraftReadback(draft, language);
    setLastSpokenReply(readback);
    appendMessages(t.quickAddBtn, readback);
    setQuickEntryPreset(null);
    triggerHaptic("saved");
    void voice.speakReply(readback);
  };

  const handleShareContractorSummary = async (summary: {
    contractorId: string;
    contractorName: string;
    totalEarned: number;
    totalReceived: number;
    balanceDue: number;
  }) => {
    const dueLabel =
      summary.balanceDue >= 0 ? t.dueLabel : t.overpaidLabel;
    const text = [
      `${t.brandTitle} — ${summary.contractorName}`,
      `${t.earnedLabel}: ${formatRupees(summary.totalEarned)}`,
      `${t.receivedLabel}: ${formatRupees(summary.totalReceived)}`,
      `${dueLabel}: ${formatRupees(Math.abs(summary.balanceDue))}`,
    ].join("\n");

    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: `${t.brandTitle} - ${summary.contractorName}`,
          text,
        });
        triggerHaptic("command_registered");
        return;
      }
    } catch {
      // Fallback to clipboard when share dialog is dismissed or unsupported
    }

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedContractorId(summary.contractorId);
        triggerHaptic("command_registered");
        window.setTimeout(() => {
          setCopiedContractorId((curr) =>
            curr === summary.contractorId ? null : curr
          );
        }, 2500);
      }
    } catch {
      // Ignore clipboard failure
    }
  };

  const exportContractorPdf = async (
    contractorId: string,
    yearMonth: string
  ) => {
    const target = contractors.find((c) => c.id === contractorId);
    if (!target || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    setPdfNotice(null);
    try {
      const workerName =
        userProfile?.displayName || authUser?.displayName || null;
      const { fileName } = await generateAndDownloadContractorPdf({
        contractor: target,
        entries,
        yearMonth,
        language,
        workerName,
      });
      triggerHaptic("saved");
      setPdfNotice(`${t.pdfDownloadedNotice} (${fileName})`);
      setShowPdfModal(false);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleHistoryPdfClick = () => {
    if (contractors.length === 0 || isGeneratingPdf) return;
    if (selectedContractorId !== "all") {
      void exportContractorPdf(selectedContractorId, activeMonth);
      return;
    }
    if (contractors.length === 1) {
      void exportContractorPdf(contractors[0].id, activeMonth);
      return;
    }
    setShowPdfModal(true);
  };

  const clearMicLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearMicLongPress();
    };
  }, [clearMicLongPress]);

  const startMicLongPress = useCallback(
    (source: "desktop" | "mobile") => {
      clearMicLongPress();
      longPressTriggeredRef.current = false;
      longPressTimerRef.current = window.setTimeout(() => {
        longPressTriggeredRef.current = true;
        triggerHaptic("command_registered");
        setMicTooltipSource(source);
      }, 450);
    },
    [clearMicLongPress]
  );

  const handleMicPress = () => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    setMicTooltipSource(null);
    if (voice.status === "listening") {
      voice.stopAndProcess();
    } else if (voice.status === "speaking") {
      voice.stopPlayback();
      voice.startListening(false);
    } else if (voice.status === "idle") {
      voice.startListening(false);
    }
  };

  const statusLabel =
    voice.status === "listening"
      ? t.statusListening
      : voice.status === "processing"
        ? t.statusProcessing
        : voice.status === "speaking"
          ? t.statusSpeaking
          : t.statusIdle;

  const activeDraftVisible = Boolean(pendingDraft && !pendingDraft.confirmed);

  const accountDisplayLabel = authUser
    ? (userProfile?.displayName || authUser.displayName || t.accountBtn)
        .split(" ")[0]
        .slice(0, 14)
    : t.signInShort;

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#141413] pb-28 lg:pb-10">
      {/* Clean 3-zone Top Bar */}
      <header className="bg-white border-b border-[#E5E0D8]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
          <a
            href="#top"
            className="flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-[#141413] whitespace-nowrap shrink-0"
          >
            <AppLogo size={32} />
            <span>{t.brandTitle}</span>
          </a>

          <nav
            aria-label="Sections"
            className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-semibold text-[#57534E]"
          >
            <a
              href="#voice-console"
              onClick={() => setLeftTab("voice")}
              className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navVoice}
            </a>
            <a
              href="#voice-console"
              onClick={() => setLeftTab("assistant")}
              className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navAssistant}
            </a>
            <a
              href="#contractor-balances"
              className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navContractors}
            </a>
            <a
              href="#recorded-history"
              className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navHistory}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!isOnline && (
              <span
                role="status"
                aria-label={t.offlineBadge}
                className="min-h-[36px] px-2 sm:px-2.5 py-1 rounded-xl bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{t.offlineBadge}</span>
              </span>
            )}

            <PWAInstallButton language={language} variant="header" />

            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => setShowAccountModal(true)}
              aria-label={t.accountTitle}
              className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FAF9F5] border border-[#D9D5CC] hover:bg-[#EFECE4] text-xs font-bold text-[#141413] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {authUser?.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={accountDisplayLabel}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover shrink-0"
                />
              ) : isCloudMode ? (
                <UserCheck className="w-4 h-4 text-[#15803D] shrink-0" />
              ) : (
                <UserIcon className="w-4 h-4 text-[#C2410C] shrink-0" />
              )}
              <span className="hidden sm:inline">{accountDisplayLabel}</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => setShowSetupModal(true)}
              aria-label={t.setupBtn}
              className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FAF9F5] border border-[#D9D5CC] hover:bg-[#EFECE4] text-xs font-bold text-[#141413] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-[#C2410C]" />
              <span className="hidden sm:inline">{t.setupBtn}</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Offline Sync Warning Banner */}
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[#FFFBEB] border-b border-[#FDE68A] text-[#92400E]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
            <WifiOff className="w-4 h-4 text-[#D97706] shrink-0" />
            <span>{t.offlineSyncWarning}</span>
          </div>
        </div>
      )}

      {/* Reconnected Sync Confirmation Notice */}
      {syncNotice && isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[#F0FDF4] border-b border-[#BBF7D0] text-[#166534]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-2 text-xs font-semibold">
            <span>{syncNotice}</span>
            <button
              type="button"
              onClick={() => setSyncNotice(null)}
              aria-label={t.closeBtn}
              className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg hover:bg-[#DCFCE7]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Responsive Two-Column Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 lg:py-8">
        {!isPwaInstalled && !dismissedInstallBanner && (
          <div className="mb-5 bg-white border border-[#FED7AA] rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <AppLogo size={40} />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#141413] truncate">
                  {t.installModalTitle}
                </p>
                <p className="text-xs text-[#57534E] line-clamp-2">
                  {t.installModalSubtitle}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton language={language} variant="banner" />
              <button
                type="button"
                onClick={() => setDismissedInstallBanner(true)}
                aria-label={t.closeBtn}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-[#F3F0E8] text-[#57534E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Multi-Region Language Bar (English last) + Voice Entry / AI Assistant */}
          <section
            id="voice-console"
            className="lg:col-span-5 space-y-4 lg:sticky lg:top-6"
          >
            {/* Regional Languages Switcher (English intentionally placed LAST) + Mode Switcher */}
            <div className="bg-white border border-[#D9D5CC] rounded-2xl p-3 space-y-2.5 shadow-xs">
              <div
                className="grid grid-cols-3 sm:grid-cols-5 gap-1 p-1 bg-[#F3F0E8] rounded-xl"
                role="group"
                aria-label={t.languageLabel}
              >
                {REGION_LANGUAGES.map((opt) => (
                  <motion.button
                    key={opt.code}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => handleLanguageChange(opt.code)}
                    className={`min-h-[38px] px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                      language === opt.code
                        ? "bg-white text-[#C2410C] shadow-xs"
                        : "text-[#57534E] hover:text-[#141413]"
                    }`}
                  >
                    {opt.nativeLabel}
                  </motion.button>
                ))}
              </div>

              <div
                className="grid grid-cols-2 gap-1 p-1 bg-[#EAE6DC] rounded-xl"
                role="tablist"
                aria-label="Workspace mode"
              >
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  role="tab"
                  aria-selected={leftTab === "voice"}
                  onClick={() => setLeftTab("voice")}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    leftTab === "voice"
                      ? "bg-white text-[#141413] shadow-xs"
                      : "text-[#57534E] hover:text-[#141413]"
                  }`}
                >
                  <Mic className="w-4 h-4 text-[#C2410C]" />
                  <span>{t.voiceTabLabel}</span>
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  role="tab"
                  aria-selected={leftTab === "assistant"}
                  onClick={() => setLeftTab("assistant")}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    leftTab === "assistant"
                      ? "bg-white text-[#C2410C] shadow-xs"
                      : "text-[#57534E] hover:text-[#141413]"
                  }`}
                >
                  <Bot className="w-4 h-4" />
                  <span>{t.assistantTabLabel}</span>
                </motion.button>
              </div>
            </div>

            {leftTab === "assistant" ? (
              <AiAssistantPanel
                language={language}
                entries={entries}
                summaries={summaries}
                activeMonth={activeMonth}
                messages={assistantMessages}
                onMessagesChange={setAssistantMessages}
                onSpeakText={(txt) => voice.speakReply(txt, { force: true })}
                onAssistantAction={handleAssistantAction}
                onJumpToVoiceDraft={() => setLeftTab("voice")}
              />
            ) : (
              <>
                {/* Primary Voice Hero Card */}
                <div className="bg-white border border-[#D9D5CC] rounded-2xl p-5 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <h1 className="text-xl sm:text-2xl font-bold text-[#141413] text-balance">
                        {t.heroTitle}
                      </h1>
                      <p className="text-xs sm:text-sm text-[#57534E] mt-1">
                        {t.heroSubtitle}
                      </p>
                    </div>

                    {/* Auto-Speak & Voice Clarity Speed Controls */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        type="button"
                        onClick={voice.toggleAutoSpeak}
                        aria-pressed={voice.autoSpeakEnabled}
                        aria-label={
                          voice.autoSpeakEnabled
                            ? t.voiceAutoSpeakOn
                            : t.voiceAutoSpeakOff
                        }
                        className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                          voice.autoSpeakEnabled
                            ? "bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]"
                            : "bg-[#FAF9F5] border-[#D9D5CC] text-[#57534E]"
                        }`}
                      >
                        {voice.autoSpeakEnabled ? (
                          <Volume2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <VolumeX className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>
                          {voice.autoSpeakEnabled
                            ? t.voiceAutoSpeakOn
                            : t.voiceAutoSpeakOff}
                        </span>
                      </motion.button>

                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        type="button"
                        onClick={voice.toggleSpeechRate}
                        aria-pressed={voice.speechRate < 1}
                        aria-label={
                          voice.speechRate < 1
                            ? t.speechSpeedClearLabel
                            : t.speechSpeedNormalLabel
                        }
                        className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
                          voice.speechRate < 1
                            ? "bg-[#FFF7ED] border-[#FDBA74] text-[#9A3412]"
                            : "bg-[#FAF9F5] border-[#D9D5CC] text-[#57534E]"
                        }`}
                      >
                        <Gauge className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {voice.speechRate < 1
                            ? t.speechSpeedClearLabel
                            : t.speechSpeedNormalLabel}
                        </span>
                      </motion.button>
                    </div>
                  </div>

                  {/* Listening / Speaking Indicator Bar */}
                  <div
                    className={`rounded-xl px-3.5 py-2.5 border space-y-1.5 transition-colors ${
                      voice.status === "listening"
                        ? "bg-[#FFF7ED] border-[#FDBA74] text-[#9A3412]"
                        : voice.status === "speaking"
                          ? "bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]"
                          : voice.status === "processing"
                            ? "bg-[#FAF9F5] border-[#D9D5CC] text-[#44403C]"
                            : "bg-[#FAF9F5] border-[#ECE8DF] text-[#57534E]"
                    }`}
                    aria-live="polite"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {voice.status === "listening" ? (
                          <Mic className="w-4 h-4 shrink-0 text-[#C2410C]" />
                        ) : voice.status === "speaking" ? (
                          <Volume2 className="w-4 h-4 shrink-0 text-[#15803D]" />
                        ) : (
                          <Mic className="w-4 h-4 shrink-0 text-[#78716C]" />
                        )}
                        <span className="text-xs sm:text-sm font-bold truncate">
                          {statusLabel}
                        </span>
                      </div>

                      {voice.status === "listening" && (
                        <div
                          className="flex items-center gap-1 h-5 shrink-0"
                          aria-hidden="true"
                        >
                          {[0.3, 0.6, 1, 0.7, 0.4].map((mult, idx) => (
                            <span
                              key={idx}
                              className="w-1 rounded-full bg-[#C2410C] transition-transform duration-75"
                              style={{
                                height: `${Math.max(4, Math.round(18 * Math.min(1, 0.25 + voice.audioLevel * mult)))}px`,
                              }}
                            />
                          ))}
                        </div>
                      )}

                      {voice.status === "speaking" && (
                        <button
                          type="button"
                          onClick={voice.stopPlayback}
                          className="min-h-[32px] px-2.5 rounded-lg bg-white border border-[#BBF7D0] text-xs font-bold text-[#166534] shrink-0"
                        >
                          {t.stopBtn}
                        </button>
                      )}
                    </div>

                    {voice.liveTranscript && voice.status === "listening" && (
                      <p className="text-xs font-semibold text-[#141413] pl-6">
                        {t.liveHeardPrefix} “{voice.liveTranscript}”
                      </p>
                    )}
                  </div>

                  {/* Desktop Large Microphone Button + Long-Press Voice Command Overlay */}
                  <div className="hidden lg:flex flex-col items-stretch gap-2.5 py-2 relative">
                    <div className="flex items-stretch gap-2">
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        animate={
                          voice.status === "listening"
                            ? { scale: [1, 1.012, 1] }
                            : { scale: 1 }
                        }
                        transition={
                          voice.status === "listening"
                            ? { repeat: Infinity, duration: 1.4, ease: "easeInOut" }
                            : { duration: 0.15 }
                        }
                        type="button"
                        onPointerDown={() => startMicLongPress("desktop")}
                        onPointerUp={clearMicLongPress}
                        onPointerLeave={clearMicLongPress}
                        onPointerCancel={clearMicLongPress}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setMicTooltipSource("desktop");
                        }}
                        onClick={handleMicPress}
                        disabled={voice.status === "processing"}
                        aria-label={
                          voice.status === "listening"
                            ? t.micDoneSpeaking
                            : t.micTapToSpeak
                        }
                        className={`flex-1 min-h-[68px] px-6 py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-3 shadow-sm transition-colors select-none ${
                          voice.status === "listening"
                            ? "bg-[#9A3412] text-white"
                            : voice.status === "processing"
                              ? "bg-[#E7E5E4] text-[#78716C] cursor-wait"
                              : "bg-[#C2410C] hover:bg-[#9A3412] text-white"
                        }`}
                      >
                        {voice.status === "listening" ? (
                          <>
                            <Square className="w-5 h-5 fill-current" />
                            <span>{t.micDoneSpeaking}</span>
                          </>
                        ) : (
                          <>
                            <Mic className="w-6 h-6" />
                            <span>{t.micTapToSpeak}</span>
                          </>
                        )}
                      </motion.button>

                      {voice.status === "listening" && (
                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          type="button"
                          onClick={voice.cancelListening}
                          aria-label={t.micCancelBtn}
                          title={t.micCancelBtn}
                          className="min-h-[68px] px-4 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0"
                        >
                          <X className="w-4 h-4 shrink-0" />
                          <span>{t.micCancelBtn}</span>
                        </motion.button>
                      )}

                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        onClick={() =>
                          setMicTooltipSource((curr) =>
                            curr === "desktop" ? null : "desktop"
                          )
                        }
                        aria-expanded={micTooltipSource === "desktop"}
                        aria-label={t.micTooltipTitle}
                        title={t.micTooltipHint}
                        className="min-h-[68px] min-w-[54px] px-3 rounded-2xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-[#57534E] hover:text-[#141413] flex items-center justify-center transition-colors shrink-0"
                      >
                        <HelpCircle className="w-5 h-5" />
                      </motion.button>
                    </div>

                    <p className="text-[11px] text-[#78716C] text-center">
                      {t.micTooltipHint}
                    </p>

                    <MicCommandTooltip
                      open={micTooltipSource === "desktop"}
                      language={language}
                      placement="desktop"
                      onSelectExample={(phrase) =>
                        void submitTypedUtterance(phrase)
                      }
                      onClose={() => setMicTooltipSource(null)}
                    />
                  </div>

                  {/* Tap-to-reply banner if browser blocked auto-resume */}
                  {voice.needsTapToReply && voice.status === "idle" && (
                    <button
                      type="button"
                      onClick={() => voice.startListening(false)}
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#9A3412] hover:bg-[#7C2D12] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Mic className="w-4 h-4" />
                      <span>{t.tapToReply}</span>
                    </button>
                  )}

                  {/* No-Speech / Unheard Capture Helpful Banner */}
                  {voice.noSpeechNotice && !voice.micError && voice.status === "idle" && (
                    <div
                      role="status"
                      className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex items-center justify-between gap-2 text-xs font-semibold text-[#92400E]"
                    >
                      <span>{t.voiceDidntCatchNotice}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => voice.startListening(false)}
                          className="min-h-[34px] px-3 rounded-lg bg-[#D97706] text-white text-xs font-bold hover:bg-[#B45309]"
                        >
                          {t.retryBtn}
                        </button>
                        <button
                          type="button"
                          onClick={voice.clearNoSpeechNotice}
                          aria-label={t.closeBtn}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg hover:bg-[#FEF3C7]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Mic Denied / Error Recovery Card */}
                  {voice.micError && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-2.5"
                    >
                      <div className="flex items-start gap-2.5">
                        <MicOff className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
                        <p className="text-xs sm:text-sm font-semibold text-[#991B1B]">
                          {voice.micError.message}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => voice.startListening(false)}
                          className="min-h-[44px] px-4 rounded-xl bg-[#B91C1C] text-white text-xs font-bold hover:bg-[#991B1B]"
                        >
                          {t.retryBtn}
                        </button>
                        <button
                          type="button"
                          onClick={voice.clearMicError}
                          className="min-h-[44px] px-3 rounded-xl bg-white border border-[#FECACA] text-xs font-semibold text-[#7F1D1D]"
                        >
                          {t.closeBtn}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Text Input Fallback */}
                  <form onSubmit={handleTextSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder={t.typePlaceholder}
                      aria-label={t.typePlaceholder}
                      className="flex-1 min-h-[48px] px-3.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-sm text-[#141413] placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                    />
                    <button
                      type="submit"
                      aria-label={t.sendLabel}
                      className="min-h-[48px] min-w-[48px] px-4 rounded-xl bg-[#141413] hover:bg-[#292524] text-white flex items-center justify-center transition-colors shrink-0"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>

                  {/* Context-Aware Quick Voice Chips */}
                  {proactiveSuggestions.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#9A3412]">
                        <Sparkles className="w-3.5 h-3.5 text-[#C2410C] shrink-0" />
                        <span>{proactiveTitle}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {proactiveSuggestions.slice(0, 3).map((s) => (
                          <motion.button
                            key={s.id}
                            whileTap={{ scale: 0.96 }}
                            type="button"
                            onClick={() => void submitTypedUtterance(s.prompt)}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#FAF9F5] hover:bg-[#FFF7ED] border border-[#E5E0D8] hover:border-[#FDBA74] text-xs font-semibold text-[#141413] text-left transition-colors"
                          >
                            {s.label}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Hands-Free Wake Mode ("Hey Hisaab" / "OK Hisaab") */}
                  <div className="pt-3 border-t border-[#ECE8DF] space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <Radio
                          className={`w-4 h-4 shrink-0 ${
                            voice.wakeModeEnabled
                              ? "text-[#15803D]"
                              : "text-[#78716C]"
                          }`}
                        />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-[#141413] block truncate">
                            {t.wakeModeTitle}
                          </span>
                          <span className="text-[11px] text-[#57534E] block truncate">
                            {voice.wakeStatus === "waking"
                              ? t.wakeModeWakingHint
                              : voice.wakeModeEnabled
                                ? t.wakeModeStandbyHint
                                : voice.wakeStatus === "error"
                                  ? t.wakeModeErrorHint
                                  : t.wakePhraseExamples}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={voice.toggleWakeMode}
                        disabled={!voice.wakeSupported}
                        aria-pressed={voice.wakeModeEnabled}
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                          voice.wakeModeEnabled
                            ? "bg-[#15803D] border-[#15803D] text-white"
                            : "bg-[#FAF9F5] border-[#D9D5CC] text-[#141413] hover:bg-[#EFECE4] disabled:opacity-50"
                        }`}
                      >
                        {voice.wakeModeEnabled ? t.wakeModeOn : t.wakeModeOff}
                      </button>
                    </div>
                    <p className="text-[11px] text-[#78716C] leading-snug">
                      {t.wakeBrowserNote}
                    </p>
                  </div>
                </div>

                {/* Spoken / Displayed Reply Card */}
                {lastSpokenReply && (
                  <div className="bg-white border border-[#D9D5CC] rounded-2xl p-4 sm:p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span className="text-xs font-semibold text-[#57534E] block">
                          {t.appReplyLabel}
                        </span>
                        <p className="text-base sm:text-lg font-bold text-[#141413] leading-relaxed">
                          {lastSpokenReply}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleReplay}
                        aria-label={t.replayBtn}
                        className="min-h-[44px] px-3 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-xs font-bold text-[#141413] flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="w-4 h-4 text-[#C2410C]" />
                        <span>{t.replayBtn}</span>
                      </button>
                    </div>

                    {voice.audioUnavailable && (
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#B45309] pt-1 border-t border-[#ECE8DF]">
                        <VolumeX className="w-4 h-4 shrink-0" />
                        <span>{t.audioUnavailableNotice}</span>
                      </div>
                    )}

                    {messages.length > 0 && (
                      <div className="pt-2 border-t border-[#ECE8DF] space-y-1.5 max-h-36 overflow-y-auto">
                        {messages.slice(-4).map((m) => (
                          <div
                            key={m.id}
                            className={`text-xs ${
                              m.role === "worker"
                                ? "text-[#57534E]"
                                : "text-[#141413] font-semibold"
                            }`}
                          >
                            <span>
                              {m.role === "worker"
                                ? `${t.youLabel}: `
                                : `${t.appLabel}: `}
                            </span>
                            <span>{m.text}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {saveError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#991B1B]"
                  >
                    {saveError}
                  </div>
                )}

                {/* Pending Draft Card */}
                <AnimatePresence>
                  {activeDraftVisible && pendingDraft && (
                    <motion.div
                      key={pendingDraft.draftId}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.18 }}
                    >
                      <PendingDraftCard
                        draft={pendingDraft}
                        language={language}
                        isSaving={isSavingDraft}
                        onConfirm={handleConfirmDraftButton}
                        onCancel={handleCancelDraftButton}
                        onClarifyType={handleClarifyTypeButton}
                        onSelectContractor={handleSelectContractorButton}
                        onProvideAmount={handleProvideAmountButton}
                        onProvideDate={handleProvideDateButton}
                        onManualUpdateDraft={handleManualUpdateDraft}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </section>

          {/* RIGHT COLUMN: Overall Overview + Contractor Balances + Search + List/Calendar Month Ledger */}
          <section className="lg:col-span-7 space-y-6">
            {/* Overall Financial Overview */}
            <div className="bg-white border border-[#D9D5CC] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#ECE8DF]">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#141413]">
                    <Wallet className="w-4 h-4 text-[#C2410C]" />
                    <span>{t.overallSummaryLabel}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {(overallTotals.earned > 0 || overallTotals.received > 0) && (
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        type="button"
                        onClick={() => void handleSpeakOverallSummary()}
                        aria-label={t.weeklySpeakBtn}
                        className="min-h-[34px] px-2.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-xs font-bold text-[#141413] flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-[#C2410C] shrink-0" />
                        <span>{t.weeklySpeakBtn}</span>
                      </motion.button>
                    )}
                    <span className="text-xs font-semibold text-[#57534E] flex items-center gap-1.5">
                      {isCloudMode ? (
                        <>
                          <Cloud className="w-3.5 h-3.5 text-[#15803D]" />
                          <span className="hidden sm:inline">{t.cloudSyncedTag}</span>
                        </>
                      ) : (
                        <>
                          <HardDrive className="w-3.5 h-3.5 text-[#78716C]" />
                          <span className="hidden sm:inline">{t.localModeTag}</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-[#FAF9F5] border border-[#ECE8DF] rounded-xl p-3">
                  <span className="text-xs text-[#57534E] block">
                    {t.earnedLabel}
                  </span>
                  <span className="text-lg sm:text-xl font-bold font-mono-num text-[#141413] mt-0.5 block">
                    {formatRupees(overallTotals.earned)}
                  </span>
                </div>
                <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl p-3">
                  <span className="text-xs text-[#166534] block">
                    {t.receivedLabel}
                  </span>
                  <span className="text-lg sm:text-xl font-bold font-mono-num text-[#15803D] mt-0.5 block">
                    {formatRupees(overallTotals.received)}
                  </span>
                </div>
                <div className="bg-[#FAF9F5] border border-[#ECE8DF] rounded-xl p-3">
                  <span className="text-xs text-[#57534E] block">
                    {overallTotals.due >= 0 ? t.dueLabel : t.overpaidLabel}
                  </span>
                  <span
                    className={`text-lg sm:text-xl font-bold font-mono-num mt-0.5 block ${
                      overallTotals.due > 0
                        ? "text-[#B45309]"
                        : overallTotals.due === 0
                          ? "text-[#15803D]"
                          : "text-[#141413]"
                    }`}
                  >
                    {formatRupees(Math.abs(overallTotals.due))}
                  </span>
                </div>
              </div>

              {(overallTotals.earned > 0 || overallTotals.received > 0) && (
                <div className="pt-1">
                  <ReceivedProgressBar
                    earned={
                      selectedContractorSummary
                        ? selectedContractorSummary.totalEarned
                        : overallTotals.earned
                    }
                    received={
                      selectedContractorSummary
                        ? selectedContractorSummary.totalReceived
                        : overallTotals.received
                    }
                    language={language}
                    labelPrefix={selectedContractorSummary?.contractorName}
                  />
                </div>
              )}
            </div>

            {/* Contractor Balances */}
            <div id="contractor-balances" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#141413]">
                  {t.contractorsHeading}
                </h2>
                <div className="flex items-center gap-2 shrink-0">
                  {summaries.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSelectedContractorId("all")}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                        selectedContractorId === "all"
                          ? "bg-[#141413] text-white"
                          : "bg-white border border-[#D9D5CC] text-[#44403C]"
                      }`}
                    >
                      {t.allBtn} ({summaries.length})
                    </button>
                  )}
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() =>
                      setQuickEntryPreset({
                        contractorName:
                          selectedContractorId !== "all"
                            ? summaries.find(
                                (c) => c.contractorId === selectedContractorId
                              )?.contractorName
                            : undefined,
                        type: "earnings",
                      })
                    }
                    className="min-h-[38px] px-3 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <PlusCircle className="w-4 h-4 shrink-0" />
                    <span>{t.quickAddBtn}</span>
                  </motion.button>
                </div>
              </div>

              {summaries.length === 0 ? (
                <div className="bg-white border border-[#D9D5CC] rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-[#141413]">
                      {t.emptyLedgerTitle}
                    </h3>
                    <p className="text-sm text-[#57534E]">
                      {t.emptyLedgerDesc}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        submitTypedUtterance(t.exampleShiftPhrase)
                      }
                      className="min-h-[48px] text-left p-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F5] hover:bg-[#F2EDE2] transition-colors"
                    >
                      <span className="text-xs font-semibold text-[#9A3412] block">
                        {t.exampleShiftLabel}
                      </span>
                      <span className="text-sm font-semibold text-[#141413]">
                        “{t.exampleShiftPhrase}”
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        submitTypedUtterance(t.exampleMixedPhrase)
                      }
                      className="min-h-[48px] text-left p-3.5 rounded-xl border border-[#E5E0D8] bg-[#FAF9F5] hover:bg-[#F2EDE2] transition-colors"
                    >
                      <span className="text-xs font-semibold text-[#9A3412] block">
                        {t.exampleMixedLabel}
                      </span>
                      <span className="text-sm font-semibold text-[#141413]">
                        “{t.exampleMixedPhrase}”
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {summaries.map((s) => {
                    const isSelected = selectedContractorId === s.contractorId;
                    const isCopied = copiedContractorId === s.contractorId;
                    return (
                      <motion.div
                        key={s.contractorId}
                        layout
                        className={`bg-white rounded-2xl p-4 border transition-colors ${
                          isSelected
                            ? "border-[#C2410C] ring-1 ring-[#C2410C]"
                            : "border-[#D9D5CC]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#ECE8DF]">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedContractorId(
                                isSelected ? "all" : s.contractorId
                              )
                            }
                            className="text-left min-h-[40px] flex-1 min-w-0"
                          >
                            <span className="text-base font-bold text-[#141413] block truncate">
                              {s.contractorName}
                            </span>
                            <span className="text-xs text-[#57534E]">
                              {s.earningsCount} {t.workDaysSuffix} ·{" "}
                              {s.paymentCount} {t.paymentsSuffix}
                            </span>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <motion.button
                              whileTap={{ scale: 0.94 }}
                              type="button"
                              onClick={() => void handleShareContractorSummary(s)}
                              aria-label={`${s.contractorName} ${t.shareSummaryBtn}`}
                              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#FAF9F5] border border-[#E5E0D8] hover:bg-[#F2EDE2] text-[#57534E] hover:text-[#141413]"
                            >
                              {isCopied ? (
                                <Check className="w-4 h-4 text-[#15803D]" />
                              ) : (
                                <Share2 className="w-4 h-4" />
                              )}
                            </motion.button>

                            <motion.button
                              whileTap={{ scale: 0.94 }}
                              type="button"
                              onClick={() => {
                                const balanceQueryByLang: Record<
                                  RegionLanguage,
                                  string
                                > = {
                                  te: `${s.contractorName} దగ్గర ఇంకా ఎంత రావాలి?`,
                                  hi: `${s.contractorName} से अभी कितना बाकी है?`,
                                  ta: `${s.contractorName} கிட்ட இன்னும் எவ்வளவு வரணும்?`,
                                  mr: `${s.contractorName} कडून अजून किती बाकी आहे?`,
                                  en: `How much is due from ${s.contractorName}?`,
                                };
                                void submitTypedUtterance(
                                  balanceQueryByLang[language]
                                );
                              }}
                              aria-label={`${s.contractorName} balance`}
                              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#FAF9F5] border border-[#E5E0D8] hover:bg-[#F2EDE2] text-[#C2410C]"
                            >
                              <Volume2 className="w-4 h-4" />
                            </motion.button>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 pt-3 text-xs">
                          <div>
                            <span className="text-[#57534E] block">
                              {t.earnedLabel}
                            </span>
                            <span className="text-sm font-bold font-mono-num text-[#141413]">
                              {formatRupees(s.totalEarned)}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#57534E] block">
                              {t.receivedLabel}
                            </span>
                            <span className="text-sm font-bold font-mono-num text-[#15803D]">
                              {formatRupees(s.totalReceived)}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#57534E] block">
                              {s.balanceDue >= 0 ? t.dueLabel : t.overpaidLabel}
                            </span>
                            <span
                              className={`text-base font-bold font-mono-num ${
                                s.balanceDue > 0
                                  ? "text-[#B45309]"
                                  : s.balanceDue === 0
                                    ? "text-[#15803D]"
                                    : "text-[#141413]"
                              }`}
                            >
                              {formatRupees(Math.abs(s.balanceDue))}
                            </span>
                          </div>
                        </div>

                        <div className="pt-3">
                          <ReceivedProgressBar
                            earned={s.totalEarned}
                            received={s.totalReceived}
                            language={language}
                            compact
                          />
                        </div>

                        {(s.balanceDue > 0 || isCopied) && (
                          <div className="pt-3 mt-3 border-t border-[#F1EDE4] flex items-center justify-between gap-2">
                            {isCopied ? (
                              <span className="text-xs font-semibold text-[#15803D]">
                                {t.copiedSummaryNotice}
                              </span>
                            ) : (
                              <span />
                            )}
                            {s.balanceDue > 0 && (
                              <motion.button
                                whileTap={{ scale: 0.96 }}
                                type="button"
                                onClick={() =>
                                  setQuickEntryPreset({
                                    contractorName: s.contractorName,
                                    type: "payment",
                                    amount: s.balanceDue,
                                  })
                                }
                                className="min-h-[36px] px-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] hover:bg-[#DCFCE7] text-xs font-bold text-[#15803D] flex items-center gap-1.5 transition-colors whitespace-nowrap"
                              >
                                <BadgeIndianRupee className="w-3.5 h-3.5 shrink-0" />
                                <span>{t.payDueBtn}</span>
                              </motion.button>
                            )}
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* History Ledger with Search Input + Quick Range Filters + Chronological / Calendar Month View Switcher */}
            <div id="recorded-history" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#141413]">
                  {t.historyHeading}
                </h2>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Weekly Summary (Last 7 Days) Toggle */}
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    aria-pressed={showWeeklySummary}
                    onClick={() => setShowWeeklySummary((prev) => !prev)}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      showWeeklySummary
                        ? "bg-[#C2410C] border-[#C2410C] text-white shadow-xs"
                        : "bg-white border-[#D9D5CC] text-[#141413] hover:bg-[#FAF9F5]"
                    }`}
                  >
                    <CalendarDays className="w-4 h-4 shrink-0" />
                    <span>{t.weeklySummaryBtn}</span>
                  </motion.button>

                  {/* View Mode Toggle: Chronological List vs Calendar Month */}
                  <div
                    className="inline-flex items-center gap-1 p-1 bg-[#EAE6DC] rounded-xl"
                    role="tablist"
                    aria-label="Ledger view"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={ledgerView === "list"}
                      onClick={() => setLedgerView("list")}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                        ledgerView === "list"
                          ? "bg-white text-[#141413] shadow-xs"
                          : "text-[#57534E] hover:text-[#141413]"
                      }`}
                    >
                      <List className="w-4 h-4" />
                      <span>{t.viewListLabel}</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={ledgerView === "month"}
                      onClick={() => setLedgerView("month")}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                        ledgerView === "month"
                          ? "bg-white text-[#C2410C] shadow-xs"
                          : "text-[#57534E] hover:text-[#141413]"
                      }`}
                    >
                      <Calendar className="w-4 h-4" />
                      <span>{t.viewMonthLabel}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Animated Weekly Summary Card (Last 7 Days) */}
              <AnimatePresence initial={false}>
                {showWeeklySummary && (
                  <motion.section
                    key="weekly-summary-panel"
                    aria-label={t.weeklySummaryTitle}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="bg-white border border-[#FDBA74] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#ECE8DF]">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#9A3412]">
                          <CalendarDays className="w-4 h-4 shrink-0" />
                          <span>
                            {selectedContractorSummary
                              ? `${selectedContractorSummary.contractorName} · ${t.weeklySummaryTitle}`
                              : t.weeklySummaryTitle}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-[#57534E]">
                          {formatRegionalDate(weeklySummary.startDate, language, false)} –{" "}
                          {formatRegionalDate(weeklySummary.endDate, language, true)} ·{" "}
                          {weeklySummary.earningsCount} {t.workDaysSuffix} ·{" "}
                          {weeklySummary.paymentCount} {t.paymentsSuffix}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          type="button"
                          onClick={() => void handleSpeakWeeklySummary()}
                          className="min-h-[38px] px-3 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] hover:bg-[#EFECE4] text-xs font-bold text-[#141413] flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-[#C2410C] shrink-0" />
                          <span>{t.weeklySpeakBtn}</span>
                        </motion.button>

                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          type="button"
                          onClick={() => {
                            if (historyRange === "last_7_days") {
                              setHistoryRange("all");
                            } else {
                              setHistoryRange("last_7_days");
                              setLedgerView("list");
                            }
                          }}
                          className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                            historyRange === "last_7_days"
                              ? "bg-[#141413] border-[#141413] text-white"
                              : "bg-[#FFF7ED] border-[#FDBA74] text-[#9A3412] hover:bg-[#FFEDD5]"
                          }`}
                        >
                          {historyRange === "last_7_days"
                            ? t.weeklyShowAllBtn
                            : t.weeklyFilterListBtn}
                        </motion.button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-[#FAF9F5] border border-[#ECE8DF] rounded-xl p-2.5 sm:p-3">
                        <span className="text-[11px] text-[#57534E] block">
                          {t.earnedLabel}
                        </span>
                        <span className="text-base sm:text-lg font-bold font-mono-num text-[#141413]">
                          {formatRupees(weeklySummary.earned)}
                        </span>
                      </div>
                      <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl p-2.5 sm:p-3">
                        <span className="text-[11px] text-[#166534] block">
                          {t.receivedLabel}
                        </span>
                        <span className="text-base sm:text-lg font-bold font-mono-num text-[#15803D]">
                          {formatRupees(weeklySummary.received)}
                        </span>
                      </div>
                      <div className="bg-[#FAF9F5] border border-[#ECE8DF] rounded-xl p-2.5 sm:p-3">
                        <span className="text-[11px] text-[#57534E] block">
                          {weeklySummary.balance >= 0
                            ? t.dueLabel
                            : t.overpaidLabel}
                        </span>
                        <span
                          className={`text-base sm:text-lg font-bold font-mono-num ${
                            weeklySummary.balance > 0
                              ? "text-[#B45309]"
                              : weeklySummary.balance === 0
                                ? "text-[#15803D]"
                                : "text-[#141413]"
                          }`}
                        >
                          {formatRupees(Math.abs(weeklySummary.balance))}
                        </span>
                      </div>
                    </div>

                    {weeklySummary.totalEntries === 0 ? (
                      <p className="text-xs text-[#57534E] pt-0.5">
                        {t.weeklyNoEntries}
                      </p>
                    ) : (
                      <div className="space-y-3 pt-1">
                        {(() => {
                          const maxDayAmount = Math.max(
                            1,
                            ...weeklyDailyBreakdown.map((d) =>
                              Math.max(d.earned, d.received)
                            )
                          );
                          const todayISO = getLocalDateISO();
                          return (
                            <div
                              className="grid grid-cols-7 gap-1.5"
                              role="list"
                              aria-label={t.weeklySummaryTitle}
                            >
                              {weeklyDailyBreakdown.map((day) => {
                                const earnedPct =
                                  day.earned > 0
                                    ? Math.max(14, Math.round((day.earned / maxDayAmount) * 100))
                                    : 0;
                                const receivedPct =
                                  day.received > 0
                                    ? Math.max(14, Math.round((day.received / maxDayAmount) * 100))
                                    : 0;
                                const isToday = day.localDate === todayISO;
                                const dayLabel = t.weekdaysShort[day.dayOfWeek] ?? "";
                                return (
                                  <div
                                    key={day.localDate}
                                    role="listitem"
                                    title={`${formatRegionalDate(day.localDate, language, false)} · ${t.earnedLabel}: ${formatRupees(day.earned)} · ${t.receivedLabel}: ${formatRupees(day.received)}`}
                                    className={`rounded-xl p-1.5 border flex flex-col items-center gap-1 ${
                                      isToday
                                        ? "bg-[#FFF7ED] border-[#FDBA74]"
                                        : "bg-[#FAF9F5] border-[#ECE8DF]"
                                    }`}
                                  >
                                    <div className="w-full h-10 flex items-end justify-center gap-1 px-0.5">
                                      <div
                                        className="w-2 rounded-t-sm bg-[#C2410C] transition-all duration-300"
                                        style={{
                                          height: earnedPct > 0 ? `${earnedPct}%` : "2px",
                                          opacity: earnedPct > 0 ? 1 : 0.15,
                                        }}
                                      />
                                      <div
                                        className="w-2 rounded-t-sm bg-[#15803D] transition-all duration-300"
                                        style={{
                                          height: receivedPct > 0 ? `${receivedPct}%` : "2px",
                                          opacity: receivedPct > 0 ? 1 : 0.15,
                                        }}
                                      />
                                    </div>
                                    <span
                                      className={`text-[10px] leading-none ${
                                        isToday
                                          ? "font-bold text-[#9A3412]"
                                          : "font-semibold text-[#57534E]"
                                      }`}
                                    >
                                      {dayLabel}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}
                        {(weeklySummary.earned > 0 || weeklySummary.received > 0) && (
                          <ReceivedProgressBar
                            earned={weeklySummary.earned}
                            received={weeklySummary.received}
                            language={language}
                            labelPrefix={selectedContractorSummary?.contractorName}
                          />
                        )}
                      </div>
                    )}
                  </motion.section>
                )}
              </AnimatePresence>

              {/* Search Input Above the Ledger (filters by contractor name or date) */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  aria-label={t.searchPlaceholder}
                  className="w-full min-h-[46px] pl-10 pr-11 rounded-xl border border-[#D9D5CC] bg-white text-sm text-[#141413] placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label={t.clearSearchLabel}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#57534E] hover:text-[#141413] hover:bg-[#F3F0E8] absolute right-1 top-1/2 -translate-y-1/2"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Contractor Filter Tabs */}
              {summaries.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedContractorId("all")}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                      selectedContractorId === "all"
                        ? "bg-[#141413] text-white"
                        : "bg-white border border-[#D9D5CC] text-[#44403C]"
                    }`}
                  >
                    {t.allBtn}
                  </button>
                  {summaries.map((s) => (
                    <button
                      key={s.contractorId}
                      type="button"
                      onClick={() => setSelectedContractorId(s.contractorId)}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                        selectedContractorId === s.contractorId
                          ? "bg-[#C2410C] text-white"
                          : "bg-white border border-[#D9D5CC] text-[#44403C]"
                      }`}
                    >
                      {s.contractorName}
                    </button>
                  ))}
                </div>
              )}

              {/* Month Selector + Quick Range Buttons ('Last 3 Months', 'Last 6 Months') + PDF Export */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-[#D9D5CC] rounded-2xl p-2.5 sm:p-3">
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label={t.rangeSummaryLabel}
                >
                  <CalendarRange className="w-4 h-4 text-[#C2410C] shrink-0 hidden sm:block mr-0.5" />
                  {(
                    [
                      { key: "all", label: t.rangeAllLabel },
                      { key: "last_7_days", label: t.rangeLast7DaysLabel },
                      { key: "month", label: t.rangeMonthLabel },
                      { key: "last_3_months", label: t.rangeLast3MonthsLabel },
                      { key: "last_6_months", label: t.rangeLast6MonthsLabel },
                    ] as const
                  ).map((item) => (
                    <motion.button
                      key={item.key}
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => {
                        setHistoryRange(item.key);
                        if (ledgerView === "month" && item.key !== "month") {
                          setLedgerView("list");
                        }
                      }}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                        historyRange === item.key
                          ? "bg-[#C2410C] text-white"
                          : "bg-[#FAF9F5] border border-[#D9D5CC] text-[#44403C] hover:bg-[#EFECE4]"
                      }`}
                    >
                      {item.label}
                    </motion.button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <input
                    type="month"
                    value={activeMonth}
                    onChange={(e) => {
                      if (e.target.value) {
                        setActiveMonth(e.target.value);
                        if (ledgerView === "list") {
                          setHistoryRange("month");
                        }
                      }
                    }}
                    aria-label={t.pdfMonthLabel}
                    className="min-h-[40px] px-2.5 rounded-xl border border-[#D9D5CC] bg-[#FAF9F5] text-xs font-bold text-[#141413] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                  />

                  {contractors.length > 0 && (
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={handleHistoryPdfClick}
                      disabled={isGeneratingPdf}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#C2410C]/40 bg-white hover:bg-[#FFF7ED] disabled:opacity-50 text-xs font-bold text-[#9A3412] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <FileDown className="w-4 h-4 shrink-0" />
                      <span>
                        {isGeneratingPdf
                          ? t.pdfGeneratingLabel
                          : t.downloadPdfBtn}
                      </span>
                    </motion.button>
                  )}
                </div>
              </div>

              {pdfNotice && (
                <div
                  role="status"
                  className="px-3.5 py-2.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs font-semibold text-[#166534] flex items-center justify-between gap-2"
                >
                  <span>{pdfNotice}</span>
                  <button
                    type="button"
                    onClick={() => setPdfNotice(null)}
                    aria-label={t.closeBtn}
                    className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg hover:bg-[#DCFCE7] text-[#166534]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Render Monthly Calendar View OR Chronological List View */}
              {ledgerView === "month" ? (
                <MonthlyLedgerView
                  entries={filteredEntries}
                  language={language}
                  activeMonth={activeMonth}
                  onChangeMonth={setActiveMonth}
                  onEditEntry={setEditingEntry}
                  onDeleteEntry={(id) => void handleDeleteEntry(id)}
                />
              ) : (
                <>
                  {/* Filtered Range Summary Card for Last 7 Days / Active Month / Last 3 Months / Last 6 Months */}
                  {historyRange !== "all" &&
                    !(historyRange === "last_7_days" && showWeeklySummary) &&
                    (historyRange === "last_7_days" ||
                      (listRangeBounds?.startMonth && listRangeBounds?.endMonth)) && (
                    <section
                      aria-label={t.rangeSummaryLabel}
                      className="bg-white border border-[#D9D5CC] rounded-2xl p-4 shadow-xs space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#ECE8DF]">
                        <div className="text-xs font-bold text-[#9A3412]">
                          {historyRange === "last_7_days" ? (
                            <>
                              {t.weeklyLast7DaysLabel} ·{" "}
                              {formatRegionalDate(weeklySummary.startDate, language, false)} –{" "}
                              {formatRegionalDate(weeklySummary.endDate, language, true)}
                            </>
                          ) : (
                            <>
                              {t.rangeSummaryLabel} ·{" "}
                              {listRangeBounds?.startMonth === listRangeBounds?.endMonth
                                ? formatRegionalMonthYear(
                                    listRangeBounds?.startMonth ?? activeMonth,
                                    language
                                  )
                                : `${formatRegionalMonthYear(
                                    listRangeBounds?.startMonth ?? activeMonth,
                                    language
                                  )} – ${formatRegionalMonthYear(
                                    listRangeBounds?.endMonth ?? activeMonth,
                                    language
                                  )}`}
                            </>
                          )}
                        </div>
                        <div className="text-xs font-semibold text-[#57534E]">
                          {listRangeTotals.earningsCount} {t.workDaysSuffix} ·{" "}
                          {listRangeTotals.paymentCount} {t.paymentsSuffix}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-[#FAF9F5] border border-[#ECE8DF] rounded-xl p-2.5">
                          <span className="text-[11px] text-[#57534E] block">
                            {t.earnedLabel}
                          </span>
                          <span className="text-base sm:text-lg font-bold font-mono-num text-[#141413]">
                            {formatRupees(listRangeTotals.earned)}
                          </span>
                        </div>
                        <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl p-2.5">
                          <span className="text-[11px] text-[#166534] block">
                            {t.receivedLabel}
                          </span>
                          <span className="text-base sm:text-lg font-bold font-mono-num text-[#15803D]">
                            {formatRupees(listRangeTotals.received)}
                          </span>
                        </div>
                        <div className="bg-[#FAF9F5] border border-[#ECE8DF] rounded-xl p-2.5">
                          <span className="text-[11px] text-[#57534E] block">
                            {listRangeTotals.balance >= 0
                              ? t.dueLabel
                              : t.overpaidLabel}
                          </span>
                          <span
                            className={`text-base sm:text-lg font-bold font-mono-num ${
                              listRangeTotals.balance > 0
                                ? "text-[#B45309]"
                                : listRangeTotals.balance === 0
                                  ? "text-[#15803D]"
                                  : "text-[#141413]"
                            }`}
                          >
                            {formatRupees(Math.abs(listRangeTotals.balance))}
                          </span>
                        </div>
                      </div>

                      {(listRangeTotals.earned > 0 ||
                        listRangeTotals.received > 0) && (
                        <div className="pt-1">
                          <ReceivedProgressBar
                            earned={listRangeTotals.earned}
                            received={listRangeTotals.received}
                            language={language}
                            labelPrefix={selectedContractorSummary?.contractorName}
                          />
                        </div>
                      )}
                    </section>
                  )}

                  {chronologicalEntries.length === 0 ? (
                    <div className="bg-white border border-[#D9D5CC] rounded-2xl p-5 text-sm text-[#57534E]">
                      {entries.length > 0 &&
                      (searchQuery.trim() ||
                        selectedContractorId !== "all" ||
                        historyRange !== "all")
                        ? historyRange !== "all" && !searchQuery.trim()
                          ? t.noRangeResults
                          : t.noSearchResults
                        : t.emptyHistoryDesc}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-[#78716C] px-1">
                        {t.swipeHintLabel}
                      </p>
                      <div className="bg-white border border-[#D9D5CC] rounded-2xl divide-y divide-[#ECE8DF] overflow-hidden">
                        <AnimatePresence initial={false}>
                          {chronologicalEntries.map((entry) => (
                            <SwipeableLedgerRow
                              key={entry.id}
                              entry={entry}
                              language={language}
                              onEdit={setEditingEntry}
                              onDelete={(id) => void handleDeleteEntry(id)}
                            />
                          ))}
                        </AnimatePresence>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Mobile Long-Press Voice Command Overlay */}
      <MicCommandTooltip
        open={micTooltipSource === "mobile"}
        language={language}
        placement="mobile"
        onSelectExample={(phrase) => void submitTypedUtterance(phrase)}
        onClose={() => setMicTooltipSource(null)}
      />

      {/* Mobile Fixed Thumb-Zone Microphone Dock */}
      {leftTab === "voice" && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#D9D5CC] px-3 pt-2 pb-safe space-y-1.5">
          {voice.status === "listening" && voice.liveTranscript && (
            <div className="max-w-lg mx-auto px-3 py-1.5 rounded-xl bg-[#FFF7ED] border border-[#FDBA74] text-xs font-semibold text-[#141413] truncate">
              {t.liveHeardPrefix} “{voice.liveTranscript}”
            </div>
          )}
          <div className="max-w-lg mx-auto flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.93 }}
              type="button"
              onClick={() => {
                setLeftTab("assistant");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              aria-label={t.assistantTabLabel}
              className="min-h-[54px] min-w-[48px] rounded-2xl border border-[#D9D5CC] bg-[#FAF9F5] text-[#141413] flex items-center justify-center shrink-0"
            >
              <Bot className="w-5 h-5 text-[#C2410C]" />
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onPointerDown={() => startMicLongPress("mobile")}
              onPointerUp={clearMicLongPress}
              onPointerLeave={clearMicLongPress}
              onPointerCancel={clearMicLongPress}
              onContextMenu={(e) => {
                e.preventDefault();
                setMicTooltipSource("mobile");
              }}
              onClick={handleMicPress}
              disabled={voice.status === "processing"}
              aria-label={
                voice.status === "listening"
                  ? t.micDoneSpeaking
                  : t.micTapToSpeak
              }
              className={`flex-1 min-h-[54px] px-4 rounded-2xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition-colors select-none ${
                voice.status === "listening"
                  ? "bg-[#9A3412] text-white"
                  : voice.status === "processing"
                    ? "bg-[#E7E5E4] text-[#78716C]"
                    : "bg-[#C2410C] text-white"
              }`}
            >
              {voice.status === "listening" ? (
                <>
                  <Square className="w-5 h-5 fill-current shrink-0" />
                  <span className="truncate">{t.micListeningMobile}</span>
                </>
              ) : voice.status === "processing" ? (
                <span className="truncate">{t.statusProcessing}</span>
              ) : voice.status === "speaking" ? (
                <>
                  <Mic className="w-5 h-5 shrink-0" />
                  <span className="truncate">{t.micStopAndSpeak}</span>
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5 shrink-0" />
                  <span className="truncate">{t.micTapToSpeak}</span>
                </>
              )}
            </motion.button>

            {voice.status === "listening" ? (
              <motion.button
                whileTap={{ scale: 0.93 }}
                type="button"
                onClick={voice.cancelListening}
                aria-label={t.micCancelBtn}
                className="min-h-[54px] min-w-[48px] rounded-2xl border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" />
              </motion.button>
            ) : (
              <motion.button
                whileTap={{ scale: 0.93 }}
                type="button"
                onClick={() =>
                  setMicTooltipSource((curr) =>
                    curr === "mobile" ? null : "mobile"
                  )
                }
                aria-expanded={micTooltipSource === "mobile"}
                aria-label={t.micTooltipTitle}
                className="min-h-[54px] min-w-[46px] rounded-2xl border border-[#D9D5CC] bg-[#FAF9F5] text-[#57534E] flex items-center justify-center shrink-0"
              >
                <HelpCircle className="w-5 h-5" />
              </motion.button>
            )}

            {lastSpokenReply && voice.status !== "listening" && (
              <motion.button
                whileTap={{ scale: 0.93 }}
                type="button"
                onClick={handleReplay}
                aria-label={t.replayBtn}
                className="min-h-[54px] min-w-[48px] rounded-2xl border border-[#D9D5CC] bg-[#FAF9F5] text-[#141413] flex items-center justify-center shrink-0"
              >
                <RotateCcw className="w-5 h-5 text-[#C2410C]" />
              </motion.button>
            )}
          </div>
        </div>
      )}

      {/* Edit Saved Entry Modal */}
      {editingEntry && (
        <EditEntryModal
          entry={editingEntry}
          language={language}
          onSave={(id, patch) => void handleSaveEditedEntry(id, patch)}
          onDelete={(id) => void handleDeleteEntry(id)}
          onClose={() => setEditingEntry(null)}
        />
      )}

      {/* User Account & Security Modal */}
      <AnimatePresence>
        {showAccountModal && (
          <UserAccountModal
            user={authUser}
            profile={userProfile}
            language={language}
            localEntriesCount={localEntriesCount}
            authBusy={authBusy}
            authError={authError}
            onClearAuthError={() => setAuthError(null)}
            onSignInGoogle={handleSignInGoogle}
            onSignInEmail={handleSignInEmail}
            onCreateAccount={handleCreateAccount}
            onSendPasswordReset={handleSendPasswordReset}
            onResendVerification={handleResendVerification}
            onRefreshVerification={handleRefreshVerification}
            onSignOut={handleSignOut}
            onUpdateProfile={handleUpdateProfile}
            onSyncLocal={handleManualSyncLocal}
            onClose={() => setShowAccountModal(false)}
          />
        )}
      </AnimatePresence>

      {/* Quick Manual Entry / Settle Due Modal */}
      <AnimatePresence>
        {quickEntryPreset && (
          <QuickEntryModal
            language={language}
            contractors={contractors}
            summaries={summaries}
            initialContractorName={quickEntryPreset.contractorName}
            initialType={quickEntryPreset.type}
            initialAmount={quickEntryPreset.amount}
            busy={isSavingDraft}
            onSubmitEntry={handleQuickEntrySave}
            onClose={() => setQuickEntryPreset(null)}
          />
        )}
      </AnimatePresence>

      {/* Setup & Usage Guide Modal */}
      {showSetupModal && (
        <SetupGuideModal
          language={language}
          onChangeLanguage={handleLanguageChange}
          onClose={() => setShowSetupModal(false)}
          onResetLedger={() => void handleResetLedger()}
          onTryUtterance={(phrase) => void submitTypedUtterance(phrase)}
        />
      )}

      {/* Contractor Monthly Printable PDF Modal */}
      {showPdfModal && contractors.length > 0 && (
        <ContractorPdfModal
          contractors={contractors}
          entries={entries}
          language={language}
          defaultContractorId={selectedContractorId}
          defaultMonth={activeMonth}
          busy={isGeneratingPdf}
          onExport={exportContractorPdf}
          onClose={() => setShowPdfModal(false)}
        />
      )}
    </div>
    </MotionConfig>
  );
}
