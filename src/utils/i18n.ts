export type RegionLanguage = "te" | "hi" | "ta" | "mr" | "en";

export interface LanguageOption {
  code: RegionLanguage;
  nativeLabel: string;
  regionLabel: string;
  bcp47: string;
  ttsStyle: string;
  geminiName: string;
}

// Regional Indian languages first, English added last as requested
export const REGION_LANGUAGES: LanguageOption[] = [
  {
    code: "te",
    nativeLabel: "తెలుగు",
    regionLabel: "తెలంగాణ / AP",
    bcp47: "te-IN",
    ttsStyle:
      "Clear, warm, natural conversational Telugu voice, easy to understand outdoors.",
    geminiName: "Telugu (Telangana)",
  },
  {
    code: "hi",
    nativeLabel: "हिन्दी",
    regionLabel: "हिन्दी बेल्ट",
    bcp47: "hi-IN",
    ttsStyle:
      "Clear, warm, natural everyday conversational Hindi voice, easy to understand outdoors.",
    geminiName: "Hindi",
  },
  {
    code: "ta",
    nativeLabel: "தமிழ்",
    regionLabel: "தமிழ்நாடு",
    bcp47: "ta-IN",
    ttsStyle:
      "Clear, warm, natural everyday conversational Tamil voice, easy to understand outdoors.",
    geminiName: "Tamil",
  },
  {
    code: "mr",
    nativeLabel: "मराठी",
    regionLabel: "महाराष्ट्र",
    bcp47: "mr-IN",
    ttsStyle:
      "Clear, warm, natural everyday conversational Marathi voice, easy to understand outdoors.",
    geminiName: "Marathi",
  },
  {
    code: "en",
    nativeLabel: "English",
    regionLabel: "All Regions",
    bcp47: "en-IN",
    ttsStyle:
      "Clear, warm, natural Indian English voice, easy to understand outdoors.",
    geminiName: "English (India)",
  },
];

const LANG_STORAGE_KEY = "hisaab_bol_region_lang_v1";

export function loadSavedLanguage(): RegionLanguage {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (
      saved === "te" ||
      saved === "hi" ||
      saved === "ta" ||
      saved === "mr" ||
      saved === "en"
    ) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return "te";
}

export function saveLanguage(lang: RegionLanguage): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

export function getLanguageOption(lang: RegionLanguage): LanguageOption {
  return (
    REGION_LANGUAGES.find((l) => l.code === lang) ?? REGION_LANGUAGES[0]
  );
}

export interface UIStrings {
  brandTitle: string;
  navVoice: string;
  navAssistant: string;
  navContractors: string;
  navHistory: string;
  setupBtn: string;
  heroTitle: string;
  heroSubtitle: string;
  languageLabel: string;
  statusListening: string;
  statusProcessing: string;
  statusSpeaking: string;
  statusIdle: string;
  stopBtn: string;
  micTapToSpeak: string;
  micDoneSpeaking: string;
  micListeningMobile: string;
  micStopAndSpeak: string;
  tapToReply: string;
  retryBtn: string;
  closeBtn: string;
  typePlaceholder: string;
  sendLabel: string;
  appReplyLabel: string;
  replayBtn: string;
  audioUnavailableNotice: string;
  youLabel: string;
  appLabel: string;
  contractorsHeading: string;
  allBtn: string;
  emptyLedgerTitle: string;
  emptyLedgerDesc: string;
  earnedLabel: string;
  receivedLabel: string;
  dueLabel: string;
  overpaidLabel: string;
  workDaysSuffix: string;
  paymentsSuffix: string;
  historyHeading: string;
  viewListLabel: string;
  viewMonthLabel: string;
  searchPlaceholder: string;
  clearSearchLabel: string;
  noSearchResults: string;
  emptyHistoryDesc: string;
  workEntryLabel: string;
  paymentEntryLabel: string;
  monthlySummaryTitle: string;
  monthEarnedLabel: string;
  monthReceivedLabel: string;
  monthBalanceLabel: string;
  monthNoEntries: string;
  selectedDayFilterPrefix: string;
  showFullMonthBtn: string;
  weekdaysShort: [string, string, string, string, string, string, string];
  months: string[];
  todayWord: string;
  yesterdayWord: string;
  draftPendingHeader: string;
  contractorFallback: string;
  editBtn: string;
  whichAccountQuestion: string;
  cancelFullBtn: string;
  cancelBtn: string;
  dateLabel: string;
  earnedWageLabel: string;
  paidCashLabel: string;
  ambiguousPrompt: string;
  earnedChoiceBtn: string;
  receivedChoiceSuffix: string;
  amountPlaceholder: string;
  wagePlaceholder: string;
  okBtn: string;
  pickDatePrompt: string;
  confirmSaveBtn: string;
  contractorNameLabel: string;
  wageRupeesLabel: string;
  paidRupeesLabel: string;
  applyChangesBtn: string;
  editEntryTitle: string;
  typeFieldLabel: string;
  amountFieldLabel: string;
  confirmUpdateLedgerBtn: string;
  deleteEntryBtn: string;
  deleteConfirmPrompt: string;
  deleteConfirmYes: string;
  micDeniedError: string;
  micNotFoundError: string;
  micFailedError: string;
  micUnsupportedError: string;
  exampleShiftLabel: string;
  exampleShiftPhrase: string;
  exampleMixedLabel: string;
  exampleMixedPhrase: string;
  examplePaymentLabel: string;
  examplePaymentPhrase: string;
  exampleBalanceLabel: string;
  exampleBalancePhrase: string;
  exampleHistoryLabel: string;
  exampleHistoryPhrase: string;
  // User Account section
  accountBtn: string;
  signInShort: string;
  accountTitle: string;
  signedOutDesc: string;
  signInGoogleBtn: string;
  signOutBtn: string;
  verifiedLabel: string;
  unverifiedWarning: string;
  displayNameLabel: string;
  saveProfileBtn: string;
  profileSavedMsg: string;
  syncLocalBtn: string;
  syncedMsg: string;
  localRecordsFound: string;
  securityNote: string;
  cloudSyncedTag: string;
  localModeTag: string;
  // AI Assistant section
  assistantTabLabel: string;
  voiceTabLabel: string;
  assistantTitle: string;
  assistantSubtitle: string;
  assistantPlaceholder: string;
  assistantListenBtn: string;
  assistantSpeakReply: string;
  assistantClearBtn: string;
  assistantWelcome: string;
  assistantError: string;
  assistantQuickPrompts: string[];
  // Hands-free wake mode & live UI strings
  wakeModeTitle: string;
  wakeModeOn: string;
  wakeModeOff: string;
  wakeModeStandbyHint: string;
  wakeModeWakingHint: string;
  wakeModeErrorHint: string;
  wakeModeGreeting: string;
  wakeBrowserNote: string;
  wakePhraseExamples: string;
  liveHeardPrefix: string;
  savingEntryLabel: string;
  saveErrorRetry: string;
  overallSummaryLabel: string;
  autoSpeakLabel: string;
  assistantActionApplied: string;
  assistantKeyMissing: string;
  assistantOfflineNotice: string;
  // Printable PDF Statement strings
  downloadPdfBtn: string;
  pdfModalTitle: string;
  pdfContractorLabel: string;
  pdfMonthLabel: string;
  pdfDownloadNowBtn: string;
  pdfDownloadedNotice: string;
  pdfGeneratingLabel: string;
  pdfDocSubtitle: string;
  pdfGeneratedOn: string;
  pdfWorkerLabel: string;
  pdfRunningBalanceLabel: string;
  pdfColDate: string;
  pdfColType: string;
  pdfColEarned: string;
  pdfColReceived: string;
  pdfTotalRowLabel: string;
  pdfWorkerSign: string;
  pdfContractorSign: string;
  pdfPageLabel: string;
  pdfSettledLabel: string;
  // Amount Validation strings
  errAmountInvalid: string;
  errAmountNegativeOrZero: string;
  errWageExceedsMax: string;
  errPaymentExceedsMax: string;
  // Offline & Sync Indicator strings
  offlineBadge: string;
  offlineSyncWarning: string;
  backOnlineSyncNotice: string;
  // Android & iOS App Install strings
  installAppBtn: string;
  installModalTitle: string;
  installModalSubtitle: string;
  installAndroidNowBtn: string;
  installIosTitle: string;
  installIosStep1: string;
  installIosStep2: string;
  installIosStep3: string;
  installAndroidTitle: string;
  installAndroidStep1: string;
  installAndroidStep2: string;
  installOfflineReadyNote: string;
  // History Range Filters
  rangeAllLabel: string;
  rangeMonthLabel: string;
  rangeLast3MonthsLabel: string;
  rangeLast6MonthsLabel: string;
  rangeSummaryLabel: string;
  noRangeResults: string;
  // Email/Password + Forgot Password Authentication
  authTabSignIn: string;
  authTabCreate: string;
  authEmailLabel: string;
  authEmailPlaceholder: string;
  authPasswordLabel: string;
  authPasswordPlaceholder: string;
  authNameLabel: string;
  authNamePlaceholder: string;
  signInEmailBtn: string;
  createAccountBtn: string;
  forgotPasswordLink: string;
  forgotPasswordTitle: string;
  forgotPasswordDesc: string;
  sendResetBtn: string;
  resetSentMsg: string;
  backToSignInBtn: string;
  orDivider: string;
  verifyEmailPrompt: string;
  resendVerificationBtn: string;
  verificationSentMsg: string;
  refreshVerificationBtn: string;
  authErrInvalidEmail: string;
  authErrInvalidCredential: string;
  authErrEmailInUse: string;
  authErrWeakPassword: string;
  authErrTooManyRequests: string;
  authErrOperationDisabled: string;
  authErrNetwork: string;
  authErrGeneric: string;
  // Power-Up Quick Actions
  quickAddBtn: string;
  quickEntryTitle: string;
  quickEntryContractorPlaceholder: string;
  payDueBtn: string;
  shareSummaryBtn: string;
  copiedSummaryNotice: string;
  receivedRatioLabel: string;
  // Long-press mic tooltip & swipe ledger actions
  micTooltipTitle: string;
  micTooltipHint: string;
  micTooltipExamples: [string, string, string, string];
  swipeHintLabel: string;
  deleteShortLabel: string;
  assistantReviewDraftBtn: string;
  assistantFollowUpChips: [string, string, string];
  // Weekly Summary (Last 7 Days)
  weeklySummaryBtn: string;
  weeklySummaryTitle: string;
  weeklyLast7DaysLabel: string;
  weeklyNoEntries: string;
  weeklyFilterListBtn: string;
  weeklyShowAllBtn: string;
  weeklySpeakBtn: string;
  rangeLast7DaysLabel: string;
  // Enhanced Tap Mic & Speak Controls
  micCancelBtn: string;
  speechSpeedNormalLabel: string;
  speechSpeedClearLabel: string;
  voiceAutoSpeakOn: string;
  voiceAutoSpeakOff: string;
  voiceDidntCatchNotice: string;
}

export const UI_STRINGS: Record<RegionLanguage, UIStrings> = {
  te: {
    brandTitle: "హిసాబ్ బోల్",
    navVoice: "వాయిస్ రికార్డ్",
    navAssistant: "AI సహాయకుడు",
    navContractors: "కాంట్రాక్టర్ లెక్కలు",
    navHistory: "నమోదు వివరాలు",
    setupBtn: "సెటప్",
    heroTitle: "మాట్లాడి కూలి లెక్క రాసుకోండి",
    heroSubtitle:
      "తెలుగు లేదా ఇంగ్లీష్ అంకెలతో కూలి, పేమెంట్, బాకీ చెప్పండి.",
    languageLabel: "భాష (Language)",
    statusListening: "వింటున్నాను... మాట్లాడండి",
    statusProcessing: "అర్థం చేసుకుంటున్నాను...",
    statusSpeaking: "మాట్లాడుతున్నాను (మైక్ ఆపబడింది)",
    statusIdle: "సిద్ధంగా ఉంది — మైక్ నొక్కండి",
    stopBtn: "ఆపు",
    micTapToSpeak: "మైక్ నొక్కి మాట్లాడండి",
    micDoneSpeaking: "మాట్లాడటం అయిపోయింది (ఆపండి)",
    micListeningMobile: "ఆపండి (వింటున్నాను)",
    micStopAndSpeak: "ఆపి మాట్లాడండి",
    tapToReply: "జవాబు చెప్పడానికి ఇక్కడ నొక్కండి",
    retryBtn: "మళ్లీ ప్రయత్నించండి",
    closeBtn: "మూసివేయి",
    typePlaceholder: "లేదా ఇక్కడ తెలుగులో టైప్ చేయండి...",
    sendLabel: "పంపండి",
    appReplyLabel: "యాప్ సమాధానం",
    replayBtn: "మళ్లీ చెప్పు",
    audioUnavailableNotice:
      "తెలుగు ఆడియో ప్లేబ్యాక్ అందుబాటులో లేదు — సమాధానం తెరపై చూపబడింది.",
    youLabel: "మీరు",
    appLabel: "హిసాబ్ బోల్",
    contractorsHeading: "కాంట్రాక్టర్ల వారీగా లెక్కలు",
    allBtn: "అందరూ",
    emptyLedgerTitle: "ఇంకా ఖాతాలు నమోదు కాలేదు",
    emptyLedgerDesc:
      "మైక్ బటన్ నొక్కి ఈ విధంగా మాట్లాడి చూడండి, లేదా క్రింది ఉదాహరణలలో ఒకదాన్ని నొక్కండి:",
    earnedLabel: "సంపాదించినది",
    receivedLabel: "అందినది",
    dueLabel: "రావాలి",
    overpaidLabel: "ఎక్కువ",
    workDaysSuffix: "పని రోజులు",
    paymentsSuffix: "పేమెంట్లు",
    historyHeading: "మీరు నమోదు చేసిన వివరాలు",
    viewListLabel: "వరుసగా",
    viewMonthLabel: "నెలవారీ క్యాలెండర్",
    searchPlaceholder: "కాంట్రాక్టర్ పేరు లేదా తారీఖుతో వెతకండి...",
    clearSearchLabel: "శోధన క్లియర్ చేయి",
    noSearchResults: "ఈ పేరు లేదా తారీఖుతో వివరాలు దొరకలేదు.",
    emptyHistoryDesc:
      "నిర్ధారించి సేవ్ చేసిన పని మరియు పేమెంట్ వివరాలు ఇక్కడ వరుసగా కనిపిస్తాయి.",
    workEntryLabel: "కూలి పని",
    paymentEntryLabel: "అందిన పేమెంట్",
    monthlySummaryTitle: "నెలవారీ ఆర్థిక సారాంశం",
    monthEarnedLabel: "నెల సంపాదన",
    monthReceivedLabel: "నెలలో అందినది",
    monthBalanceLabel: "నెల నికర బాకీ",
    monthNoEntries: "ఈ నెలలో నమోదు చేసిన వివరాలు లేవు.",
    selectedDayFilterPrefix: "ఎంచుకున్న రోజు:",
    showFullMonthBtn: "నెల మొత్తం చూపు",
    weekdaysShort: ["ఆది", "సోమ", "మంగళ", "బుధ", "గురు", "శుక్ర", "శని"],
    months: [
      "జనవరి",
      "ఫిబ్రవరి",
      "మార్చి",
      "ఏప్రిల్",
      "మే",
      "జూన్",
      "జూలై",
      "ఆగస్టు",
      "సెప్టెంబర్",
      "అక్టోబర్",
      "నవంబర్",
      "డిసెంబర్",
    ],
    todayWord: "ఈరోజు",
    yesterdayWord: "నిన్న",
    draftPendingHeader: "నిర్ధారణ కోసం సిద్ధంగా ఉన్న వివరాలు (ఇంకా సేవ్ కాలేదు)",
    contractorFallback: "కాంట్రాక్టర్ పేరు",
    editBtn: "మార్చు",
    whichAccountQuestion: "ఎవరి ఖాతాలో నమోదు చేయాలి?",
    cancelFullBtn: "వద్దు (రద్దు)",
    cancelBtn: "వద్దు",
    dateLabel: "తారీఖు",
    earnedWageLabel: "కూలి సంపాదన",
    paidCashLabel: "అందిన డబ్బు",
    ambiguousPrompt: "ఇది కూలి సంపాదించినదా, లేక కాంట్రాక్టర్ ఇచ్చిన పేమెంటా?",
    earnedChoiceBtn: "కూలి సంపాదించా",
    receivedChoiceSuffix: "ఇచ్చాడు",
    amountPlaceholder: "ఎంత ఇచ్చాడు? (ఉదా. 200)",
    wagePlaceholder: "కూలి ఎంత? (ఉదా. 700)",
    okBtn: "సరే",
    pickDatePrompt: "ఏ తారీఖునో ఎంచుకోండి:",
    confirmSaveBtn: "అవును, నమోదు చేయి",
    contractorNameLabel: "కాంట్రాక్టర్ పేరు",
    wageRupeesLabel: "కూలి (₹)",
    paidRupeesLabel: "ఇచ్చిన డబ్బు (₹)",
    applyChangesBtn: "మార్పులు పెట్టు",
    editEntryTitle: "నమోదు చేసిన వివరం సవరించు",
    typeFieldLabel: "రకం",
    amountFieldLabel: "మొత్తం (₹)",
    confirmUpdateLedgerBtn: "నిర్ధారించి లెక్క అప్‌డేట్ చేయి",
    deleteEntryBtn: "ఈ ఎంట్రీ తొలగించు",
    deleteConfirmPrompt: "ఖచ్చితంగా తొలగించాలా?",
    deleteConfirmYes: "అవును, తొలగించు",
    micDeniedError:
      "మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. అనుమతి ఇచ్చి మళ్లీ ప్రయత్నించండి, లేదా క్రింద టైప్ చేయండి.",
    micNotFoundError:
      "మైక్రోఫోన్ కనబడలేదు. క్రింద టైప్ చేసి లేదా బటన్లతో నమోదు చేయండి.",
    micFailedError:
      "మైక్రోఫోన్ ప్రారంభించలేకపోయాము. మళ్లీ ప్రయత్నించండి లేదా క్రింద టైప్ చేయండి.",
    micUnsupportedError:
      "ఈ బ్రౌజర్‌లో మైక్రోఫోన్ సపోర్ట్ లేదు. క్రింద టైప్ చేసి నమోదు చేయండి.",
    exampleShiftLabel: "కూలి + పేమెంట్ నమోదు",
    exampleShiftPhrase:
      "ఈరోజు రమేష్ దగ్గర పని చేశా. కూలి ఏడు వందలు. రెండు వందలు ఇచ్చాడు.",
    exampleMixedLabel: "తెలుగు + ఇంగ్లీష్ అంకెలు",
    exampleMixedPhrase: "రమేష్ దగ్గర కూలి seven hundred, two hundred ఇచ్చాడు.",
    examplePaymentLabel: "తర్వాత అందిన డబ్బులు",
    examplePaymentPhrase: "రమేష్ మూడు వందలు",
    exampleBalanceLabel: "బాకీ ఎంత రావాలి?",
    exampleBalancePhrase: "రమేష్ దగ్గర ఇంకా ఎంత రావాలి?",
    exampleHistoryLabel: "పని, పేమెంట్ల వివరాలు",
    exampleHistoryPhrase: "రమేష్ దగ్గర నా పని, పేమెంట్ల వివరాలు చెప్పు",
    accountBtn: "ఖాతా",
    signInShort: "సైన్ ఇన్",
    accountTitle: "యూజర్ ఖాతా & భద్రత",
    signedOutDesc:
      "మీ Google ఖాతాతో సైన్ ఇన్ చేస్తే మీ కూలి, పేమెంట్ వివరాలు సురక్షితంగా క్లౌడ్‌లో సేవ్ అవుతాయి మరియు ఫోన్ మారినా పోవు.",
    signInGoogleBtn: "Google తో సైన్ ఇన్ చేయండి",
    signOutBtn: "సైన్ అవుట్",
    verifiedLabel: "ధృవీకరించబడిన ఖాతా",
    unverifiedWarning:
      "క్లౌడ్ డేటాబేస్ యాక్సెస్ కోసం ధృవీకరించబడిన ఇమెయిల్ అవసరం.",
    displayNameLabel: "మీ పేరు",
    saveProfileBtn: "వివరాలు సేవ్ చేయి",
    profileSavedMsg: "ప్రొఫైల్ అప్‌డేట్ అయింది.",
    syncLocalBtn: "ఫోన్ లోని పాత ఎంట్రీలను ఖాతాలో సేవ్ చేయి",
    syncedMsg: "అన్ని వివరాలు సురక్షితంగా సింక్ అయ్యాయి.",
    localRecordsFound: "ఈ ఫోన్‌లో సేవ్ కాని ఎంట్రీలు ఉన్నాయి:",
    securityNote:
      "మీ డేటా పూర్తిగా ప్రైవేట్ — మీ ధృవీకరించిన UID కి మాత్రమే యాక్సెస్ ఉంటుంది.",
    cloudSyncedTag: "క్లౌడ్ సింక్ ఆన్",
    localModeTag: "డివైస్ స్టోరేజ్",
    assistantTabLabel: "AI సహాయకుడు",
    voiceTabLabel: "వాయిస్ రికార్డ్",
    assistantTitle: "బహుభాషా AI సహాయకుడు",
    assistantSubtitle:
      "మీ లెక్కలు, నెలవారీ సంపాదన, బాకీ వివరాల గురించి మీ భాషలోనే అడగండి.",
    assistantPlaceholder: "మీ లెక్కల గురించి ఇక్కడ అడగండి...",
    assistantListenBtn: "మైక్ ద్వారా అడగండి",
    assistantSpeakReply: "వినండి",
    assistantClearBtn: "చాట్ క్లియర్",
    assistantWelcome:
      "నమస్కారం! మీ కాంట్రాక్టర్ బాకీలు, నెల సంపాదన, లేదా కూలి నమోదు గురించి నన్ను తెలుగులో అడగండి.",
    assistantError: "సమాధానం పొందడంలో సమస్య వచ్చింది. మళ్లీ ప్రయత్నించండి.",
    assistantQuickPrompts: [
      "ఈ నెల మొత్తం ఎంత సంపాదించాను, ఎంత అందింది?",
      "ఎవరి దగ్గర ఇంకా ఎక్కువ బాకీ రావాలి?",
      "కూలి సగం ఇచ్చి మిగతాది తర్వాత ఇస్తే ఎలా నమోదు చేయాలి?",
    ],
    wakeModeTitle: "హ్యాండ్స్-ఫ్రీ వాయిస్ ('OK / Hey Hisaab')",
    wakeModeOn: "ఆన్ లో ఉంది",
    wakeModeOff: "ఆఫ్",
    wakeModeStandbyHint: "స్టాండ్‌బై లో వింటోంది — \"OK Hisaab\" లేదా \"Hey Hisaab\" అనండి",
    wakeModeWakingHint: "విన్నాను! మీ మాట చెప్పండి...",
    wakeModeErrorHint: "ఈ బ్రౌజర్‌లో నిరంతర వేక్ వర్డ్ సపోర్ట్ లేదు — మైక్ నొక్కండి.",
    wakeModeGreeting: "చెప్పండి, నేను వింటున్నాను.",
    wakeBrowserNote:
      "యాప్ లేదా ట్యాబ్ తెరిచి ఉన్నప్పుడు / బ్యాక్‌గ్రౌండ్‌లో పనిచేస్తుంది (OS బ్రౌజర్‌ను పూర్తిగా ఆపివేస్తే తప్ప).",
    wakePhraseExamples: "\"OK Hisaab\" · \"Hey Hisaab\" · \"హే హిసాబ్\"",
    liveHeardPrefix: "వినబడినది:",
    savingEntryLabel: "సేవ్ అవుతోంది...",
    saveErrorRetry: "సేవ్ చేయడంలో సమస్య వచ్చింది. డ్రాఫ్ట్ ఇక్కడే ఉంది — మళ్లీ నొక్కండి.",
    overallSummaryLabel: "మొత్తం లెక్క",
    autoSpeakLabel: "ఆటో-స్పీక్",
    assistantActionApplied: "డ్రాఫ్ట్ సిద్ధం చేశాను — క్రింద చూసి నిర్ధారించండి.",
    assistantKeyMissing:
      "AI చాట్ కోసం GEMINI_API_KEY ఇంకా సెట్ కాలేదు. లోకల్ లెక్కల మోడ్‌లో సమాధానం ఇచ్చాము.",
    assistantOfflineNotice:
      "ఆఫ్‌లైన్ లెడ్జర్ అసిస్టెంట్ మోడ్ — మీ అసలు లెక్కల ప్రకారం సమాధానం ఇవ్వబడింది.",
    downloadPdfBtn: "PDF డౌన్‌లోడ్",
    pdfModalTitle: "నెలవారీ PDF స్టేట్‌మెంట్",
    pdfContractorLabel: "కాంట్రాక్టర్",
    pdfMonthLabel: "నెల",
    pdfDownloadNowBtn: "ప్రింటబుల్ PDF డౌన్‌లోడ్ చేయి",
    pdfDownloadedNotice: "PDF రిపోర్ట్ డౌన్‌లోడ్ అయింది.",
    pdfGeneratingLabel: "PDF తయారవుతోంది...",
    pdfDocSubtitle: "కూలి & పేమెంట్ నెలవారీ స్టేట్‌మెంట్",
    pdfGeneratedOn: "తయారైన తేదీ:",
    pdfWorkerLabel: "కార్మికుడు:",
    pdfRunningBalanceLabel: "ఇప్పటి వరకు మొత్తం బాకీ (అన్ని నెలలు):",
    pdfColDate: "తారీఖు",
    pdfColType: "వివరం",
    pdfColEarned: "కూలి (₹)",
    pdfColReceived: "అందినది (₹)",
    pdfTotalRowLabel: "నెల మొత్తం",
    pdfWorkerSign: "కార్మికుడి సంతకం",
    pdfContractorSign: "కాంట్రాక్టర్ సంతకం",
    pdfPageLabel: "పేజీ",
    pdfSettledLabel: "లెక్క క్లియర్",
    errAmountInvalid: "సరైన మొత్తం రూపాయలలో నమోదు చేయండి.",
    errAmountNegativeOrZero: "మొత్తం సున్నా కంటే ఎక్కువగా ఉండాలి (మైనస్ అంకెలు కుదరవు).",
    errWageExceedsMax: "రోజువారీ కూలి ₹15,000 మించకూడదు. దయచేసి సరిచూసుకోండి.",
    errPaymentExceedsMax: "ఒకేసారి పేమెంట్ ₹1,00,000 మించకూడదు. దయచేసి సరిచూసుకోండి.",
    offlineBadge: "ఆఫ్‌లైన్",
    offlineSyncWarning: "మీరు ఆఫ్‌లైన్‌లో ఉన్నారు — ఎంట్రీలు ఈ ఫోన్‌లో సురక్షితంగా సేవ్ అవుతాయి మరియు ఇంటర్నెట్ రాగానే సింక్ అవుతాయి.",
    backOnlineSyncNotice: "ఇంటర్నెట్ తిరిగి వచ్చింది — ఆఫ్‌లైన్ డేటా ఖాతాలోకి సింక్ చేయబడింది.",
    installAppBtn: "యాప్ ఇన్‌స్టాల్",
    installModalTitle: "ఫోన్‌లో యాప్‌గా ఇన్‌స్టాల్ చేయండి",
    installModalSubtitle: "Android మరియు iPhone లలో పూర్తిగా ఆఫ్‌లైన్ సపోర్ట్‌తో నేరుగా హోమ్ స్క్రీన్ నుండి వాడండి.",
    installAndroidNowBtn: "ఇప్పుడే ఇన్‌స్టాల్ చేయండి",
    installIosTitle: "iPhone / iPad (Safari) లో ఇన్‌స్టాల్ చేయడం ఎలా",
    installIosStep1: "క్రింద Safari లోని Share బటన్ (బాక్స్ నుండి పైకి బాణం) నొక్కండి.",
    installIosStep2: "క్రిందికి స్క్రోల్ చేసి 'Add to Home Screen' ఎంచుకోండి.",
    installIosStep3: "పై కుడివైపు 'Add' నొక్కితే యాప్ ఇన్‌స్టాల్ అవుతుంది.",
    installAndroidTitle: "Android (Chrome) లో ఇన్‌స్టాల్ చేయడం ఎలా",
    installAndroidStep1: "బ్రౌజర్ కుడివైపు పైభాగంలో ఉన్న 3 చుక్కల మెనూ (⋮) నొక్కండి.",
    installAndroidStep2: "'Install app' లేదా 'Add to Home screen' ఎంచుకోండి.",
    installOfflineReadyNote: "ఇన్‌స్టాల్ చేసిన తర్వాత ఇంటర్నెట్ లేకపోయినా మీ కూలి లెక్కలు పనిచేస్తాయి.",
    rangeAllLabel: "అన్నీ",
    rangeMonthLabel: "నెల",
    rangeLast3MonthsLabel: "గత 3 నెలలు",
    rangeLast6MonthsLabel: "గత 6 నెలలు",
    rangeSummaryLabel: "ఈ కాలం సారాంశం",
    noRangeResults: "ఎంచుకున్న కాలంలో లేదా ఫిల్టర్‌లో వివరాలు లేవు.",
    authTabSignIn: "సైన్ ఇన్",
    authTabCreate: "కొత్త ఖాతా",
    authEmailLabel: "ఇమెయిల్",
    authEmailPlaceholder: "name@example.com",
    authPasswordLabel: "పాస్‌వర్డ్",
    authPasswordPlaceholder: "కనీసం 6 అక్షరాలు",
    authNameLabel: "మీ పూర్తి పేరు",
    authNamePlaceholder: "ఉదా. రాజు",
    signInEmailBtn: "ఇమెయిల్‌తో సైన్ ఇన్",
    createAccountBtn: "ఖాతా సృష్టించండి",
    forgotPasswordLink: "పాస్‌వర్డ్ మర్చిపోయారా?",
    forgotPasswordTitle: "పాస్‌వర్డ్ రీసెట్",
    forgotPasswordDesc: "మీ ఇమెయిల్ నమోదు చేయండి. కొత్త పాస్‌వర్డ్ పెట్టుకోవడానికి లింక్ పంపుతాము.",
    sendResetBtn: "రీసెట్ లింక్ పంపండి",
    resetSentMsg: "పాస్‌వర్డ్ రీసెట్ ఇమెయిల్ పంపబడింది. మీ ఇన్‌బాక్స్ మరియు స్పామ్ ఫోల్డర్ చూడండి.",
    backToSignInBtn: "సైన్ ఇన్ కు తిరిగి వెళ్ళండి",
    orDivider: "లేదా",
    verifyEmailPrompt: "క్లౌడ్ సింక్ కోసం మీ ఇమెయిల్‌కు వచ్చిన వెరిఫికేషన్ లింక్ నొక్కండి.",
    resendVerificationBtn: "వెరిఫికేషన్ ఇమెయిల్ మళ్లీ పంపండి",
    verificationSentMsg: "వెరిఫికేషన్ లింక్ పంపబడింది.",
    refreshVerificationBtn: "వెరిఫై చేశాను — రిఫ్రెష్ చేయి",
    authErrInvalidEmail: "దయచేసి సరైన ఇమెయిల్ చిరునామా నమోదు చేయండి.",
    authErrInvalidCredential: "ఇమెయిల్ లేదా పాస్‌వర్డ్ తప్పుగా ఉంది. దయచేసి సరిచూసుకోండి.",
    authErrEmailInUse: "ఈ ఇమెయిల్‌తో ఇప్పటికే ఖాతా ఉంది. దయచేసి సైన్ ఇన్ చేయండి.",
    authErrWeakPassword: "పాస్‌వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి.",
    authErrTooManyRequests: "చాలాసార్లు ప్రయత్నించారు. కొంచెం సేపు ఆగి మళ్లీ ప్రయత్నించండి.",
    authErrOperationDisabled: "Firebase కన్సోల్‌లో Email/Password సైన్ ఇన్ ఆన్ చేయాలి, లేదా Google సైన్ ఇన్ వాడండి.",
    authErrNetwork: "ఇంటర్నెట్ కనెక్షన్ లేదు. దయచేసి నెట్‌వర్క్ చూసుకోండి.",
    authErrGeneric: "సైన్ ఇన్ కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.",
    quickAddBtn: "+ ఎంట్రీ జోడించు",
    quickEntryTitle: "త్వరిత పని / పేమెంట్ నమోదు",
    quickEntryContractorPlaceholder: "కాంట్రాక్టర్ పేరు (ఉదా. రమేష్)",
    payDueBtn: "బాకీ చెల్లించు",
    shareSummaryBtn: "షేర్ చేయి",
    copiedSummaryNotice: "లెక్క సారాంశం కాపీ చేయబడింది.",
    receivedRatioLabel: "వసూలు నిష్పత్తి",
    micTooltipTitle: "ఇలా మాట్లాడి చూడండి (ట్యాప్ చేసి పరీక్షించండి):",
    micTooltipHint: "మైక్ బటన్‌ను నొక్కి పట్టి ఉంచితే ఈ ఉదాహరణలు కనిపిస్తాయి",
    micTooltipExamples: [
      "రాము 500 ఇచ్చాడు",
      "రవి దగ్గర కూలి 700",
      "ఈరోజు రమేష్ దగ్గర పని చేశా, కూలి 800, 300 ఇచ్చాడు",
      "రమేష్ దగ్గర ఇంకా ఎంత రావాలి?",
    ],
    swipeHintLabel: "మార్చడానికి కుడికి · తొలగించడానికి ఎడమకు స్వైప్ చేయండి",
    deleteShortLabel: "తొలగించు",
    assistantReviewDraftBtn: "డ్రాఫ్ట్ చూసి సేవ్ చేయి",
    assistantFollowUpChips: [
      "ఈ నెల మొత్తం లెక్క చూపు",
      "ఎవరి దగ్గర ఎక్కువ బాకీ ఉంది?",
      "రమేష్ దగ్గర కూలి 700 నమోదు చేయి",
    ],
    weeklySummaryBtn: "వారపు సారాంశం",
    weeklySummaryTitle: "వారపు సారాంశం (గత 7 రోజులు)",
    weeklyLast7DaysLabel: "గత 7 రోజులు",
    weeklyNoEntries: "గత 7 రోజుల్లో నమోదు చేసిన ఎంట్రీలు లేవు.",
    weeklyFilterListBtn: "7 రోజుల జాబితా చూపు",
    weeklyShowAllBtn: "అన్ని ఎంట్రీలు చూపు",
    weeklySpeakBtn: "వినండి",
    rangeLast7DaysLabel: "గత 7 రోజులు",
    micCancelBtn: "రద్దు",
    speechSpeedNormalLabel: "1x సాధారణం",
    speechSpeedClearLabel: "0.85x స్పష్టంగా",
    voiceAutoSpeakOn: "మాట్లాడు: ఆన్",
    voiceAutoSpeakOff: "మ్యూట్",
    voiceDidntCatchNotice: "మాట స్పష్టంగా వినబడలేదు. మైక్ నొక్కి మళ్లీ చెప్పండి.",
  },
  hi: {
    brandTitle: "हिसाब बोल",
    navVoice: "वॉइस रिकॉर्ड",
    navAssistant: "AI सहायक",
    navContractors: "ठेकेदार हिसाब",
    navHistory: "दर्ज विवरण",
    setupBtn: "सेटअप",
    heroTitle: "बोलकर दिहाड़ी का हिसाब लिखें",
    heroSubtitle: "हिन्दी या अंग्रेज़ी गिनती में दिहाड़ी, पेमेंट और बकाया पूछें।",
    languageLabel: "भाषा (Language)",
    statusListening: "सुन रहा हूँ... बोलिए",
    statusProcessing: "समझ रहा हूँ...",
    statusSpeaking: "बोल रहा हूँ (माइक रुका है)",
    statusIdle: "तैयार है — माइक दबाएँ",
    stopBtn: "रोकें",
    micTapToSpeak: "माइक दबाकर बोलें",
    micDoneSpeaking: "बोलना पूरा हुआ (भेजें)",
    micListeningMobile: "रोकें (सुन रहा हूँ)",
    micStopAndSpeak: "रोककर बोलें",
    tapToReply: "जवाब देने के लिए यहाँ दबाएँ",
    retryBtn: "फिर से कोशिश करें",
    closeBtn: "बंद करें",
    typePlaceholder: "या यहाँ हिन्दी में लिखकर भेजें...",
    sendLabel: "भेजें",
    appReplyLabel: "ऐप का जवाब",
    replayBtn: "फिर से बोलें",
    audioUnavailableNotice:
      "हिन्दी ऑडियो उपलब्ध नहीं है — जवाब स्क्रीन पर दिखाया गया है।",
    youLabel: "आप",
    appLabel: "हिसाब बोल",
    contractorsHeading: "ठेकेदार के अनुसार हिसाब",
    allBtn: "सभी",
    emptyLedgerTitle: "अभी कोई खाता दर्ज नहीं है",
    emptyLedgerDesc:
      "माइक दबाकर बोलें या नीचे दिए किसी उदाहरण को दबाकर आज़माएँ:",
    earnedLabel: "कुल कमाई",
    receivedLabel: "मिले पैसे",
    dueLabel: "बाक़ी लेने हैं",
    overpaidLabel: "अधिक मिले",
    workDaysSuffix: "काम के दिन",
    paymentsSuffix: "पेमेंट",
    historyHeading: "आपके द्वारा दर्ज विवरण",
    viewListLabel: "क्रम से सूची",
    viewMonthLabel: "महीने का कैलेंडर",
    searchPlaceholder: "ठेकेदार का नाम या तारीख़ खोजें...",
    clearSearchLabel: "खोज साफ़ करें",
    noSearchResults: "इस नाम या तारीख़ का कोई रिकॉर्ड नहीं मिला।",
    emptyHistoryDesc:
      "पक्का करके सेव किए गए काम और पेमेंट यहाँ क्रम से दिखेंगे।",
    workEntryLabel: "दिहाड़ी काम",
    paymentEntryLabel: "मिला पेमेंट",
    monthlySummaryTitle: "मासिक वित्तीय सारांश",
    monthEarnedLabel: "महीने की कमाई",
    monthReceivedLabel: "महीने में मिले",
    monthBalanceLabel: "महीने का बाक़ी",
    monthNoEntries: "इस महीने में कोई प्रविष्टि दर्ज नहीं है।",
    selectedDayFilterPrefix: "चुनी हुई तारीख़:",
    showFullMonthBtn: "पूरा महीना देखें",
    weekdaysShort: ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"],
    months: [
      "जनवरी",
      "फ़रवरी",
      "मार्च",
      "अप्रैल",
      "मई",
      "जून",
      "जुलाई",
      "अगस्त",
      "सितंबर",
      "अक्टूबर",
      "नवंबर",
      "दिसंबर",
    ],
    todayWord: "आज",
    yesterdayWord: "कल",
    draftPendingHeader: "पुष्टि के लिए तैयार (अभी सेव नहीं हुआ)",
    contractorFallback: "ठेकेदार का नाम",
    editBtn: "बदलें",
    whichAccountQuestion: "किस ठेकेदार के खाते में दर्ज करें?",
    cancelFullBtn: "नहीं (रद्द करें)",
    cancelBtn: "नहीं",
    dateLabel: "तारीख़",
    earnedWageLabel: "दिहाड़ी कमाई",
    paidCashLabel: "मिले पैसे",
    ambiguousPrompt: "क्या यह दिहाड़ी कमाई है, या ठेकेदार ने पेमेंट दिया?",
    earnedChoiceBtn: "दिहाड़ी कमाई है",
    receivedChoiceSuffix: "ने दिया",
    amountPlaceholder: "कितने दिए? (जैसे 200)",
    wagePlaceholder: "दिहाड़ी कितनी हुई? (जैसे 700)",
    okBtn: "ठीक है",
    pickDatePrompt: "तारीख़ चुनें:",
    confirmSaveBtn: "हाँ, दर्ज करें",
    contractorNameLabel: "ठेकेदार का नाम",
    wageRupeesLabel: "दिहाड़ी (₹)",
    paidRupeesLabel: "मिले पैसे (₹)",
    applyChangesBtn: "बदलाव लागू करें",
    editEntryTitle: "दर्ज विवरण सुधारें",
    typeFieldLabel: "प्रकार",
    amountFieldLabel: "रकम (₹)",
    confirmUpdateLedgerBtn: "पक्का करें और हिसाब अपडेट करें",
    deleteEntryBtn: "यह एंट्री हटाएँ",
    deleteConfirmPrompt: "क्या वाकई हटाना है?",
    deleteConfirmYes: "हाँ, हटाएँ",
    micDeniedError:
      "माइक्रोफ़ोन की अनुमति नहीं मिली। अनुमति देकर फिर कोशिश करें, या नीचे लिखें।",
    micNotFoundError: "माइक्रोफ़ोन नहीं मिला। नीचे लिखकर दर्ज करें।",
    micFailedError:
      "माइक्रोफ़ोन शुरू नहीं हो पाया। फिर कोशिश करें या नीचे लिखें।",
    micUnsupportedError:
      "इस ब्राउज़र में माइक सपोर्ट नहीं है। नीचे लिखकर दर्ज करें।",
    exampleShiftLabel: "काम + पेमेंट दर्ज",
    exampleShiftPhrase:
      "आज रमेश के पास काम किया। दिहाड़ी सात सौ। दो सौ दिया।",
    exampleMixedLabel: "हिन्दी + अंग्रेज़ी गिनती",
    exampleMixedPhrase: "रमेश के पास दिहाड़ी seven hundred, two hundred दिया।",
    examplePaymentLabel: "बाद में मिले पैसे",
    examplePaymentPhrase: "रमेश तीन सौ",
    exampleBalanceLabel: "कितना बाक़ी है?",
    exampleBalancePhrase: "रमेश से अभी कितना बाकी है?",
    exampleHistoryLabel: "काम और पेमेंट विवरण",
    exampleHistoryPhrase: "रमेश के पास मेरे काम और पेमेंट का विवरण बताओ",
    accountBtn: "खाता",
    signInShort: "साइन इन",
    accountTitle: "यूज़र खाता और सुरक्षा",
    signedOutDesc:
      "अपने Google खाते से साइन इन करें ताकि आपकी दिहाड़ी और पेमेंट का हिसाब क्लाउड में सुरक्षित रहे।",
    signInGoogleBtn: "Google से साइन इन करें",
    signOutBtn: "साइन आउट",
    verifiedLabel: "सत्यापित खाता",
    unverifiedWarning: "डेटाबेस सुरक्षा के लिए सत्यापित ईमेल आवश्यक है।",
    displayNameLabel: "आपका नाम",
    saveProfileBtn: "प्रोफ़ाइल सेव करें",
    profileSavedMsg: "प्रोफ़ाइल अपडेट हो गई।",
    syncLocalBtn: "फ़ोन का स्थानीय डेटा खाते में सिंक करें",
    syncedMsg: "सभी रिकॉर्ड सुरक्षित रूप से सिंक हो गए।",
    localRecordsFound: "इस फ़ोन में बिना सिंक किए गए रिकॉर्ड हैं:",
    securityNote:
      "आपका डेटा पूरी तरह निजी है — केवल आपकी सत्यापित आईडी से ही खुलता है।",
    cloudSyncedTag: "क्लाउड सिंक चालू",
    localModeTag: "डिवाइस स्टोरेज",
    assistantTabLabel: "AI सहायक",
    voiceTabLabel: "वॉइस रिकॉर्ड",
    assistantTitle: "बहुभाषी AI सहायक",
    assistantSubtitle:
      "अपनी कमाई, पेमेंट और बकाया हिसाब के बारे में अपनी भाषा में पूछें।",
    assistantPlaceholder: "अपने हिसाब के बारे में पूछें...",
    assistantListenBtn: "माइक से पूछें",
    assistantSpeakReply: "सुनें",
    assistantClearBtn: "चैट साफ़ करें",
    assistantWelcome:
      "नमस्ते! आप मुझसे इस महीने की कुल कमाई, किसी ठेकेदार का बकाया या हिसाब लिखने का तरीका पूछ सकते हैं।",
    assistantError: "जवाब पाने में समस्या आई। कृपया फिर कोशिश करें।",
    assistantQuickPrompts: [
      "इस महीने कुल कितनी कमाई और पेमेंट हुई?",
      "किस ठेकेदार से सबसे ज़्यादा पैसा लेना बाकी है?",
      "आधी दिहाड़ी मिलने पर बाकी पैसे बाद में कैसे दर्ज करें?",
    ],
    wakeModeTitle: "हैंड्स-फ़्री वॉइस ('OK / Hey Hisaab')",
    wakeModeOn: "चालू है",
    wakeModeOff: "बंद",
    wakeModeStandbyHint: "स्टैंडबाय पर सुन रहा है — \"OK Hisaab\" या \"Hey Hisaab\" बोलें",
    wakeModeWakingHint: "सुन लिया! अब अपनी बात बोलिए...",
    wakeModeErrorHint: "इस ब्राउज़र में लगातार वेक वर्ड सपोर्ट नहीं है — माइक दबाएँ।",
    wakeModeGreeting: "जी बोलिए, मैं सुन रहा हूँ।",
    wakeBrowserNote:
      "ऐप या टैब खुला होने पर / बैकग्राउंड में काम करता है (OS द्वारा ब्राउज़र बंद होने पर नहीं)।",
    wakePhraseExamples: "\"OK Hisaab\" · \"Hey Hisaab\" · \"हे हिसाब\"",
    liveHeardPrefix: "सुना गया:",
    savingEntryLabel: "सेव हो रहा है...",
    saveErrorRetry: "सेव करने में समस्या आई। ड्राफ्ट यहीं है — कृपया फिर से दबाएँ।",
    overallSummaryLabel: "कुल हिसाब",
    autoSpeakLabel: "ऑटो-स्पीक",
    assistantActionApplied: "ड्राफ्ट तैयार है — नीचे जाँच कर पक्का करें।",
    assistantKeyMissing:
      "AI चैट के लिए GEMINI_API_KEY सेट नहीं है। अभी लोकल हिसाब असिस्टेंट से जवाब दिया गया है।",
    assistantOfflineNotice:
      "लोकल लेजर असिस्टेंट मोड — आपके असली हिसाब के आधार पर सटीक जवाब।",
    downloadPdfBtn: "PDF डाउनलोड",
    pdfModalTitle: "मासिक PDF स्टेटमेंट",
    pdfContractorLabel: "ठेकेदार",
    pdfMonthLabel: "महीना",
    pdfDownloadNowBtn: "प्रिंटेबल PDF डाउनलोड करें",
    pdfDownloadedNotice: "PDF स्टेटमेंट डाउनलोड हो गया।",
    pdfGeneratingLabel: "PDF बन रहा है...",
    pdfDocSubtitle: "दिहाड़ी व पेमेंट मासिक विवरण",
    pdfGeneratedOn: "तारीख़:",
    pdfWorkerLabel: "कारीगर/मज़दूर:",
    pdfRunningBalanceLabel: "अब तक का कुल बकाया (सभी महीने):",
    pdfColDate: "तारीख़",
    pdfColType: "विवरण",
    pdfColEarned: "दिहाड़ी (₹)",
    pdfColReceived: "मिले (₹)",
    pdfTotalRowLabel: "महीने का योग",
    pdfWorkerSign: "मज़दूर के हस्ताक्षर",
    pdfContractorSign: "ठेकेदार के हस्ताक्षर",
    pdfPageLabel: "पृष्ठ",
    pdfSettledLabel: "हिसाब चुकता",
    errAmountInvalid: "कृपया सही रकम रुपये में दर्ज करें।",
    errAmountNegativeOrZero: "रकम शून्य से ज़्यादा होनी चाहिए (माइनस संख्या मान्य नहीं है)।",
    errWageExceedsMax: "एक दिन की दिहाड़ी ₹15,000 से ज़्यादा नहीं हो सकती। कृपया जाँच लें।",
    errPaymentExceedsMax: "एक बार में पेमेंट ₹1,00,000 से ज़्यादा नहीं हो सकता। कृपया जाँच लें।",
    offlineBadge: "ऑफ़लाइन",
    offlineSyncWarning: "आप ऑफ़लाइन हैं — आपका डेटा फ़ोन में सुरक्षित सेव हो रहा है और इंटरनेट आते ही सिंक हो जाएगा।",
    backOnlineSyncNotice: "इंटरनेट वापस आ गया — ऑफ़लाइन डेटा आपके खाते में सिंक हो गया।",
    installAppBtn: "ऐप डाउनलोड",
    installModalTitle: "फ़ोन में ऐप इंस्टॉल करें",
    installModalSubtitle: "Android और iPhone की होम स्क्रीन पर जोड़ें और बिना इंटरनेट के भी चलाएँ।",
    installAndroidNowBtn: "अभी इंस्टॉल करें",
    installIosTitle: "iPhone / iPad (Safari) पर कैसे इंस्टॉल करें",
    installIosStep1: "Safari में नीचे बीच वाले Share बटन (ऊपर तीर वाला बॉक्स) पर दबाएँ।",
    installIosStep2: "नीचे स्क्रॉल करके 'Add to Home Screen' पर दबाएँ।",
    installIosStep3: "ऊपर दाएँ 'Add' दबाएँ और ऐप होम स्क्रीन पर आ जाएगा।",
    installAndroidTitle: "Android (Chrome) पर कैसे इंस्टॉल करें",
    installAndroidStep1: "ब्राउज़र में ऊपर दाएँ 3 डॉट मेनू (⋮) पर दबाएँ।",
    installAndroidStep2: "'Install app' या 'Add to Home screen' चुनें।",
    installOfflineReadyNote: "इंस्टॉल के बाद ऐप ऑफ़लाइन में भी आपकी दिहाड़ी और पेमेंट सुरक्षित रखता है।",
    rangeAllLabel: "सभी",
    rangeMonthLabel: "महीना",
    rangeLast3MonthsLabel: "पिछले 3 महीने",
    rangeLast6MonthsLabel: "पिछले 6 महीने",
    rangeSummaryLabel: "चुनी गई अवधि का सारांश",
    noRangeResults: "चुनी गई अवधि या फ़िल्टर में कोई एंट्री नहीं मिली।",
    authTabSignIn: "साइन इन",
    authTabCreate: "नया खाता",
    authEmailLabel: "ईमेल",
    authEmailPlaceholder: "name@example.com",
    authPasswordLabel: "पासवर्ड",
    authPasswordPlaceholder: "कम से कम 6 अक्षर",
    authNameLabel: "आपका पूरा नाम",
    authNamePlaceholder: "जैसे राजू",
    signInEmailBtn: "ईमेल से साइन इन करें",
    createAccountBtn: "खाता बनाएँ",
    forgotPasswordLink: "पासवर्ड भूल गए?",
    forgotPasswordTitle: "पासवर्ड रीसेट करें",
    forgotPasswordDesc: "अपना ईमेल डालें, हम नया पासवर्ड सेट करने का लिंक भेजेंगे।",
    sendResetBtn: "रीसेट लिंक भेजें",
    resetSentMsg: "पासवर्ड रीसेट लिंक भेज दिया गया है। अपना इनबॉक्स और स्पैम फ़ोल्डर देखें।",
    backToSignInBtn: "साइन इन पर वापस जाएँ",
    orDivider: "या",
    verifyEmailPrompt: "क्लाउड सिंक शुरू करने के लिए अपने ईमेल में आए वेरिफ़िकेशन लिंक पर क्लिक करें।",
    resendVerificationBtn: "वेरिफ़िकेशन ईमेल फिर से भेजें",
    verificationSentMsg: "वेरिफ़िकेशन ईमेल भेज दिया गया है।",
    refreshVerificationBtn: "सत्यापित कर लिया — रिफ़्रेश करें",
    authErrInvalidEmail: "कृपया सही ईमेल पता दर्ज करें।",
    authErrInvalidCredential: "ईमेल या पासवर्ड गलत है। कृपया जाँच कर फिर कोशिश करें।",
    authErrEmailInUse: "इस ईमेल से पहले ही खाता बना है। कृपया साइन इन करें।",
    authErrWeakPassword: "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।",
    authErrTooManyRequests: "बहुत अधिक प्रयास हुए। कृपया थोड़ी देर बाद फिर कोशिश करें।",
    authErrOperationDisabled: "Firebase कंसोल में Email/Password लॉगिन चालू करें या Google से साइन इन करें।",
    authErrNetwork: "इंटरनेट उपलब्ध नहीं है। कृपया नेटवर्क जाँचें।",
    authErrGeneric: "प्रमाणीकरण विफल रहा। कृपया फिर कोशिश करें।",
    quickAddBtn: "+ नई एंट्री",
    quickEntryTitle: "त्वरित दिहाड़ी / पेमेंट जोड़ें",
    quickEntryContractorPlaceholder: "ठेकेदार का नाम (जैसे रमेश)",
    payDueBtn: "बकाया लिखें",
    shareSummaryBtn: "शेयर करें",
    copiedSummaryNotice: "हिसाब का सारांश कॉपी हो गया।",
    receivedRatioLabel: "भुगतान प्राप्त",
    micTooltipTitle: "बोलने के उदाहरण (दबाकर आज़माएँ):",
    micTooltipHint: "माइक बटन को दबाए रखने पर ये उदाहरण दिखते हैं",
    micTooltipExamples: [
      "रामू ने 500 दिया",
      "रवि के पास दिहाड़ी 700",
      "आज रमेश के पास काम किया, दिहाड़ी 800, 300 दिया",
      "रमेश से अभी कितना बाकी है?",
    ],
    swipeHintLabel: "बदलने के लिए दाएँ · हटाने के लिए बाएँ स्वाइप करें",
    deleteShortLabel: "हटाएँ",
    assistantReviewDraftBtn: "ड्राफ्ट जांचें और सेव करें",
    assistantFollowUpChips: [
      "इस महीने की कुल कमाई बताओ",
      "सबसे ज़्यादा बकाया किसके पास है?",
      "रमेश के पास दिहाड़ी 700 लिखो",
    ],
    weeklySummaryBtn: "साप्ताहिक सारांश",
    weeklySummaryTitle: "साप्ताहिक सारांश (पिछले 7 दिन)",
    weeklyLast7DaysLabel: "पिछले 7 दिन",
    weeklyNoEntries: "पिछले 7 दिनों में कोई प्रविष्टि दर्ज नहीं है।",
    weeklyFilterListBtn: "7 दिन की सूची देखें",
    weeklyShowAllBtn: "सभी एंट्री देखें",
    weeklySpeakBtn: "सुनें",
    rangeLast7DaysLabel: "पिछले 7 दिन",
    micCancelBtn: "रद्द",
    speechSpeedNormalLabel: "1x सामान्य",
    speechSpeedClearLabel: "0.85x साफ़",
    voiceAutoSpeakOn: "आवाज़: चालू",
    voiceAutoSpeakOff: "म्यूट",
    voiceDidntCatchNotice: "आवाज़ साफ़ नहीं सुनाई दी। माइक दबाकर फिर से बोलें।",
  },
  ta: {
    brandTitle: "ஹிசாப் போல்",
    navVoice: "குரல் பதிவு",
    navAssistant: "AI உதவியாளர்",
    navContractors: "ஒப்பந்ததாரர் கணக்கு",
    navHistory: "பதிவு விவரங்கள்",
    setupBtn: "அமைப்பு",
    heroTitle: "பேசி கூலி கணக்கை எழுதுங்கள்",
    heroSubtitle:
      "தமிழ் அல்லது ஆங்கில எண்களில் கூலி, வரவு, பாக்கி கேளுங்கள்.",
    languageLabel: "மொழி (Language)",
    statusListening: "கேட்கிறேன்... பேசுங்கள்",
    statusProcessing: "புரிந்துகொள்கிறேன்...",
    statusSpeaking: "பேசுகிறேன் (மைக் நிறுத்தப்பட்டது)",
    statusIdle: "தயார் — மைக் அழுத்தவும்",
    stopBtn: "நிறுத்து",
    micTapToSpeak: "மைக் அழுத்தி பேசுங்கள்",
    micDoneSpeaking: "பேசி முடித்தேன் (அனுப்பு)",
    micListeningMobile: "நிறுத்து (கேட்கிறேன்)",
    micStopAndSpeak: "நிறுத்தி பேசுங்கள்",
    tapToReply: "பதில் சொல்ல இங்கே அழுத்தவும்",
    retryBtn: "மீண்டும் முயற்சி செய்",
    closeBtn: "மூடு",
    typePlaceholder: "அல்லது இங்கே தமிழில் தட்டச்சு செய்யவும்...",
    sendLabel: "அனுப்பு",
    appReplyLabel: "பதில்",
    replayBtn: "மீண்டும் சொல்",
    audioUnavailableNotice:
      "தமிழ் ஒலி கிடைக்கவில்லை — பதில் திரையில் காட்டப்பட்டுள்ளது.",
    youLabel: "நீங்கள்",
    appLabel: "ஹிசாப் போல்",
    contractorsHeading: "ஒப்பந்ததாரர் வாரியான கணக்கு",
    allBtn: "அனைத்தும்",
    emptyLedgerTitle: "இன்னும் கணக்குகள் பதிவு செய்யப்படவில்லை",
    emptyLedgerDesc:
      "மைக் அழுத்தி பேசுங்கள் அல்லது கீழே உள்ள எடுத்துக்காட்டை அழுத்தவும்:",
    earnedLabel: "சம்பாதித்தது",
    receivedLabel: "பெற்றது",
    dueLabel: "வர வேண்டியது",
    overpaidLabel: "அதிகம்",
    workDaysSuffix: "வேலை நாட்கள்",
    paymentsSuffix: "பணம் வரவு",
    historyHeading: "நீங்கள் பதிவு செய்த விவரங்கள்",
    viewListLabel: "வரிசைப் பட்டியல்",
    viewMonthLabel: "மாத நாட்காட்டி",
    searchPlaceholder: "ஒப்பந்ததாரர் பெயர் அல்லது தேதியைத் தேடுங்கள்...",
    clearSearchLabel: "தேடலை அழி",
    noSearchResults: "இந்த பெயர் அல்லது தேதியில் பதிவுகள் இல்லை.",
    emptyHistoryDesc:
      "உறுதிப்படுத்தி சேமித்த வேலை மற்றும் பண விவரங்கள் இங்கே வரிசையாகத் தெரியும்.",
    workEntryLabel: "கூலி வேலை",
    paymentEntryLabel: "பெற்ற பணம்",
    monthlySummaryTitle: "மாதாந்திர நிதிச் சுருக்கம்",
    monthEarnedLabel: "மாத சம்பாத்தியம்",
    monthReceivedLabel: "மாத வரவு",
    monthBalanceLabel: "மாத பாக்கி",
    monthNoEntries: "இந்த மாதத்தில் பதிவுகள் எதுவும் இல்லை.",
    selectedDayFilterPrefix: "தேர்ந்தெடுத்த நாள்:",
    showFullMonthBtn: "முழு மாதம் காட்டு",
    weekdaysShort: ["ஞாயி", "திங்", "செவ்", "புத", "வியா", "வெள்", "சனி"],
    months: [
      "ஜனவரி",
      "பிப்ரவரி",
      "மார்ச்",
      "ஏப்ரல்",
      "மே",
      "ஜூன்",
      "ஜூலை",
      "ஆகஸ்ட்",
      "செப்டம்பர்",
      "அக்டோபர்",
      "நவம்பர்",
      "டிசம்பர்",
    ],
    todayWord: "இன்று",
    yesterdayWord: "நேற்று",
    draftPendingHeader: "உறுதிப்படுத்த தயாராக உள்ளது (இன்னும் சேமிக்கவில்லை)",
    contractorFallback: "ஒப்பந்ததாரர் பெயர்",
    editBtn: "மாற்று",
    whichAccountQuestion: "யார் கணக்கில் பதிவு செய்ய வேண்டும்?",
    cancelFullBtn: "வேண்டாம் (ரத்து)",
    cancelBtn: "வேண்டாம்",
    dateLabel: "தேதி",
    earnedWageLabel: "கூலி",
    paidCashLabel: "கொடுத்த பணம்",
    ambiguousPrompt: "இது கூலி சம்பாத்தியமா, அல்லது ஒப்பந்ததாரர் கொடுத்த பணமா?",
    earnedChoiceBtn: "கூலி சம்பாதித்தேன்",
    receivedChoiceSuffix: "கொடுத்தார்",
    amountPlaceholder: "எவ்வளவு கொடுத்தார்? (எ.கா 200)",
    wagePlaceholder: "கூலி எவ்வளவு? (எ.கா 700)",
    okBtn: "சரி",
    pickDatePrompt: "தேதியைத் தேர்ந்தெடுக்கவும்:",
    confirmSaveBtn: "ஆம், பதிவு செய்",
    contractorNameLabel: "ஒப்பந்ததாரர் பெயர்",
    wageRupeesLabel: "கூலி (₹)",
    paidRupeesLabel: "கொடுத்த பணம் (₹)",
    applyChangesBtn: "மாற்றங்களைச் சேர்",
    editEntryTitle: "பதிவு செய்த விவரத்தைத் திருத்து",
    typeFieldLabel: "வகை",
    amountFieldLabel: "தொகை (₹)",
    confirmUpdateLedgerBtn: "உறுதி செய்து கணக்கைப் புதுப்பி",
    deleteEntryBtn: "இந்தப் பதிவை நீக்கு",
    deleteConfirmPrompt: "நிச்சயமாக நீக்கவா?",
    deleteConfirmYes: "ஆம், நீக்கு",
    micDeniedError:
      "மைக் அனுமதி மறுக்கப்பட்டது. அனுமதி கொடுத்து மீண்டும் முயற்சிக்கவும் அல்லது கீழே தட்டச்சு செய்யவும்.",
    micNotFoundError: "மைக் கிடைக்கவில்லை. கீழே தட்டச்சு செய்யவும்.",
    micFailedError:
      "மைக் தொடங்க முடியவில்லை. மீண்டும் முயற்சிக்கவும் அல்லது கீழே தட்டச்சு செய்யவும்.",
    micUnsupportedError:
      "இந்த உலாவியில் மைக் ஆதரவு இல்லை. கீழே தட்டச்சு செய்யவும்.",
    exampleShiftLabel: "வேலை + பணம் பதிவு",
    exampleShiftPhrase:
      "இன்று ரமேஷ் கிட்ட வேலை செய்தேன். கூலி எழுநூறு. இருநூறு கொடுத்தார்.",
    exampleMixedLabel: "தமிழ் + ஆங்கில எண்கள்",
    exampleMixedPhrase: "ரமேஷ் கிட்ட கூலி seven hundred, two hundred கொடுத்தார்.",
    examplePaymentLabel: "பின்னர் வந்த பணம்",
    examplePaymentPhrase: "ரமேஷ் முந்நூறு",
    exampleBalanceLabel: "பாக்கி எவ்வளவு?",
    exampleBalancePhrase: "ரமேஷ் கிட்ட இன்னும் எவ்வளவு வரணும்?",
    exampleHistoryLabel: "வேலை, பண விவரங்கள்",
    exampleHistoryPhrase: "ரமேஷ் கிட்ட என் வேலை, பண விவரங்கள் சொல்லு",
    accountBtn: "கணக்கு",
    signInShort: "உள்நுழை",
    accountTitle: "பயனர் கணக்கு & பாதுகாப்பு",
    signedOutDesc:
      "உங்கள் Google கணக்கில் உள்நுழைந்தால் உங்கள் கூலி மற்றும் பண விவரங்கள் பாதுகாப்பாக கிளவுட்டில் சேமிக்கப்படும்.",
    signInGoogleBtn: "Google மூலம் உள்நுழையவும்",
    signOutBtn: "வெளியேறு",
    verifiedLabel: "சரிபார்க்கப்பட்ட கணக்கு",
    unverifiedWarning: "தரவுத்தள அணுகலுக்கு சரிபார்க்கப்பட்ட மின்னஞ்சல் தேவை.",
    displayNameLabel: "உங்கள் பெயர்",
    saveProfileBtn: "விவரங்களைச் சேமி",
    profileSavedMsg: "சுயவிவரம் புதுப்பிக்கப்பட்டது.",
    syncLocalBtn: "தொலைபேசி பதிவுகளைக் கணக்கில் சேமி",
    syncedMsg: "அனைத்துப் பதிவுகளும் பாதுகாப்பாக ஒத்திசைக்கப்பட்டன.",
    localRecordsFound: "இந்த சாதனத்தில் உள்ளூர் பதிவுகள் உள்ளன:",
    securityNote:
      "உங்கள் தரவு தனிப்பட்டது — உங்கள் சரிபார்க்கப்பட்ட கணக்கிற்கு மட்டுமே அணுகல் உண்டு.",
    cloudSyncedTag: "கிளவுட் ஒத்திசைவு",
    localModeTag: "சாதன சேமிப்பு",
    assistantTabLabel: "AI உதவியாளர்",
    voiceTabLabel: "குரல் பதிவு",
    assistantTitle: "பன்மொழி AI உதவியாளர்",
    assistantSubtitle:
      "உங்கள் மாத வருமானம், பாக்கி மற்றும் கணக்கு விவரங்களை உங்கள் மொழியில் கேளுங்கள்.",
    assistantPlaceholder: "உங்கள் கணக்கு பற்றி இங்கே கேளுங்கள்...",
    assistantListenBtn: "மைக் மூலம் கேளுங்கள்",
    assistantSpeakReply: "கேளுங்கள்",
    assistantClearBtn: "உரையாடலை அழி",
    assistantWelcome:
      "வணக்கம்! இந்த மாத வருமானம், ஒப்பந்ததாரர் பாக்கி அல்லது பதிவு செய்யும் முறை பற்றி தமிழில் கேளுங்கள்.",
    assistantError: "பதில் பெறுவதில் சிக்கல் ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.",
    assistantQuickPrompts: [
      "இந்த மாதம் எவ்வளவு சம்பாதித்தேன், எவ்வளவு கிடைத்தது?",
      "யாரிடம் இருந்து அதிக பாக்கி வர வேண்டும்?",
      "பகுதி பணம் வாங்கிய பிறகு மீதியை எப்படிப் பதிவு செய்வது?",
    ],
    wakeModeTitle: "ஹேண்ட்ஸ்-ஃப்ரீ குரல் ('OK / Hey Hisaab')",
    wakeModeOn: "இயக்கத்தில் உள்ளது",
    wakeModeOff: "நிறுத்தப்பட்டது",
    wakeModeStandbyHint: "காத்திருக்கிறது — \"OK Hisaab\" அல்லது \"Hey Hisaab\" சொல்லுங்கள்",
    wakeModeWakingHint: "கேட்டேன்! இப்போது பேசுங்கள்...",
    wakeModeErrorHint: "இந்த உலாவியில் தொடர் வேக்-வேர்ட் இல்லை — மைக் அழுத்துங்கள்.",
    wakeModeGreeting: "சொல்லுங்கள், கேட்கிறேன்.",
    wakeBrowserNote:
      "ஆப் அல்லது டேப் திறந்திருக்கும் போது / பின்னணியில் வேலை செய்யும் (OS உலாவியை முழுமையாக மூடினால் அல்ல).",
    wakePhraseExamples: "\"OK Hisaab\" · \"Hey Hisaab\" · \"ஹே ஹிசாப்\"",
    liveHeardPrefix: "கேட்டது:",
    savingEntryLabel: "சேமிக்கப்படுகிறது...",
    saveErrorRetry: "சேமிப்பதில் சிக்கல். வரைவு பாதுகாப்பாக உள்ளது — மீண்டும் அழுத்தவும்.",
    overallSummaryLabel: "மொத்த கணக்கு",
    autoSpeakLabel: "தானியங்கி பேச்சு",
    assistantActionApplied: "வரைவு தயார் — கீழே சரிபார்த்து உறுதி செய்யவும்.",
    assistantKeyMissing:
      "AI உரையாடலுக்கு GEMINI_API_KEY அமைக்கப்படவில்லை. உள்ளூர் கணக்கு உதவியாளர் மூலம் பதில் அளிக்கப்பட்டது.",
    assistantOfflineNotice:
      "உள்ளூர் கணக்கு உதவியாளர் முறை — உங்கள் உண்மையான பதிவுகளின் அடிப்படையில் பதில்.",
    downloadPdfBtn: "PDF பதிவிறக்கு",
    pdfModalTitle: "மாதாந்திர PDF அறிக்கை",
    pdfContractorLabel: "ஒப்பந்ததாரர்",
    pdfMonthLabel: "மாதம்",
    pdfDownloadNowBtn: "அச்சிடக்கூடிய PDF பதிவிறக்கு",
    pdfDownloadedNotice: "PDF அறிக்கை பதிவிறக்கப்பட்டது.",
    pdfGeneratingLabel: "PDF உருவாகிறது...",
    pdfDocSubtitle: "கூலி & பண வரவு மாதாந்திர அறிக்கை",
    pdfGeneratedOn: "உருவாக்கிய தேதி:",
    pdfWorkerLabel: "தொழிலாளர்:",
    pdfRunningBalanceLabel: "மொத்த நிலுவை (அனைத்து மாதங்கள்):",
    pdfColDate: "தேதி",
    pdfColType: "விவரம்",
    pdfColEarned: "கூலி (₹)",
    pdfColReceived: "பெற்றது (₹)",
    pdfTotalRowLabel: "மாத மொத்தம்",
    pdfWorkerSign: "தொழிலாளர் கையொப்பம்",
    pdfContractorSign: "ஒப்பந்ததாரர் கையொப்பம்",
    pdfPageLabel: "பக்கம்",
    pdfSettledLabel: "கணக்கு தீர்ந்தது",
    errAmountInvalid: "சரியான தொகையை ரூபாயில் உள்ளிடவும்.",
    errAmountNegativeOrZero: "தொகை பூஜ்ஜியத்தை விட அதிகமாக இருக்க வேண்டும் (எதிர்மறை எண் கூடாது).",
    errWageExceedsMax: "தினசரி கூலி ₹15,000-க்கு மேல் இருக்கக் கூடாது. சரிபார்க்கவும்.",
    errPaymentExceedsMax: "ஒருமுறை செலுத்தும் தொகை ₹1,00,000-க்கு மேல் இருக்கக் கூடாது. சரிபார்க்கவும்.",
    offlineBadge: "ஆஃப்லைன்",
    offlineSyncWarning: "நீங்கள் ஆஃப்லைனில் உள்ளீர்கள் — தரவு சாதனத்தில் சேமிக்கப்படுகிறது, இணையம் வந்ததும் ஒத்திசைக்கப்படும்.",
    backOnlineSyncNotice: "இணையம் திரும்பியது — ஆஃப்லைன் பதிவுகள் ஒத்திசைக்கப்பட்டன.",
    installAppBtn: "ஆப் நிறுவு",
    installModalTitle: "தொலைபேசியில் செயலியாக நிறுவவும்",
    installModalSubtitle: "Android மற்றும் iPhone முகப்புத் திரையில் நிறுவி ஆஃப்லைனிலும் பயன்படுத்துங்கள்.",
    installAndroidNowBtn: "இப்போது நிறுவவும்",
    installIosTitle: "iPhone / iPad (Safari)-இல் நிறுவுவது எப்படி",
    installIosStep1: "Safari-இல் கீழே உள்ள Share பொத்தானை (மேல் அம்புக்குறி பெட்டி) அழுத்தவும்.",
    installIosStep2: "கீழே நகர்த்தி 'Add to Home Screen' என்பதைத் தட்டவும்.",
    installIosStep3: "மேல் வலதுபுறம் 'Add' என்பதைத் தட்டவும்.",
    installAndroidTitle: "Android (Chrome)-இல் நிறுவுவது எப்படி",
    installAndroidStep1: "மேல் வலதுபுறத்தில் உள்ள 3 புள்ளி மெனுவை (⋮) தட்டவும்.",
    installAndroidStep2: "'Install app' அல்லது 'Add to Home screen' என்பதைத் தேர்ந்தெடுக்கவும்.",
    installOfflineReadyNote: "நிறுவிய பிறகு இணையம் இல்லாமலும் உங்கள் கூலி கணக்கு வேலை செய்யும்.",
    rangeAllLabel: "அனைத்தும்",
    rangeMonthLabel: "மாதம்",
    rangeLast3MonthsLabel: "கடந்த 3 மாதங்கள்",
    rangeLast6MonthsLabel: "கடந்த 6 மாதங்கள்",
    rangeSummaryLabel: "தேர்ந்தெடுத்த கால சுருக்கம்",
    noRangeResults: "தேர்ந்தெடுத்த காலம் அல்லது வடிகட்டியில் பதிவுகள் இல்லை.",
    authTabSignIn: "உள்நுழைக",
    authTabCreate: "புதிய கணக்கு",
    authEmailLabel: "மின்னஞ்சல்",
    authEmailPlaceholder: "name@example.com",
    authPasswordLabel: "கடவுச்சொல்",
    authPasswordPlaceholder: "குறைந்தது 6 எழுத்துகள்",
    authNameLabel: "முழு பெயர்",
    authNamePlaceholder: "எ.கா. ராஜு",
    signInEmailBtn: "மின்னஞ்சல் மூலம் உள்நுழையவும்",
    createAccountBtn: "கணக்கை உருவாக்கவும்",
    forgotPasswordLink: "கடவுச்சொல் மறந்துவிட்டதா?",
    forgotPasswordTitle: "கடவுச்சொல் மீட்டமைப்பு",
    forgotPasswordDesc: "உங்கள் மின்னஞ்சலை உள்ளிடவும். புதிய கடவுச்சொல் அமைக்க இணைப்பு அனுப்புவோம்.",
    sendResetBtn: "மீட்டமைப்பு இணைப்பு அனுப்பு",
    resetSentMsg: "கடவுச்சொல் மீட்டமைப்பு மின்னஞ்சல் அனுப்பப்பட்டது. Inbox மற்றும் Spam-ஐ சரிபார்க்கவும்.",
    backToSignInBtn: "உள்நுழைவுக்குத் திரும்பு",
    orDivider: "அல்லது",
    verifyEmailPrompt: "கிளவுட் ஒத்திசைவைத் தொடங்க உங்கள் மின்னஞ்சலில் உள்ள சரிபார்ப்பு இணைப்பை அழுத்தவும்.",
    resendVerificationBtn: "சரிபார்ப்பு மின்னஞ்சலை மீண்டும் அனுப்பு",
    verificationSentMsg: "சரிபார்ப்பு மின்னஞ்சல் அனுப்பப்பட்டது.",
    refreshVerificationBtn: "சரிபார்த்துவிட்டேன் — புதுப்பி",
    authErrInvalidEmail: "சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.",
    authErrInvalidCredential: "மின்னஞ்சல் அல்லது கடவுச்சொல் தவறானது.",
    authErrEmailInUse: "இந்த மின்னஞ்சலில் ஏற்கனவே கணக்கு உள்ளது. உள்நுழையவும்.",
    authErrWeakPassword: "கடவுச்சொல் குறைந்தது 6 எழுத்துகளாக இருக்க வேண்டும்.",
    authErrTooManyRequests: "பல முயற்சிகள். சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.",
    authErrOperationDisabled: "Firebase Console-இல் Email/Password உள்நுழைவை இயக்கவும் அல்லது Google மூலம் உள்நுழையவும்.",
    authErrNetwork: "இணைய இணைப்பு இல்லை. நெட்வொர்க்கைச் சரிபார்க்கவும்.",
    authErrGeneric: "உள்நுழைவு தோல்வியடைந்தது. மீண்டும் முயற்சிக்கவும்.",
    quickAddBtn: "+ பதிவு சேர்",
    quickEntryTitle: "விரைவு கூலி / பணம் பதிவு",
    quickEntryContractorPlaceholder: "ஒப்பந்ததாரர் பெயர் (எ.கா. ரமேஷ்)",
    payDueBtn: "பாக்கி பதிவு",
    shareSummaryBtn: "பகிர்",
    copiedSummaryNotice: "கணக்கு சுருக்கம் நகலெடுக்கப்பட்டது.",
    receivedRatioLabel: "பெற்ற விகிதம்",
    micTooltipTitle: "இப்படி பேசிப் பாருங்கள் (தட்டிச் சோதிக்கவும்):",
    micTooltipHint: "மைக் பொத்தானை அழுத்திப் பிடித்தால் இந்த உதாரணங்கள் தெரியும்",
    micTooltipExamples: [
      "ராமு 500 கொடுத்தார்",
      "ரவி கிட்ட கூலி 700",
      "இன்று ரமேஷ் கிட்ட வேலை செய்தேன், கூலி 800, 300 கொடுத்தார்",
      "ரமேஷ் கிட்ட இன்னும் எவ்வளவு வரணும்?",
    ],
    swipeHintLabel: "திருத்த வலப்பக்கம் · நீக்க இடப்பக்கம் ஸ்வைப் செய்யவும்",
    deleteShortLabel: "நீக்கு",
    assistantReviewDraftBtn: "வரைவைப் பார்த்து சேமி",
    assistantFollowUpChips: [
      "இந்த மாத மொத்த கணக்கு காட்டு",
      "யாரிடம் அதிக பாக்கி உள்ளது?",
      "ரமேஷ் கிட்ட கூலி 700 பதிவு செய்",
    ],
    weeklySummaryBtn: "வாரச் சுருக்கம்",
    weeklySummaryTitle: "வாரச் சுருக்கம் (கடந்த 7 நாட்கள்)",
    weeklyLast7DaysLabel: "கடந்த 7 நாட்கள்",
    weeklyNoEntries: "கடந்த 7 நாட்களில் பதிவுகள் எதுவும் இல்லை.",
    weeklyFilterListBtn: "7 நாள் பட்டியல் காட்டு",
    weeklyShowAllBtn: "அனைத்தும் காட்டு",
    weeklySpeakBtn: "கேளுங்கள்",
    rangeLast7DaysLabel: "கடந்த 7 நாட்கள்",
    micCancelBtn: "ரத்து",
    speechSpeedNormalLabel: "1x இயல்பு",
    speechSpeedClearLabel: "0.85x தெளிவு",
    voiceAutoSpeakOn: "குரல்: ஆன்",
    voiceAutoSpeakOff: "மியூட்",
    voiceDidntCatchNotice: "குரல் தெளிவாகக் கேட்கவில்லை. மைக் அழுத்தி மீண்டும் பேசுங்கள்.",
  },
  mr: {
    brandTitle: "हिसाब बोल",
    navVoice: "व्हॉइस नोंद",
    navAssistant: "AI सहाय्यक",
    navContractors: "ठेकेदार हिशोब",
    navHistory: "नोंदवलेला तपशील",
    setupBtn: "सेटअप",
    heroTitle: "बोलून मजुरीचा हिशोब लिहा",
    heroSubtitle:
      "मराठी किंवा इंग्रजी अंकांत मजुरी, पैसे व बाकी विचारा.",
    languageLabel: "भाषा (Language)",
    statusListening: "ऐकत आहे... बोला",
    statusProcessing: "समजून घेत आहे...",
    statusSpeaking: "बोलत आहे (माइक थांबवला आहे)",
    statusIdle: "तयार आहे — माइक दाबा",
    stopBtn: "थांबवा",
    micTapToSpeak: "माइक दाबून बोला",
    micDoneSpeaking: "बोलून झाले (पाठवा)",
    micListeningMobile: "थांबवा (ऐकत आहे)",
    micStopAndSpeak: "थांबवून बोला",
    tapToReply: "उत्तर देण्यासाठी येथे दाबा",
    retryBtn: "पुन्हा प्रयत्न करा",
    closeBtn: "बंद करा",
    typePlaceholder: "किंवा येथे मराठीत टाइप करा...",
    sendLabel: "पाठवा",
    appReplyLabel: "अॅपचे उत्तर",
    replayBtn: "पुन्हा सांगा",
    audioUnavailableNotice:
      "मराठी ऑडिओ उपलब्ध नाही — उत्तर स्क्रीनवर दाखवले आहे.",
    youLabel: "तुम्ही",
    appLabel: "हिसाब बोल",
    contractorsHeading: "ठेकेदारानुसार हिशोब",
    allBtn: "सर्व",
    emptyLedgerTitle: "अजून कोणतेही खाते नोंदवलेले नाही",
    emptyLedgerDesc:
      "माइक दाबून बोला किंवा खालील उदाहरण दाबून तपासा:",
    earnedLabel: "कमावलेली मजुरी",
    receivedLabel: "मिळालेले पैसे",
    dueLabel: "येणे बाकी",
    overpaidLabel: "जास्त मिळाले",
    workDaysSuffix: "कामाचे दिवस",
    paymentsSuffix: "पेमेंट",
    historyHeading: "तुम्ही नोंदवलेले तपशील",
    viewListLabel: "क्रमाने यादी",
    viewMonthLabel: "महिन्याचे कॅलेंडर",
    searchPlaceholder: "ठेकेदाराचे नाव किंवा तारीख शोधा...",
    clearSearchLabel: "शोध साफ करा",
    noSearchResults: "या नावाची किंवा तारखेची नोंद सापडली नाही.",
    emptyHistoryDesc:
      "निश्चित करून सेव्ह केलेले काम आणि पेमेंट येथे क्रमाने दिसतील.",
    workEntryLabel: "मजुरी काम",
    paymentEntryLabel: "मिळालेले पैसे",
    monthlySummaryTitle: "महिन्याचा आर्थिक सारांश",
    monthEarnedLabel: "महिन्याची कमाई",
    monthReceivedLabel: "महिन्यात मिळाले",
    monthBalanceLabel: "महिन्याची बाकी",
    monthNoEntries: "या महिन्यात कोणतीही नोंद नाही.",
    selectedDayFilterPrefix: "निवडलेला दिवस:",
    showFullMonthBtn: "संपूर्ण महिना पहा",
    weekdaysShort: ["रवि", "सोम", "मंगळ", "बुध", "गुरू", "शुक्र", "शनि"],
    months: [
      "जानेवारी",
      "फेब्रुवारी",
      "मार्च",
      "एप्रिल",
      "मे",
      "जून",
      "जुलै",
      "ऑगस्ट",
      "सप्टेंबर",
      "ऑक्टोबर",
      "नोव्हेंबर",
      "डिसेंबर",
    ],
    todayWord: "आज",
    yesterdayWord: "काल",
    draftPendingHeader: "निश्चितीसाठी तयार तपशील (अजून सेव्ह नाही)",
    contractorFallback: "ठेकेदाराचे नाव",
    editBtn: "बदला",
    whichAccountQuestion: "कोणाच्या खात्यात नोंद करायची?",
    cancelFullBtn: "नको (रद्द)",
    cancelBtn: "नको",
    dateLabel: "तारीख",
    earnedWageLabel: "मजुरी",
    paidCashLabel: "दिलेले पैसे",
    ambiguousPrompt: "ही मजुरीची कमाई आहे, की ठेकेदाराने दिलेले पैसे?",
    earnedChoiceBtn: "मजुरी कमावली",
    receivedChoiceSuffix: "ने दिले",
    amountPlaceholder: "किती दिले? (उदा. 200)",
    wagePlaceholder: "मजुरी किती झाली? (उदा. 700)",
    okBtn: "ठीक",
    pickDatePrompt: "तारीख निवडा:",
    confirmSaveBtn: "होय, नोंद करा",
    contractorNameLabel: "ठेकेदाराचे नाव",
    wageRupeesLabel: "मजुरी (₹)",
    paidRupeesLabel: "मिळालेले पैसे (₹)",
    applyChangesBtn: "बदल लागू करा",
    editEntryTitle: "नोंदवलेला तपशील दुरुस्त करा",
    typeFieldLabel: "प्रकार",
    amountFieldLabel: "रक्कम (₹)",
    confirmUpdateLedgerBtn: "निश्चित करून हिशोब अपडेट करा",
    deleteEntryBtn: "ही नोंद हटवा",
    deleteConfirmPrompt: "नक्की हटवायचे का?",
    deleteConfirmYes: "होय, हटवा",
    micDeniedError:
      "माइकची परवानगी नाकारली आहे. परवानगी देऊन पुन्हा प्रयत्न करा किंवा खाली टाइप करा.",
    micNotFoundError: "माइक सापडला नाही. खाली टाइप करून नोंद करा.",
    micFailedError:
      "माइक सुरू होऊ शकला नाही. पुन्हा प्रयत्न करा किंवा खाली टाइप करा.",
    micUnsupportedError:
      "या ब्राउझरमध्ये माइक सपोर्ट नाही. खाली टाइप करून नोंद करा.",
    exampleShiftLabel: "काम + पेमेंट नोंद",
    exampleShiftPhrase:
      "आज रमेशकडे काम केले. मजुरी सातशे. दोनशे दिले.",
    exampleMixedLabel: "मराठी + इंग्रजी अंक",
    exampleMixedPhrase: "रमेशकडे मजुरी seven hundred, two hundred दिले.",
    examplePaymentLabel: "नंतर मिळालेले पैसे",
    examplePaymentPhrase: "रमेश तीनशे",
    exampleBalanceLabel: "किती बाकी आहे?",
    exampleBalancePhrase: "रमेशकडून अजून किती येणे बाकी आहे?",
    exampleHistoryLabel: "काम व पेमेंट तपशील",
    exampleHistoryPhrase: "रमेशकडचा माझा काम आणि पेमेंटचा तपशील सांग",
    accountBtn: "खाते",
    signInShort: "साइन इन",
    accountTitle: "वापरकर्ता खाते आणि सुरक्षा",
    signedOutDesc:
      "तुमच्या Google खात्याने साइन इन करा म्हणजे तुमचा मजुरी आणि पेमेंटचा हिशोब क्लाउडमध्ये सुरक्षित राहील.",
    signInGoogleBtn: "Google ने साइन इन करा",
    signOutBtn: "साइन आउट",
    verifiedLabel: "सत्यापित खाते",
    unverifiedWarning: "क्लाउड डेटाबेससाठी सत्यापित ईमेल आवश्यक आहे.",
    displayNameLabel: "तुमचे नाव",
    saveProfileBtn: "प्रोफाइल सेव्ह करा",
    profileSavedMsg: "प्रोफाइल अपडेट झाले.",
    syncLocalBtn: "फोनमधील नोंदी खात्यात सिंक करा",
    syncedMsg: "सर्व नोंदी सुरक्षितपणे सिंक झाल्या.",
    localRecordsFound: "या फोनवर स्थानिक नोंदी आहेत:",
    securityNote:
      "तुमचा डेटा पूर्णपणे खाजगी आहे — फक्त तुमच्या सत्यापित खात्यालाच प्रवेश आहे.",
    cloudSyncedTag: "क्लाउड सिंक सुरू",
    localModeTag: "डिव्हाइस स्टोरेज",
    assistantTabLabel: "AI सहाय्यक",
    voiceTabLabel: "व्हॉइस नोंद",
    assistantTitle: "बहुभाषिक AI सहाय्यक",
    assistantSubtitle:
      "तुमच्या महिन्याची कमाई, बाकी पैसे आणि नोंदींबद्दल मराठीत विचारा.",
    assistantPlaceholder: "तुमच्या हिशोबाबद्दल येथे विचारा...",
    assistantListenBtn: "माइकने विचारा",
    assistantSpeakReply: "ऐका",
    assistantClearBtn: "चॅट साफ करा",
    assistantWelcome:
      "नमस्कार! या महिन्याची कमाई, ठेकेदाराकडे बाकी असलेले पैसे किंवा नोंद करण्याची पद्धत मराठीत विचारा.",
    assistantError: "उत्तर मिळवण्यात अडचण आली. कृपया पुन्हा प्रयत्न करा.",
    assistantQuickPrompts: [
      "या महिन्यात एकूण किती कमाई आणि पेमेंट झाले?",
      "कोणत्या ठेकेदाराकडून सर्वाधिक येणे बाकी आहे?",
      "अर्धे पैसे नंतर मिळाल्यावर नोंद कशी करावी?",
    ],
    wakeModeTitle: "हँड्स-फ्री व्हॉइस ('OK / Hey Hisaab')",
    wakeModeOn: "सुरू आहे",
    wakeModeOff: "बंद",
    wakeModeStandbyHint: "स्टँडबायवर ऐकत आहे — \"OK Hisaab\" किंवा \"Hey Hisaab\" म्हणा",
    wakeModeWakingHint: "ऐकले! आता तुमचे काम बोला...",
    wakeModeErrorHint: "या ब्राउझरमध्ये सतत वेक-वर्ड सपोर्ट नाही — माइक दाबा.",
    wakeModeGreeting: "बोला, मी ऐकत आहे.",
    wakeBrowserNote:
      "अॅप किंवा टॅब उघडा असताना / बॅकग्राउंडमध्ये काम करते (OS ने ब्राउझर पूर्ण बंद केल्यास नाही).",
    wakePhraseExamples: "\"OK Hisaab\" · \"Hey Hisaab\" · \"हे हिशोब\"",
    liveHeardPrefix: "ऐकलेले:",
    savingEntryLabel: "सेव्ह होत आहे...",
    saveErrorRetry: "सेव्ह करताना अडचण आली. ड्राफ्ट इथेच आहे — पुन्हा दाबा.",
    overallSummaryLabel: "एकूण हिशोब",
    autoSpeakLabel: "ऑटो-स्पीक",
    assistantActionApplied: "ड्राफ्ट तयार आहे — खाली तपासून निश्चित करा.",
    assistantKeyMissing:
      "AI चॅटसाठी GEMINI_API_KEY सेट नाही. स्थानिक हिशोब सहाय्यक मोडमधून उत्तर दिले आहे.",
    assistantOfflineNotice:
      "स्थानिक लेजर सहाय्यक मोड — तुमच्या प्रत्यक्ष नोंदींवर आधारित उत्तर.",
    downloadPdfBtn: "PDF डाउनलोड",
    pdfModalTitle: "मासिक PDF स्टेटमेंट",
    pdfContractorLabel: "ठेकेदार",
    pdfMonthLabel: "महिना",
    pdfDownloadNowBtn: "प्रिंट करण्यायोग्य PDF डाउनलोड करा",
    pdfDownloadedNotice: "PDF स्टेटमेंट डाउनलोड झाले.",
    pdfGeneratingLabel: "PDF तयार होत आहे...",
    pdfDocSubtitle: "मजुरी व पेमेंट मासिक विवरण",
    pdfGeneratedOn: "तयार तारीख:",
    pdfWorkerLabel: "कामगार:",
    pdfRunningBalanceLabel: "आतापर्यंतची एकूण बाकी (सर्व महिने):",
    pdfColDate: "तारीख",
    pdfColType: "तपशील",
    pdfColEarned: "मजुरी (₹)",
    pdfColReceived: "मिळालेले (₹)",
    pdfTotalRowLabel: "महिन्याची बेरीज",
    pdfWorkerSign: "कामगाराची सही",
    pdfContractorSign: "ठेकेदाराची सही",
    pdfPageLabel: "पान",
    pdfSettledLabel: "हिशोब पूर्ण",
    errAmountInvalid: "कृपया योग्य रक्कम रुपयांत टाका.",
    errAmountNegativeOrZero: "रक्कम शून्यापेक्षा जास्त असावी (उणे अंक चालणार नाहीत).",
    errWageExceedsMax: "दैनिक मजुरी ₹15,000 पेक्षा जास्त असू शकत नाही. कृपया तपासा.",
    errPaymentExceedsMax: "एका वेळचे पेमेंट ₹1,00,000 पेक्षा जास्त असू शकत नाही. कृपया तपासा.",
    offlineBadge: "ऑफलाइन",
    offlineSyncWarning: "तुम्ही ऑफलाइन आहात — नोंदी फोनवर सुरक्षित राहतील आणि इंटरनेट आल्यावर सिंक होतील.",
    backOnlineSyncNotice: "इंटरनेट पुन्हा सुरू झाले — ऑफलाइन नोंदी खात्यात सिंक केल्या आहेत.",
    installAppBtn: "अॅप घ्या",
    installModalTitle: "फोनवर अॅप म्हणून इंस्टॉल करा",
    installModalSubtitle: "Android आणि iPhone होम स्क्रीनवर जोडून ऑफलाइन असतानाही वापरा.",
    installAndroidNowBtn: "आत्ताच इंस्टॉल करा",
    installIosTitle: "iPhone / iPad (Safari) वर इंस्टॉल कसे करावे",
    installIosStep1: "Safari मधील खालच्या Share बटणावर (वर बाण असलेला बॉक्स) टॅप करा.",
    installIosStep2: "खाली स्क्रोल करून 'Add to Home Screen' निवडा.",
    installIosStep3: "वर उजवीकडे 'Add' वर टॅप करा.",
    installAndroidTitle: "Android (Chrome) वर इंस्टॉल कसे करावे",
    installAndroidStep1: "ब्राउझरमध्ये वर उजवीकडे ३ टिंबांच्या मेनूवर (⋮) टॅप करा.",
    installAndroidStep2: "'Install app' किंवा 'Add to Home screen' निवडा.",
    installOfflineReadyNote: "इंस्टॉल केल्यावर इंटरनेट नसतानाही तुमचा मजुरी हिशोब काम करेल.",
    rangeAllLabel: "सर्व",
    rangeMonthLabel: "महिना",
    rangeLast3MonthsLabel: "मागील 3 महिने",
    rangeLast6MonthsLabel: "मागील 6 महिने",
    rangeSummaryLabel: "निवडलेल्या कालावधीचा सारांश",
    noRangeResults: "निवडलेल्या कालावधीत किंवा फिल्टरमध्ये कोणतीही नोंद नाही.",
    authTabSignIn: "साइन इन",
    authTabCreate: "नवीन खाते",
    authEmailLabel: "ईमेल",
    authEmailPlaceholder: "name@example.com",
    authPasswordLabel: "पासवर्ड",
    authPasswordPlaceholder: "किमान 6 अक्षरे",
    authNameLabel: "तुमचे पूर्ण नाव",
    authNamePlaceholder: "उदा. राजू",
    signInEmailBtn: "ईमेलने साइन इन करा",
    createAccountBtn: "खाते तयार करा",
    forgotPasswordLink: "पासवर्ड विसरलात?",
    forgotPasswordTitle: "पासवर्ड रीसेट करा",
    forgotPasswordDesc: "तुमचा ईमेल टाका, आम्ही नवीन पासवर्ड सेट करण्याची लिंक पाठवू.",
    sendResetBtn: "रीसेट लिंक पाठवा",
    resetSentMsg: "पासवर्ड रीसेट ईमेल पाठवला आहे. तुमचा इनबॉक्स आणि स्पॅम तपासा.",
    backToSignInBtn: "साइन इन वर परत जा",
    orDivider: "किंवा",
    verifyEmailPrompt: "क्लाउड सिंक सुरू करण्यासाठी ईमेलमधील व्हेरिफिकेशन लिंकवर क्लिक करा.",
    resendVerificationBtn: "व्हेरिफिकेशन ईमेल पुन्हा पाठवा",
    verificationSentMsg: "व्हेरिफिकेशन ईमेल पाठवला आहे.",
    refreshVerificationBtn: "सत्यापित केले — रिफ्रेश करा",
    authErrInvalidEmail: "कृपया वैध ईमेल पत्ता टाका.",
    authErrInvalidCredential: "ईमेल किंवा पासवर्ड चुकीचा आहे.",
    authErrEmailInUse: "या ईमेलवर आधीच खाते आहे. कृपया साइन इन करा.",
    authErrWeakPassword: "पासवर्ड किमान 6 अक्षरांचा असावा.",
    authErrTooManyRequests: "खूप प्रयत्न झाले. थोड्या वेळाने पुन्हा प्रयत्न करा.",
    authErrOperationDisabled: "Firebase कन्सोलमध्ये Email/Password सुरू करा किंवा Google ने साइन इन करा.",
    authErrNetwork: "इंटरनेट कनेक्शन नाही. नेटवर्क तपासा.",
    authErrGeneric: "साइन इन अयशस्वी झाले. कृपया पुन्हा प्रयत्न करा.",
    quickAddBtn: "+ नवीन नोंद",
    quickEntryTitle: "झटपट मजुरी / पेमेंट नोंद",
    quickEntryContractorPlaceholder: "ठेकेदाराचे नाव (उदा. रमेश)",
    payDueBtn: "बाकी भरा",
    shareSummaryBtn: "शेअर करा",
    copiedSummaryNotice: "हिशोबाचा सारांश कॉपी झाला.",
    receivedRatioLabel: "मिळालेली रक्कम",
    micTooltipTitle: "असे बोलून पहा (टॅप करून तपासा):",
    micTooltipHint: "माइक बटण दाबून धरल्यास ही उदाहरणे दिसतात",
    micTooltipExamples: [
      "रामूने 500 दिले",
      "रवीकडे मजुरी 700",
      "आज रमेशकडे काम केले, मजुरी 800, 300 दिले",
      "रमेशकडून अजून किती येणे बाकी आहे?",
    ],
    swipeHintLabel: "बदलण्यासाठी उजवीकडे · हटवण्यासाठी डावीकडे स्वाइप करा",
    deleteShortLabel: "हटवा",
    assistantReviewDraftBtn: "ड्राफ्ट तपासा व सेव्ह करा",
    assistantFollowUpChips: [
      "या महिन्याची एकूण कमाई सांग",
      "सर्वाधिक बाकी कोणाकडे आहे?",
      "रमेशकडे मजुरी 700 नोंदव",
    ],
    weeklySummaryBtn: "साप्ताहिक सारांश",
    weeklySummaryTitle: "साप्ताहिक सारांश (मागील 7 दिवस)",
    weeklyLast7DaysLabel: "मागील 7 दिवस",
    weeklyNoEntries: "मागील 7 दिवसांत कोणतीही नोंद नाही.",
    weeklyFilterListBtn: "7 दिवसांची यादी पहा",
    weeklyShowAllBtn: "सर्व नोंदी पहा",
    weeklySpeakBtn: "ऐका",
    rangeLast7DaysLabel: "मागील 7 दिवस",
    micCancelBtn: "रद्द",
    speechSpeedNormalLabel: "1x सामान्य",
    speechSpeedClearLabel: "0.85x स्पष्ट",
    voiceAutoSpeakOn: "आवाज: सुरू",
    voiceAutoSpeakOff: "म्यूट",
    voiceDidntCatchNotice: "आवाज स्पष्ट ऐकू आला नाही. माइक दाबून पुन्हा बोला.",
  },
  en: {
    brandTitle: "Hisaab Bol",
    navVoice: "Voice Entry",
    navAssistant: "AI Assistant",
    navContractors: "Contractors",
    navHistory: "Ledger",
    setupBtn: "Setup",
    heroTitle: "Speak to record your daily wages",
    heroSubtitle:
      "Speak in regional languages or English to record shifts, payments, and balances.",
    languageLabel: "Language",
    statusListening: "Listening... speak now",
    statusProcessing: "Understanding...",
    statusSpeaking: "Speaking (mic paused)",
    statusIdle: "Ready — tap mic to speak",
    stopBtn: "Stop",
    micTapToSpeak: "Tap Mic & Speak",
    micDoneSpeaking: "Done Speaking (Send)",
    micListeningMobile: "Stop (Listening)",
    micStopAndSpeak: "Stop & Speak",
    tapToReply: "Tap here to reply",
    retryBtn: "Try Again",
    closeBtn: "Close",
    typePlaceholder: "Or type your wage/payment entry in English...",
    sendLabel: "Send",
    appReplyLabel: "App Reply",
    replayBtn: "Repeat",
    audioUnavailableNotice:
      "Audio playback unavailable — reply shown on screen.",
    youLabel: "You",
    appLabel: "Hisaab Bol",
    contractorsHeading: "Contractor Balances",
    allBtn: "All",
    emptyLedgerTitle: "No contractor accounts yet",
    emptyLedgerDesc:
      "Tap the microphone button and speak, or tap one of these examples:",
    earnedLabel: "Earned",
    receivedLabel: "Received",
    dueLabel: "Due",
    overpaidLabel: "Overpaid",
    workDaysSuffix: "shifts",
    paymentsSuffix: "payments",
    historyHeading: "Details You Recorded",
    viewListLabel: "List View",
    viewMonthLabel: "Monthly Calendar",
    searchPlaceholder: "Search by contractor name or date...",
    clearSearchLabel: "Clear search",
    noSearchResults: "No records matched this name or date.",
    emptyHistoryDesc:
      "Confirmed work shifts and payments will appear here in chronological order.",
    workEntryLabel: "Work Shift",
    paymentEntryLabel: "Payment Received",
    monthlySummaryTitle: "Monthly Financial Overview",
    monthEarnedLabel: "Month Earnings",
    monthReceivedLabel: "Month Payments",
    monthBalanceLabel: "Month Net Due",
    monthNoEntries: "No entries recorded for this month.",
    selectedDayFilterPrefix: "Selected day:",
    showFullMonthBtn: "Show Full Month",
    weekdaysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    months: [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ],
    todayWord: "Today",
    yesterdayWord: "Yesterday",
    draftPendingHeader: "Ready to Confirm (Not Saved Yet)",
    contractorFallback: "Contractor Name",
    editBtn: "Edit",
    whichAccountQuestion: "Which contractor account should this go under?",
    cancelFullBtn: "No (Cancel)",
    cancelBtn: "Cancel",
    dateLabel: "Date",
    earnedWageLabel: "Wage Earned",
    paidCashLabel: "Paid Cash",
    ambiguousPrompt: "Did you earn this wage, or did the contractor pay you?",
    earnedChoiceBtn: "Earned Wage",
    receivedChoiceSuffix: "Paid",
    amountPlaceholder: "How much paid? (e.g. 200)",
    wagePlaceholder: "How much wage? (e.g. 700)",
    okBtn: "OK",
    pickDatePrompt: "Choose the date:",
    confirmSaveBtn: "Yes, Save Entry",
    contractorNameLabel: "Contractor Name",
    wageRupeesLabel: "Wage (₹)",
    paidRupeesLabel: "Paid (₹)",
    applyChangesBtn: "Apply Changes",
    editEntryTitle: "Edit Saved Entry",
    typeFieldLabel: "Type",
    amountFieldLabel: "Amount (₹)",
    confirmUpdateLedgerBtn: "Confirm & Update Ledger",
    deleteEntryBtn: "Delete This Entry",
    deleteConfirmPrompt: "Delete this entry?",
    deleteConfirmYes: "Yes, Delete",
    micDeniedError:
      "Microphone permission was denied. Allow mic access and retry, or type below.",
    micNotFoundError: "No microphone found. Type below to record entries.",
    micFailedError:
      "Could not start microphone. Please retry or type below.",
    micUnsupportedError:
      "Microphone recording is not supported in this browser. Type below.",
    exampleShiftLabel: "Record Shift + Pay",
    exampleShiftPhrase:
      "Worked for Ramesh today. Wage 700, paid 200.",
    exampleMixedLabel: "English Words",
    exampleMixedPhrase: "Ramesh coolie seven hundred, two hundred paid.",
    examplePaymentLabel: "Later Payment",
    examplePaymentPhrase: "Ramesh 300",
    exampleBalanceLabel: "Check Balance",
    exampleBalancePhrase: "How much is due from Ramesh?",
    exampleHistoryLabel: "Wage History",
    exampleHistoryPhrase: "Tell me my work and payment details with Ramesh",
    accountBtn: "Account",
    signInShort: "Sign In",
    accountTitle: "User Account & Data Security",
    signedOutDesc:
      "Sign in with your verified Google account to safely back up your wage ledger and access it across devices.",
    signInGoogleBtn: "Sign in with Google",
    signOutBtn: "Sign Out",
    verifiedLabel: "Verified Account",
    unverifiedWarning:
      "A verified email is required for cloud ledger authorization.",
    displayNameLabel: "Display Name",
    saveProfileBtn: "Save Profile",
    profileSavedMsg: "Profile saved.",
    syncLocalBtn: "Sync Device Entries to Account",
    syncedMsg: "All entries safely synced to your account.",
    localRecordsFound: "Unsynced entries found on this device:",
    securityNote:
      "Your ledger is strictly private and protected by owner-only authorization rules.",
    cloudSyncedTag: "Cloud Synced",
    localModeTag: "Device Storage",
    assistantTabLabel: "AI Assistant",
    voiceTabLabel: "Voice Entry",
    assistantTitle: "Multi-Region AI Assistant",
    assistantSubtitle:
      "Ask about your monthly totals, contractor dues, or wage records in your chosen language.",
    assistantPlaceholder: "Ask about your wages, payments, or balance...",
    assistantListenBtn: "Ask by Voice",
    assistantSpeakReply: "Listen",
    assistantClearBtn: "Clear Chat",
    assistantWelcome:
      "Hello! Ask me about your monthly earnings, contractor balances, or how to log split payments in any supported language.",
    assistantError: "Could not reach the AI assistant. Please try again.",
    assistantQuickPrompts: [
      "What are my total earnings and payments this month?",
      "Which contractor currently owes me the most?",
      "How do I record a partial payment received days later?",
    ],
    wakeModeTitle: "Hands-Free Wake ('OK / Hey Hisaab')",
    wakeModeOn: "Standby On",
    wakeModeOff: "Off",
    wakeModeStandbyHint: "Standing by — say \"OK Hisaab\" or \"Hey Hisaab\"",
    wakeModeWakingHint: "Listening to your command...",
    wakeModeErrorHint: "Continuous wake word is unavailable here — tap the mic.",
    wakeModeGreeting: "Yes, I am listening.",
    wakeBrowserNote:
      "Stays active while the tab is open or backgrounded with audio standby; mobile OSes stop web speech if the browser app itself is force-closed.",
    wakePhraseExamples: "\"OK Hisaab\" · \"Hey Hisaab\" · \"Hisaab Bol\"",
    liveHeardPrefix: "Hearing:",
    savingEntryLabel: "Saving...",
    saveErrorRetry: "Could not save yet. Your draft is still here — please tap confirm again.",
    overallSummaryLabel: "Overall Ledger",
    autoSpeakLabel: "Auto-Speak",
    assistantActionApplied: "Draft ready below — review and confirm.",
    assistantKeyMissing:
      "GEMINI_API_KEY is not configured. Replied using the built-in offline ledger assistant.",
    assistantOfflineNotice:
      "Built-in ledger assistant mode — answers directly from your confirmed records.",
    downloadPdfBtn: "Download PDF",
    pdfModalTitle: "Monthly PDF Statement",
    pdfContractorLabel: "Contractor",
    pdfMonthLabel: "Month",
    pdfDownloadNowBtn: "Download Printable PDF",
    pdfDownloadedNotice: "PDF statement downloaded.",
    pdfGeneratingLabel: "Generating PDF...",
    pdfDocSubtitle: "Monthly Work & Payment Statement",
    pdfGeneratedOn: "Generated on:",
    pdfWorkerLabel: "Worker:",
    pdfRunningBalanceLabel: "Cumulative All-Time Balance:",
    pdfColDate: "Date",
    pdfColType: "Details",
    pdfColEarned: "Earned (₹)",
    pdfColReceived: "Received (₹)",
    pdfTotalRowLabel: "Month Total",
    pdfWorkerSign: "Worker Signature",
    pdfContractorSign: "Contractor Signature",
    pdfPageLabel: "Page",
    pdfSettledLabel: "Settled",
    errAmountInvalid: "Please enter a valid rupee amount.",
    errAmountNegativeOrZero: "Amount must be greater than zero (negative values are not allowed).",
    errWageExceedsMax: "Daily wage cannot exceed ₹15,000. Please verify the amount.",
    errPaymentExceedsMax: "A single payment entry cannot exceed ₹1,00,000. Please verify the amount.",
    offlineBadge: "Offline",
    offlineSyncWarning: "You are offline — entries are saved locally and will sync automatically once connectivity returns.",
    backOnlineSyncNotice: "Back online — offline entries synced to your account.",
    installAppBtn: "Install App",
    installModalTitle: "Install Hisaab Bol App",
    installModalSubtitle: "Add to your Android or iPhone home screen for instant launch and offline site access.",
    installAndroidNowBtn: "Install App Now",
    installIosTitle: "Install on iPhone / iPad (Safari)",
    installIosStep1: "Tap the Share button at the bottom of Safari (square with up arrow).",
    installIosStep2: "Scroll down and tap 'Add to Home Screen'.",
    installIosStep3: "Tap 'Add' in the top right corner to install.",
    installAndroidTitle: "Install on Android (Chrome)",
    installAndroidStep1: "Tap the 3-dot browser menu (⋮) in the top-right corner.",
    installAndroidStep2: "Tap 'Install app' or 'Add to Home screen'.",
    installOfflineReadyNote: "Once installed, your wage ledger works offline and syncs when online.",
    rangeAllLabel: "All",
    rangeMonthLabel: "Month",
    rangeLast3MonthsLabel: "Last 3 Months",
    rangeLast6MonthsLabel: "Last 6 Months",
    rangeSummaryLabel: "Selected Range Overview",
    noRangeResults: "No entries found for this date range or filter.",
    authTabSignIn: "Sign In",
    authTabCreate: "Create Account",
    authEmailLabel: "Email",
    authEmailPlaceholder: "name@example.com",
    authPasswordLabel: "Password",
    authPasswordPlaceholder: "At least 6 characters",
    authNameLabel: "Your Full Name",
    authNamePlaceholder: "e.g. Raju",
    signInEmailBtn: "Sign In with Email",
    createAccountBtn: "Create Account",
    forgotPasswordLink: "Forgot Password?",
    forgotPasswordTitle: "Reset Password",
    forgotPasswordDesc: "Enter your email address and we will send you a password reset link.",
    sendResetBtn: "Send Reset Link",
    resetSentMsg: "Password reset email sent. Please check your inbox and spam folder.",
    backToSignInBtn: "Back to Sign In",
    orDivider: "or",
    verifyEmailPrompt: "Please verify your email via the link sent to your inbox to enable cloud sync.",
    resendVerificationBtn: "Resend Verification Email",
    verificationSentMsg: "Verification email sent.",
    refreshVerificationBtn: "I Verified — Refresh Status",
    authErrInvalidEmail: "Please enter a valid email address.",
    authErrInvalidCredential: "Incorrect email or password. Please check and try again.",
    authErrEmailInUse: "An account already exists with this email. Try signing in instead.",
    authErrWeakPassword: "Password should be at least 6 characters long.",
    authErrTooManyRequests: "Too many attempts. Please wait a moment and try again.",
    authErrOperationDisabled: "Enable Email/Password sign-in in Firebase Console, or use Google Sign-In.",
    authErrNetwork: "Network unavailable. Please check your connection.",
    authErrGeneric: "Authentication failed. Please try again.",
    quickAddBtn: "+ Add Entry",
    quickEntryTitle: "Quick Shift / Payment Entry",
    quickEntryContractorPlaceholder: "Contractor name (e.g. Ramesh)",
    payDueBtn: "Settle Due",
    shareSummaryBtn: "Share",
    copiedSummaryNotice: "Balance summary copied.",
    receivedRatioLabel: "Received vs Earned",
    micTooltipTitle: "Try saying (tap to test):",
    micTooltipHint: "Long-press the microphone anytime for voice command tips",
    micTooltipExamples: [
      "Pay Ramu 500",
      "Add wage for Ravi",
      "Worked for Ramesh today, wage 700, paid 200",
      "How much is due from Ramesh?",
    ],
    swipeHintLabel: "Swipe right to edit · left to delete",
    deleteShortLabel: "Delete",
    assistantReviewDraftBtn: "Review Draft & Save",
    assistantFollowUpChips: [
      "This month's totals?",
      "Who owes me the most?",
      "Add wage for Ravi 700",
    ],
    weeklySummaryBtn: "Weekly Summary",
    weeklySummaryTitle: "Weekly Summary (Last 7 Days)",
    weeklyLast7DaysLabel: "Last 7 Days",
    weeklyNoEntries: "No entries recorded in the last 7 days.",
    weeklyFilterListBtn: "Filter List to 7 Days",
    weeklyShowAllBtn: "Show All Entries",
    weeklySpeakBtn: "Speak Summary",
    rangeLast7DaysLabel: "Last 7 Days",
    micCancelBtn: "Cancel",
    speechSpeedNormalLabel: "1x Normal",
    speechSpeedClearLabel: "0.85x Clear",
    voiceAutoSpeakOn: "Voice: On",
    voiceAutoSpeakOff: "Muted",
    voiceDidntCatchNotice: "Did not catch speech clearly. Tap mic and try again.",
  },
};
