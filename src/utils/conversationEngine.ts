import type {
  ContractorRecord,
  LedgerEntry,
  PendingDraft,
} from "../types/ledger";
import type { RegionLanguage } from "./i18n";
import {
  calculateContractorSummaries,
  findContractorCandidates,
  generateId,
  getContractorHistory,
  normalizeContractorDisplayName,
  saveDraftAtomically,
} from "./ledgerStorage";
import {
  amountToRegionalWords,
  formatRegionalDate,
  getLocalDateISO,
} from "./teluguNumbers";
import type { ParsedUtterance } from "./teluguParser";
import {
  getAmountValidationMessage,
  validateEntryAmount,
} from "./wageValidation";

export interface EngineContext {
  entries: LedgerEntry[];
  contractors: ContractorRecord[];
  pendingDraft: PendingDraft | null;
  pendingQueryAfterDisambig?: "check_balance" | "check_history" | null;
  lastSpokenReply: string | null;
  language?: RegionLanguage;
  skipLocalSave?: boolean;
}

export interface EngineOutcome {
  replyText: string;
  expectFollowUpMic: boolean;
  isReplay?: boolean;
  pendingDraft: PendingDraft | null;
  pendingQueryAfterDisambig?: "check_balance" | "check_history" | null;
  entries: LedgerEntry[];
  contractors: ContractorRecord[];
  focusContractorId?: string | null;
  lastSpokenReply: string;
  confirmedDraftToPersist?: PendingDraft | null;
}

const PHRASES: Record<
  RegionLanguage,
  {
    contractorDefault: string;
    saved: string;
    alreadySaved: string;
    cancelled: string;
    nothingToSave: string;
    askHowMuchWage: (contractor: string) => string;
    askHowMuchPaid: string;
    askDate: string;
    unclear: string;
    correctedPrefix: string;
    noPreviousReply: string;
    askWhichContractorBalance: string;
    askWhichContractorHistory: string;
    noEntriesForContractor: (name: string) => string;
    twoContractorsFound: (names: string) => string;
    ambiguousSingleAmount: (amtWords: string, contractor: string) => string;
    paymentReadback: (contractor: string, dateWord: string, amtWords: string) => string;
    shiftWithPayReadback: (
      contractor: string,
      dateWord: string,
      earnedWords: string,
      paidWords: string
    ) => string;
    shiftOnlyReadback: (
      contractor: string,
      dateWord: string,
      earnedWords: string
    ) => string;
    balanceDue: (
      contractor: string,
      earnedWords: string,
      receivedWords: string,
      dueWords: string
    ) => string;
    balanceZero: (
      contractor: string,
      earnedWords: string,
      receivedWords: string
    ) => string;
    balanceOverpaid: (
      contractor: string,
      earnedWords: string,
      receivedWords: string,
      extraWords: string
    ) => string;
    historyPrefix: (contractor: string, lines: string, summary: string) => string;
    historyWorkItem: (dateText: string, amtText: string) => string;
    historyPayItem: (dateText: string, amtText: string) => string;
  }
> = {
  te: {
    contractorDefault: "కాంట్రాక్టర్",
    saved: "నమోదు చేశాను.",
    alreadySaved: "ఇదివరకే నమోదు చేశాను.",
    cancelled: "సరే, రద్దు చేశాను. నమోదు చేయలేదు.",
    nothingToSave: "నమోదు చేయడానికి సిద్ధంగా ఉన్న వివరాలు ఏమీ లేవు.",
    askHowMuchWage: (contractor) =>
      `${contractor} దగ్గర కూలి ఎంత సంపాదించారు?`,
    askHowMuchPaid: "ఎంత ఇచ్చాడు?",
    askDate: "ఏ తారీఖునో చెప్పండి? ఈరోజా, నిన్నా, లేక తారీఖు చెప్పండి.",
    unclear: "సరిగ్గా వినిపించలేదు. మళ్లీ చెప్పండి.",
    correctedPrefix: "సవరించాను.",
    noPreviousReply: "ఇంతకు ముందు చెప్పిన వివరాలు ఏమీ లేవు.",
    askWhichContractorBalance: "ఏ కాంట్రాక్టర్ దగ్గర ఎంత రావాలో చెప్పండి?",
    askWhichContractorHistory: "ఏ కాంట్రాక్టర్ వివరాలు కావాలో పేరు చెప్పండి.",
    noEntriesForContractor: (name) => `${name} దగ్గర ఇంకా వివరాలు నమోదు కాలేదు.`,
    twoContractorsFound: (names) =>
      `ఇద్దరు కాంట్రాక్టర్లు ఉన్నారు: ${names}. ఎవరిదో చెప్పండి?`,
    ambiguousSingleAmount: (amtWords, contractor) =>
      `${amtWords} కూలి సంపాదించారా, లేక ${contractor} ${amtWords} ఇచ్చాడా?`,
    paymentReadback: (contractor, dateWord, amtWords) =>
      `${contractor} ${dateWord} ${amtWords} ఇచ్చాడు. నమోదు చేయాలా?`,
    shiftWithPayReadback: (contractor, dateWord, earnedWords, paidWords) =>
      `${contractor} దగ్గర ${dateWord} కూలి ${earnedWords}, ఇచ్చినది ${paidWords}. నమోదు చేయాలా?`,
    shiftOnlyReadback: (contractor, dateWord, earnedWords) =>
      `${contractor} దగ్గర ${dateWord} కూలి ${earnedWords}. నమోదు చేయాలా?`,
    balanceDue: (contractor, earnedWords, receivedWords, dueWords) =>
      `${contractor} దగ్గర ${earnedWords} సంపాదించారు. ${receivedWords} అందాయి. ఇంకా ${dueWords} రావాలి.`,
    balanceZero: (contractor, earnedWords, receivedWords) =>
      `${contractor} దగ్గర ${earnedWords} సంపాదించారు. ${receivedWords} అందాయి. ఇంకా బాకీ ఏమీ లేదు.`,
    balanceOverpaid: (contractor, earnedWords, receivedWords, extraWords) =>
      `${contractor} దగ్గర ${earnedWords} సంపాదించారు. ${receivedWords} అందాయి. అదనంగా ${extraWords} ఎక్కువ ఇచ్చారు.`,
    historyPrefix: (contractor, lines, summary) =>
      `మీరు నమోదు చేసిన వివరాలు. ${contractor} దగ్గర: ${lines}. ${summary}`,
    historyWorkItem: (dateText, amtText) => `${dateText} కూలి ${amtText}`,
    historyPayItem: (dateText, amtText) => `${dateText} ఇచ్చినది ${amtText}`,
  },
  hi: {
    contractorDefault: "ठेकेदार",
    saved: "दर्ज कर दिया।",
    alreadySaved: "यह पहले ही दर्ज हो चुका है।",
    cancelled: "ठीक है, रद्द कर दिया। दर्ज नहीं किया।",
    nothingToSave: "दर्ज करने के लिए कोई विवरण तैयार नहीं है।",
    askHowMuchWage: (contractor) =>
      `${contractor} के पास दिहाड़ी कितने रुपये हुई?`,
    askHowMuchPaid: "कितने पैसे दिए?",
    askDate: "कौन सी तारीख़ है? आज, कल, या तारीख़ बताइए।",
    unclear: "साफ़ सुनाई नहीं दिया। फिर से बोलिए।",
    correctedPrefix: "सुधार दिया।",
    noPreviousReply: "इससे पहले कोई जवाब नहीं था।",
    askWhichContractorBalance: "किस ठेकेदार का बकाया पूछ रहे हैं?",
    askWhichContractorHistory: "किस ठेकेदार का विवरण चाहिए? नाम बताइए।",
    noEntriesForContractor: (name) => `${name} का अभी कोई हिसाब दर्ज नहीं है।`,
    twoContractorsFound: (names) =>
      `दो ठेकेदार हैं: ${names}। किसका नाम चुनें?`,
    ambiguousSingleAmount: (amtWords, contractor) =>
      `क्या ${amtWords} दिहाड़ी कमाई है, या ${contractor} ने ${amtWords} दिए?`,
    paymentReadback: (contractor, dateWord, amtWords) =>
      `${contractor} ने ${dateWord} ${amtWords} रुपये दिए। क्या दर्ज करें?`,
    shiftWithPayReadback: (contractor, dateWord, earnedWords, paidWords) =>
      `${contractor} के पास ${dateWord} दिहाड़ी ${earnedWords}, और मिले ${paidWords}। क्या दर्ज करें?`,
    shiftOnlyReadback: (contractor, dateWord, earnedWords) =>
      `${contractor} के पास ${dateWord} दिहाड़ी ${earnedWords}। क्या दर्ज करें?`,
    balanceDue: (contractor, earnedWords, receivedWords, dueWords) =>
      `${contractor} के पास ${earnedWords} कमाए हैं। ${receivedWords} मिले हैं। अभी ${dueWords} बाकी हैं।`,
    balanceZero: (contractor, earnedWords, receivedWords) =>
      `${contractor} के पास ${earnedWords} कमाए हैं। ${receivedWords} मिले हैं। कोई बाकी नहीं है।`,
    balanceOverpaid: (contractor, earnedWords, receivedWords, extraWords) =>
      `${contractor} के पास ${earnedWords} कमाए हैं। ${receivedWords} मिले हैं। ${extraWords} ज़्यादा दिए गए हैं।`,
    historyPrefix: (contractor, lines, summary) =>
      `आपके द्वारा दर्ज विवरण। ${contractor} के पास: ${lines}। ${summary}`,
    historyWorkItem: (dateText, amtText) => `${dateText} दिहाड़ी ${amtText}`,
    historyPayItem: (dateText, amtText) => `${dateText} मिले ${amtText}`,
  },
  ta: {
    contractorDefault: "ஒப்பந்ததாரர்",
    saved: "பதிவு செய்தேன்.",
    alreadySaved: "இது ஏற்கனவே பதிவு செய்யப்பட்டுவிட்டது.",
    cancelled: "சரி, ரத்து செய்தேன். பதிவு செய்யவில்லை.",
    nothingToSave: "பதிவு செய்யத் தயாராக எதுவும் இல்லை.",
    askHowMuchWage: (contractor) =>
      `${contractor} கிட்ட கூலி எவ்வளவு?`,
    askHowMuchPaid: "எவ்வளவு பணம் கொடுத்தார்?",
    askDate: "எந்தத் தேதி? இன்று, நேற்று, அல்லது தேதியைச் சொல்லுங்கள்.",
    unclear: "சரியாகக் கேட்கவில்லை. மீண்டும் சொல்லுங்கள்.",
    correctedPrefix: "திருத்திவிட்டேன்.",
    noPreviousReply: "முன்பு கூறிய பதில் எதுவும் இல்லை.",
    askWhichContractorBalance: "எந்த ஒப்பந்ததாரர் பாக்கி பார்க்க வேண்டும்?",
    askWhichContractorHistory: "எந்த ஒப்பந்ததாரர் விவரம் வேண்டும்? பெயரைச் சொல்லுங்கள்.",
    noEntriesForContractor: (name) => `${name} கணக்கில் இன்னும் எதுவும் பதியவில்லை.`,
    twoContractorsFound: (names) =>
      `இரண்டு பேர் உள்ளனர்: ${names}. யார் என்று சொல்லுங்கள்?`,
    ambiguousSingleAmount: (amtWords, contractor) =>
      `${amtWords} கூலி சம்பாதித்தீர்களா, அல்லது ${contractor} ${amtWords} கொடுத்தாரா?`,
    paymentReadback: (contractor, dateWord, amtWords) =>
      `${contractor} ${dateWord} ${amtWords} ரூபாய் கொடுத்தார். பதிவு செய்யலாமா?`,
    shiftWithPayReadback: (contractor, dateWord, earnedWords, paidWords) =>
      `${contractor} கிட்ட ${dateWord} கூலி ${earnedWords}, கொடுத்தது ${paidWords}. பதிவு செய்யலாமா?`,
    shiftOnlyReadback: (contractor, dateWord, earnedWords) =>
      `${contractor} கிட்ட ${dateWord} கூலி ${earnedWords}. பதிவு செய்யலாமா?`,
    balanceDue: (contractor, earnedWords, receivedWords, dueWords) =>
      `${contractor} கிட்ட ${earnedWords} சம்பாதித்துள்ளீர்கள். ${receivedWords} வந்துள்ளது. இன்னும் ${dueWords} வர வேண்டும்.`,
    balanceZero: (contractor, earnedWords, receivedWords) =>
      `${contractor} கிட்ட ${earnedWords} சம்பாதித்துள்ளீர்கள். ${receivedWords} வந்துள்ளது. பாக்கி எதுவும் இல்லை.`,
    balanceOverpaid: (contractor, earnedWords, receivedWords, extraWords) =>
      `${contractor} கிட்ட ${earnedWords} சம்பாதித்துள்ளீர்கள். ${receivedWords} வந்துள்ளது. ${extraWords} அதிகமாகக் கொடுத்துள்ளார்.`,
    historyPrefix: (contractor, lines, summary) =>
      `நீங்கள் பதிவு செய்த விவரங்கள். ${contractor} கிட்ட: ${lines}. ${summary}`,
    historyWorkItem: (dateText, amtText) => `${dateText} கூலி ${amtText}`,
    historyPayItem: (dateText, amtText) => `${dateText} வரவு ${amtText}`,
  },
  mr: {
    contractorDefault: "ठेकेदार",
    saved: "नोंद केली.",
    alreadySaved: "ही नोंद आधीच झालेली आहे.",
    cancelled: "ठीक आहे, रद्द केले. नोंद केली नाही.",
    nothingToSave: "नोंद करण्यासाठी कोणताही तपशील तयार नाही.",
    askHowMuchWage: (contractor) =>
      `${contractor} कडे मजुरी किती झाली?`,
    askHowMuchPaid: "किती पैसे दिले?",
    askDate: "कोणती तारीख आहे? आज, काल, किंवा तारीख सांगा.",
    unclear: "नीट ऐकू आले नाही. पुन्हा सांगा.",
    correctedPrefix: "दुरुस्त केले.",
    noPreviousReply: "आधीचे कोणतेही उत्तर नाही.",
    askWhichContractorBalance: "कोणत्या ठेकेदाराची बाकी पाहायची आहे?",
    askWhichContractorHistory: "कोणत्या ठेकेदाराचा तपशील हवा आहे? नाव सांगा.",
    noEntriesForContractor: (name) => `${name} कडे अजून कोणतीही नोंद नाही.`,
    twoContractorsFound: (names) =>
      `दोन ठेकेदार आहेत: ${names}. कोणाचे नाव निवडायचे?`,
    ambiguousSingleAmount: (amtWords, contractor) =>
      `${amtWords} मजुरी कमावली आहे, की ${contractor} ने ${amtWords} दिले?`,
    paymentReadback: (contractor, dateWord, amtWords) =>
      `${contractor} ने ${dateWord} ${amtWords} रुपये दिले. नोंद करू का?`,
    shiftWithPayReadback: (contractor, dateWord, earnedWords, paidWords) =>
      `${contractor} कडे ${dateWord} मजुरी ${earnedWords}, आणि दिलेले ${paidWords}. नोंद करू का?`,
    shiftOnlyReadback: (contractor, dateWord, earnedWords) =>
      `${contractor} कडे ${dateWord} मजुरी ${earnedWords}. नोंद करू का?`,
    balanceDue: (contractor, earnedWords, receivedWords, dueWords) =>
      `${contractor} कडे ${earnedWords} कमावले आहेत. ${receivedWords} मिळाले आहेत. अजून ${dueWords} येणे बाकी आहे.`,
    balanceZero: (contractor, earnedWords, receivedWords) =>
      `${contractor} कडे ${earnedWords} कमावले आहेत. ${receivedWords} मिळाले आहेत. काहीही बाकी नाही.`,
    balanceOverpaid: (contractor, earnedWords, receivedWords, extraWords) =>
      `${contractor} कडे ${earnedWords} कमावले आहेत. ${receivedWords} मिळाले आहेत. ${extraWords} जास्त दिले आहेत.`,
    historyPrefix: (contractor, lines, summary) =>
      `तुम्ही नोंदवलेले तपशील. ${contractor} कडे: ${lines}. ${summary}`,
    historyWorkItem: (dateText, amtText) => `${dateText} मजुरी ${amtText}`,
    historyPayItem: (dateText, amtText) => `${dateText} मिळाले ${amtText}`,
  },
  en: {
    contractorDefault: "contractor",
    saved: "Entry saved.",
    alreadySaved: "This entry is already saved.",
    cancelled: "Okay, cancelled. Nothing was saved.",
    nothingToSave: "There is no pending entry ready to save.",
    askHowMuchWage: (contractor) =>
      `How much was the wage earned for ${contractor}?`,
    askHowMuchPaid: "How much did they pay?",
    askDate: "Which date? Say today, yesterday, or a specific date.",
    unclear: "Could not hear clearly. Please say that again.",
    correctedPrefix: "Updated.",
    noPreviousReply: "There is no previous reply to repeat.",
    askWhichContractorBalance: "Which contractor's balance do you want to check?",
    askWhichContractorHistory: "Which contractor's details do you want?",
    noEntriesForContractor: (name) => `No entries recorded yet for ${name}.`,
    twoContractorsFound: (names) =>
      `Found multiple contractors: ${names}. Which one do you mean?`,
    ambiguousSingleAmount: (amtWords, contractor) =>
      `Did you earn ${amtWords} rupees, or did ${contractor} pay you ${amtWords} rupees?`,
    paymentReadback: (contractor, dateWord, amtWords) =>
      `${contractor} paid ${amtWords} rupees on ${dateWord}. Should I save this?`,
    shiftWithPayReadback: (contractor, dateWord, earnedWords, paidWords) =>
      `Worked for ${contractor} on ${dateWord}, wage ${earnedWords} rupees, paid ${paidWords} rupees. Should I save this?`,
    shiftOnlyReadback: (contractor, dateWord, earnedWords) =>
      `Worked for ${contractor} on ${dateWord}, wage ${earnedWords} rupees. Should I save this?`,
    balanceDue: (contractor, earnedWords, receivedWords, dueWords) =>
      `With ${contractor}, you earned ${earnedWords} rupees, received ${receivedWords} rupees. ${dueWords} rupees is still due.`,
    balanceZero: (contractor, earnedWords, receivedWords) =>
      `With ${contractor}, you earned ${earnedWords} rupees, received ${receivedWords} rupees. Nothing is due.`,
    balanceOverpaid: (contractor, earnedWords, receivedWords, extraWords) =>
      `With ${contractor}, you earned ${earnedWords} rupees, received ${receivedWords} rupees. ${extraWords} rupees extra was paid.`,
    historyPrefix: (contractor, lines, summary) =>
      `Details you recorded for ${contractor}: ${lines}. ${summary}`,
    historyWorkItem: (dateText, amtText) => `${dateText} work ${amtText} rupees`,
    historyPayItem: (dateText, amtText) => `${dateText} paid ${amtText} rupees`,
  },
};

export function buildDraftReadback(
  draft: PendingDraft,
  lang: RegionLanguage = "te"
): string {
  const p = PHRASES[lang];
  const contractor = draft.contractorName || p.contractorDefault;
  const dateWord = formatRegionalDate(draft.localDate, lang);

  if (draft.kind === "payment") {
    const amt = draft.paidAmount ?? 0;
    return p.paymentReadback(
      contractor,
      dateWord,
      amountToRegionalWords(amt, lang)
    );
  }

  const earned = draft.earnedAmount ?? 0;
  const paid = draft.paidAmount ?? 0;
  if (paid > 0) {
    return p.shiftWithPayReadback(
      contractor,
      dateWord,
      amountToRegionalWords(earned, lang),
      amountToRegionalWords(paid, lang)
    );
  }
  return p.shiftOnlyReadback(
    contractor,
    dateWord,
    amountToRegionalWords(earned, lang)
  );
}

export function buildBalanceReply(
  contractorName: string,
  totalEarned: number,
  totalReceived: number,
  balanceDue: number,
  lang: RegionLanguage = "te"
): string {
  const p = PHRASES[lang];
  const earnedWords = amountToRegionalWords(totalEarned, lang);
  const receivedWords = amountToRegionalWords(totalReceived, lang);

  if (balanceDue > 0) {
    return p.balanceDue(
      contractorName,
      earnedWords,
      receivedWords,
      amountToRegionalWords(balanceDue, lang)
    );
  }
  if (balanceDue === 0) {
    return p.balanceZero(contractorName, earnedWords, receivedWords);
  }
  return p.balanceOverpaid(
    contractorName,
    earnedWords,
    receivedWords,
    amountToRegionalWords(Math.abs(balanceDue), lang)
  );
}

export function buildHistoryReply(
  contractorName: string,
  history: LedgerEntry[],
  lang: RegionLanguage = "te"
): string {
  const p = PHRASES[lang];
  if (history.length === 0) {
    return p.noEntriesForContractor(contractorName);
  }

  let totalEarned = 0;
  let totalReceived = 0;
  const lines = history.map((entry) => {
    const dateText = formatRegionalDate(entry.localDate, lang, false);
    const amtText = amountToRegionalWords(entry.amount, lang);
    if (entry.type === "earnings") {
      totalEarned += entry.amount;
      return p.historyWorkItem(dateText, amtText);
    } else {
      totalReceived += entry.amount;
      return p.historyPayItem(dateText, amtText);
    }
  });

  const balanceDue = totalEarned - totalReceived;
  const summary = buildBalanceReply(
    contractorName,
    totalEarned,
    totalReceived,
    balanceDue,
    lang
  );

  return p.historyPrefix(contractorName, lines.join(", "), summary);
}

export function isDraftReadyToSave(draft: PendingDraft | null): boolean {
  if (!draft || draft.confirmed) return false;
  if (!draft.contractorName) return false;
  if (draft.dateUnclear) return false;
  if (draft.kind === "shift") {
    return draft.earnedAmount !== null && draft.earnedAmount > 0;
  }
  if (draft.kind === "payment") {
    return draft.paidAmount !== null && draft.paidAmount > 0;
  }
  return false;
}

export function confirmDraftTransition(ctx: EngineContext): EngineOutcome {
  const lang: RegionLanguage = ctx.language ?? "te";
  const p = PHRASES[lang];

  if (!ctx.pendingDraft) {
    const reply = p.nothingToSave;
    return {
      replyText: reply,
      expectFollowUpMic: false,
      pendingDraft: null,
      entries: ctx.entries,
      contractors: ctx.contractors,
      lastSpokenReply: reply,
    };
  }

  if (ctx.pendingDraft.confirmed) {
    const reply = p.alreadySaved;
    return {
      replyText: reply,
      expectFollowUpMic: false,
      pendingDraft: null,
      entries: ctx.entries,
      contractors: ctx.contractors,
      lastSpokenReply: reply,
    };
  }

  if (!isDraftReadyToSave(ctx.pendingDraft)) {
    if (ctx.pendingDraft.kind === "needs_wage_amount") {
      const reply = p.askHowMuchWage(
        ctx.pendingDraft.contractorName ?? p.contractorDefault
      );
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: ctx.pendingDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }
    if (ctx.pendingDraft.kind === "needs_payment_amount") {
      const reply = p.askHowMuchPaid;
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: ctx.pendingDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }
    if (ctx.pendingDraft.kind === "ambiguous_single_amount") {
      const amtWords = amountToRegionalWords(
        ctx.pendingDraft.ambiguousAmount ?? 0,
        lang
      );
      const reply = p.ambiguousSingleAmount(
        amtWords,
        ctx.pendingDraft.contractorName ?? p.contractorDefault
      );
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: ctx.pendingDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }
    if (ctx.pendingDraft.dateUnclear || ctx.pendingDraft.kind === "needs_date") {
      const reply = p.askDate;
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: ctx.pendingDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }
    const reply = p.unclear;
    return {
      replyText: reply,
      expectFollowUpMic: true,
      pendingDraft: ctx.pendingDraft,
      entries: ctx.entries,
      contractors: ctx.contractors,
      lastSpokenReply: reply,
    };
  }

  if (ctx.skipLocalSave) {
    const alreadyInState = ctx.entries.some(
      (e) => e.draftId === ctx.pendingDraft!.draftId
    );
    if (alreadyInState) {
      const reply = p.alreadySaved;
      return {
        replyText: reply,
        expectFollowUpMic: false,
        pendingDraft: { ...ctx.pendingDraft, confirmed: true },
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }
    const reply = p.saved;
    return {
      replyText: reply,
      expectFollowUpMic: false,
      pendingDraft: { ...ctx.pendingDraft, confirmed: true },
      entries: ctx.entries,
      contractors: ctx.contractors,
      lastSpokenReply: reply,
      confirmedDraftToPersist: ctx.pendingDraft,
    };
  }

  const result = saveDraftAtomically(ctx.pendingDraft, lang);
  if (result.alreadyConfirmed) {
    const reply = p.alreadySaved;
    return {
      replyText: reply,
      expectFollowUpMic: false,
      pendingDraft: { ...ctx.pendingDraft, confirmed: true },
      entries: result.entries,
      contractors: result.contractors,
      lastSpokenReply: reply,
    };
  }

  const reply = p.saved;
  const savedContractorId = result.createdEntries[0]?.contractorId ?? null;
  return {
    replyText: reply,
    expectFollowUpMic: false,
    pendingDraft: { ...ctx.pendingDraft, confirmed: true },
    entries: result.entries,
    contractors: result.contractors,
    focusContractorId: savedContractorId,
    lastSpokenReply: reply,
  };
}

export function processParsedUtterance(
  parsed: ParsedUtterance,
  ctx: EngineContext
): EngineOutcome {
  const lang: RegionLanguage = ctx.language ?? "te";
  const p = PHRASES[lang];

  if (parsed.intent === "replay") {
    const reply = ctx.lastSpokenReply ?? p.noPreviousReply;
    return {
      replyText: reply,
      expectFollowUpMic: false,
      isReplay: true,
      pendingDraft: ctx.pendingDraft,
      entries: ctx.entries,
      contractors: ctx.contractors,
      lastSpokenReply: reply,
    };
  }

  if (parsed.intent === "confirm") {
    return confirmDraftTransition(ctx);
  }

  if (parsed.intent === "cancel") {
    const reply = p.cancelled;
    return {
      replyText: reply,
      expectFollowUpMic: false,
      pendingDraft: null,
      pendingQueryAfterDisambig: null,
      entries: ctx.entries,
      contractors: ctx.contractors,
      lastSpokenReply: reply,
    };
  }

  if (
    parsed.intent === "select_contractor" &&
    ctx.pendingDraft?.kind === "needs_contractor_disambiguation"
  ) {
    const chosenName = parsed.contractorName!;
    const match = ctx.contractors.find(
      (c) => c.name.toLowerCase() === chosenName.toLowerCase()
    );

    if (ctx.pendingQueryAfterDisambig === "check_balance" && match) {
      const summary = calculateContractorSummaries(ctx.entries).find(
        (s) => s.contractorId === match.id
      );
      const reply = summary
        ? buildBalanceReply(
            match.name,
            summary.totalEarned,
            summary.totalReceived,
            summary.balanceDue,
            lang
          )
        : p.noEntriesForContractor(match.name);
      return {
        replyText: reply,
        expectFollowUpMic: false,
        pendingDraft: null,
        pendingQueryAfterDisambig: null,
        entries: ctx.entries,
        contractors: ctx.contractors,
        focusContractorId: match.id,
        lastSpokenReply: reply,
      };
    }

    if (ctx.pendingQueryAfterDisambig === "check_history" && match) {
      const history = getContractorHistory(ctx.entries, match.id);
      const reply = buildHistoryReply(match.name, history, lang);
      return {
        replyText: reply,
        expectFollowUpMic: false,
        pendingDraft: null,
        pendingQueryAfterDisambig: null,
        entries: ctx.entries,
        contractors: ctx.contractors,
        focusContractorId: match.id,
        lastSpokenReply: reply,
      };
    }

    const nextKind =
      ctx.pendingDraft.paidMentioned && ctx.pendingDraft.paidAmount === null
        ? "needs_payment_amount"
        : ctx.pendingDraft.ambiguousAmount
          ? "ambiguous_single_amount"
          : ctx.pendingDraft.earnedAmount === null && !ctx.pendingDraft.paidAmount
            ? "needs_wage_amount"
            : ctx.pendingDraft.earnedAmount
              ? "shift"
              : "payment";

    const updatedDraft: PendingDraft = {
      ...ctx.pendingDraft,
      kind: nextKind,
      contractorId: match?.id,
      contractorName: match?.name ?? chosenName,
      candidateContractors: undefined,
    };

    if (updatedDraft.kind === "needs_wage_amount") {
      const reply = p.askHowMuchWage(
        updatedDraft.contractorName ?? p.contractorDefault
      );
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: updatedDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }
    if (updatedDraft.kind === "needs_payment_amount") {
      const reply = p.askHowMuchPaid;
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: updatedDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }
    if (updatedDraft.kind === "ambiguous_single_amount") {
      const amtWords = amountToRegionalWords(
        updatedDraft.ambiguousAmount ?? 0,
        lang
      );
      const reply = p.ambiguousSingleAmount(
        amtWords,
        updatedDraft.contractorName ?? p.contractorDefault
      );
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: updatedDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    const reply = buildDraftReadback(updatedDraft, lang);
    return {
      replyText: reply,
      expectFollowUpMic: true,
      pendingDraft: updatedDraft,
      entries: ctx.entries,
      contractors: ctx.contractors,
      lastSpokenReply: reply,
    };
  }

  if (
    parsed.intent === "clarify_type" &&
    ctx.pendingDraft?.kind === "ambiguous_single_amount"
  ) {
    const amt = ctx.pendingDraft.ambiguousAmount ?? 0;
    const updatedDraft: PendingDraft =
      parsed.clarifiedType === "payment"
        ? {
            ...ctx.pendingDraft,
            kind: "payment",
            earnedAmount: null,
            paidAmount: amt,
            ambiguousAmount: null,
          }
        : {
            ...ctx.pendingDraft,
            kind: "shift",
            earnedAmount: amt,
            paidAmount: 0,
            ambiguousAmount: null,
          };

    if (updatedDraft.dateUnclear) {
      const reply = p.askDate;
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: updatedDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    const reply = buildDraftReadback(updatedDraft, lang);
    return {
      replyText: reply,
      expectFollowUpMic: true,
      pendingDraft: updatedDraft,
      entries: ctx.entries,
      contractors: ctx.contractors,
      lastSpokenReply: reply,
    };
  }

  if (
    parsed.intent === "provide_amount" &&
    ctx.pendingDraft?.kind === "needs_wage_amount"
  ) {
    const rawEarned = parsed.earnedAmount ?? parsed.singleAmount ?? 0;
    const earnedCheck = validateEntryAmount(rawEarned, "earnings");
    if (!earnedCheck.valid || earnedCheck.value === null) {
      const reply = getAmountValidationMessage(earnedCheck.reason, "earnings", lang);
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: ctx.pendingDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    const rawPaid = parsed.paidAmount ?? 0;
    const paidCheck = validateEntryAmount(rawPaid, "payment", { allowZero: true });
    if (!paidCheck.valid || paidCheck.value === null) {
      const reply = getAmountValidationMessage(paidCheck.reason, "payment", lang);
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: ctx.pendingDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    const updatedDraft: PendingDraft = {
      ...ctx.pendingDraft,
      kind: "shift",
      earnedAmount: earnedCheck.value,
      paidAmount: paidCheck.value,
    };
    if (updatedDraft.dateUnclear) {
      const reply = p.askDate;
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: { ...updatedDraft, kind: "needs_date" },
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }
    const reply = buildDraftReadback(updatedDraft, lang);
    return {
      replyText: reply,
      expectFollowUpMic: true,
      pendingDraft: updatedDraft,
      entries: ctx.entries,
      contractors: ctx.contractors,
      lastSpokenReply: reply,
    };
  }

  if (
    parsed.intent === "provide_amount" &&
    ctx.pendingDraft?.kind === "needs_payment_amount"
  ) {
    const rawAmt = parsed.paidAmount ?? parsed.singleAmount ?? 0;
    const paidCheck = validateEntryAmount(rawAmt, "payment");
    if (!paidCheck.valid || paidCheck.value === null) {
      const reply = getAmountValidationMessage(paidCheck.reason, "payment", lang);
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: ctx.pendingDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }
    const nextKind = ctx.pendingDraft.earnedAmount ? "shift" : "payment";
    const updatedDraft: PendingDraft = {
      ...ctx.pendingDraft,
      kind: nextKind,
      paidAmount: paidCheck.value,
      paidMentioned: false,
    };
    const reply = buildDraftReadback(updatedDraft, lang);
    return {
      replyText: reply,
      expectFollowUpMic: true,
      pendingDraft: updatedDraft,
      entries: ctx.entries,
      contractors: ctx.contractors,
      lastSpokenReply: reply,
    };
  }

  if (
    parsed.intent === "provide_date" &&
    ctx.pendingDraft &&
    parsed.dateInfo.type !== "omitted" &&
    parsed.dateInfo.type !== "unclear"
  ) {
    const updatedDraft: PendingDraft = {
      ...ctx.pendingDraft,
      localDate: parsed.dateInfo.localDate,
      dateUnclear: false,
      kind:
        ctx.pendingDraft.kind === "needs_date"
          ? ctx.pendingDraft.earnedAmount
            ? "shift"
            : "payment"
          : ctx.pendingDraft.kind,
    };
    const reply = buildDraftReadback(updatedDraft, lang);
    return {
      replyText: reply,
      expectFollowUpMic: true,
      pendingDraft: updatedDraft,
      entries: ctx.entries,
      contractors: ctx.contractors,
      lastSpokenReply: reply,
    };
  }

  if (
    parsed.intent === "correct_draft" &&
    ctx.pendingDraft &&
    !ctx.pendingDraft.confirmed
  ) {
    const updated: PendingDraft = { ...ctx.pendingDraft };
    if (parsed.paidAmount !== undefined && parsed.paidAmount !== null) {
      const paidCheck = validateEntryAmount(parsed.paidAmount, "payment", {
        allowZero: updated.kind === "shift" || Boolean(updated.earnedAmount),
      });
      if (!paidCheck.valid || paidCheck.value === null) {
        const reply = getAmountValidationMessage(paidCheck.reason, "payment", lang);
        return {
          replyText: reply,
          expectFollowUpMic: true,
          pendingDraft: ctx.pendingDraft,
          entries: ctx.entries,
          contractors: ctx.contractors,
          lastSpokenReply: reply,
        };
      }
      updated.paidAmount = paidCheck.value;
      if (updated.kind === "needs_payment_amount") {
        updated.kind = updated.earnedAmount ? "shift" : "payment";
      }
    }
    if (parsed.earnedAmount !== undefined && parsed.earnedAmount !== null) {
      const earnedCheck = validateEntryAmount(parsed.earnedAmount, "earnings");
      if (!earnedCheck.valid || earnedCheck.value === null) {
        const reply = getAmountValidationMessage(earnedCheck.reason, "earnings", lang);
        return {
          replyText: reply,
          expectFollowUpMic: true,
          pendingDraft: ctx.pendingDraft,
          entries: ctx.entries,
          contractors: ctx.contractors,
          lastSpokenReply: reply,
        };
      }
      updated.earnedAmount = earnedCheck.value;
      updated.kind = "shift";
    }
    if (
      parsed.dateInfo.type !== "omitted" &&
      parsed.dateInfo.type !== "unclear"
    ) {
      updated.localDate = parsed.dateInfo.localDate;
      updated.dateUnclear = false;
    }
    if (parsed.contractorName) {
      updated.contractorName = normalizeContractorDisplayName(
        parsed.contractorName,
        lang
      );
      updated.contractorId = undefined;
    }

    const reply = `${p.correctedPrefix} ${buildDraftReadback(updated, lang)}`;
    return {
      replyText: reply,
      expectFollowUpMic: true,
      pendingDraft: updated,
      entries: ctx.entries,
      contractors: ctx.contractors,
      lastSpokenReply: reply,
    };
  }

  if (parsed.intent === "check_balance") {
    const summaries = calculateContractorSummaries(ctx.entries);
    if (!parsed.contractorName) {
      if (summaries.length === 1) {
        const s = summaries[0];
        const reply = buildBalanceReply(
          s.contractorName,
          s.totalEarned,
          s.totalReceived,
          s.balanceDue,
          lang
        );
        return {
          replyText: reply,
          expectFollowUpMic: false,
          pendingDraft: null,
          entries: ctx.entries,
          contractors: ctx.contractors,
          focusContractorId: s.contractorId,
          lastSpokenReply: reply,
        };
      }
      const reply = p.askWhichContractorBalance;
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: ctx.pendingDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    const candidates = findContractorCandidates(
      parsed.contractorName,
      ctx.contractors
    );
    if (candidates.length > 1) {
      const names = candidates.map((c) => c.name).join(", ");
      const reply = p.twoContractorsFound(names);
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: {
          draftId: generateId("drf"),
          kind: "needs_contractor_disambiguation",
          candidateContractors: candidates.map((c) => ({
            id: c.id,
            name: c.name,
          })),
          localDate: getLocalDateISO(),
          earnedAmount: null,
          paidAmount: null,
          confirmed: false,
        },
        pendingQueryAfterDisambig: "check_balance",
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    const target = candidates[0];
    if (!target) {
      const normName = normalizeContractorDisplayName(parsed.contractorName, lang);
      const reply = p.noEntriesForContractor(normName);
      return {
        replyText: reply,
        expectFollowUpMic: false,
        pendingDraft: null,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    const summary = summaries.find((s) => s.contractorId === target.id);
    const reply = summary
      ? buildBalanceReply(
          target.name,
          summary.totalEarned,
          summary.totalReceived,
          summary.balanceDue,
          lang
        )
      : p.noEntriesForContractor(target.name);

    return {
      replyText: reply,
      expectFollowUpMic: false,
      pendingDraft: null,
      entries: ctx.entries,
      contractors: ctx.contractors,
      focusContractorId: target.id,
      lastSpokenReply: reply,
    };
  }

  if (parsed.intent === "check_history") {
    if (!parsed.contractorName) {
      const summaries = calculateContractorSummaries(ctx.entries);
      if (summaries.length === 1) {
        const s = summaries[0];
        const history = getContractorHistory(ctx.entries, s.contractorId);
        const reply = buildHistoryReply(s.contractorName, history, lang);
        return {
          replyText: reply,
          expectFollowUpMic: false,
          pendingDraft: null,
          entries: ctx.entries,
          contractors: ctx.contractors,
          focusContractorId: s.contractorId,
          lastSpokenReply: reply,
        };
      }
      const reply = p.askWhichContractorHistory;
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: ctx.pendingDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    const candidates = findContractorCandidates(
      parsed.contractorName,
      ctx.contractors
    );
    if (candidates.length > 1) {
      const names = candidates.map((c) => c.name).join(", ");
      const reply = p.twoContractorsFound(names);
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: {
          draftId: generateId("drf"),
          kind: "needs_contractor_disambiguation",
          candidateContractors: candidates.map((c) => ({
            id: c.id,
            name: c.name,
          })),
          localDate: getLocalDateISO(),
          earnedAmount: null,
          paidAmount: null,
          confirmed: false,
        },
        pendingQueryAfterDisambig: "check_history",
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    const target = candidates[0];
    if (!target) {
      const normName = normalizeContractorDisplayName(parsed.contractorName, lang);
      const reply = p.noEntriesForContractor(normName);
      return {
        replyText: reply,
        expectFollowUpMic: false,
        pendingDraft: null,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    const history = getContractorHistory(ctx.entries, target.id);
    const reply = buildHistoryReply(target.name, history, lang);
    return {
      replyText: reply,
      expectFollowUpMic: false,
      pendingDraft: null,
      entries: ctx.entries,
      contractors: ctx.contractors,
      focusContractorId: target.id,
      lastSpokenReply: reply,
    };
  }

  if (
    parsed.intent === "record_shift" ||
    parsed.intent === "record_payment" ||
    parsed.intent === "ambiguous_amount"
  ) {
    const rawContractor =
      parsed.contractorName ?? ctx.pendingDraft?.contractorName;
    if (!rawContractor) {
      const reply = p.unclear;
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: ctx.pendingDraft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    const normName = normalizeContractorDisplayName(rawContractor, lang);
    const candidates = findContractorCandidates(normName, ctx.contractors);
    const resolvedContractor =
      candidates.length === 1 ? candidates[0] : undefined;

    const dateUnclear = parsed.dateInfo.type === "unclear";
    const localDate =
      parsed.dateInfo.type === "unclear"
        ? getLocalDateISO()
        : parsed.dateInfo.localDate;

    let draft: PendingDraft;

    if (parsed.intent === "ambiguous_amount") {
      const amtCheck = validateEntryAmount(parsed.singleAmount ?? 0, "payment");
      if (!amtCheck.valid || amtCheck.value === null) {
        const reply = getAmountValidationMessage(amtCheck.reason, "payment", lang);
        return {
          replyText: reply,
          expectFollowUpMic: true,
          pendingDraft: ctx.pendingDraft,
          entries: ctx.entries,
          contractors: ctx.contractors,
          lastSpokenReply: reply,
        };
      }
      draft = {
        draftId: generateId("drf"),
        kind: "ambiguous_single_amount",
        contractorId: resolvedContractor?.id,
        contractorName: resolvedContractor?.name ?? normName,
        localDate,
        dateUnclear,
        earnedAmount: null,
        paidAmount: null,
        ambiguousAmount: amtCheck.value,
        confirmed: false,
      };
    } else if (parsed.intent === "record_payment") {
      const missingAmt =
        parsed.paidMentionedWithoutAmount ||
        parsed.paidAmount === null ||
        parsed.paidAmount === undefined;
      let validPaid: number | null = null;
      if (!missingAmt) {
        const paidCheck = validateEntryAmount(parsed.paidAmount, "payment");
        if (!paidCheck.valid || paidCheck.value === null) {
          const reply = getAmountValidationMessage(paidCheck.reason, "payment", lang);
          return {
            replyText: reply,
            expectFollowUpMic: true,
            pendingDraft: ctx.pendingDraft,
            entries: ctx.entries,
            contractors: ctx.contractors,
            lastSpokenReply: reply,
          };
        }
        validPaid = paidCheck.value;
      }
      draft = {
        draftId: generateId("drf"),
        kind: missingAmt ? "needs_payment_amount" : "payment",
        contractorId: resolvedContractor?.id,
        contractorName: resolvedContractor?.name ?? normName,
        localDate,
        dateUnclear,
        earnedAmount: null,
        paidAmount: validPaid,
        paidMentioned: missingAmt,
        confirmed: false,
      };
    } else {
      const missingPayAmt =
        Boolean(parsed.paidMentionedWithoutAmount) &&
        (parsed.paidAmount === null || parsed.paidAmount === undefined);
      const missingWageAmt =
        !missingPayAmt &&
        (parsed.earnedAmount === null || parsed.earnedAmount === undefined);

      let validEarned: number | null = null;
      if (parsed.earnedAmount !== null && parsed.earnedAmount !== undefined) {
        const earnedCheck = validateEntryAmount(parsed.earnedAmount, "earnings");
        if (!earnedCheck.valid || earnedCheck.value === null) {
          const reply = getAmountValidationMessage(earnedCheck.reason, "earnings", lang);
          return {
            replyText: reply,
            expectFollowUpMic: true,
            pendingDraft: ctx.pendingDraft,
            entries: ctx.entries,
            contractors: ctx.contractors,
            lastSpokenReply: reply,
          };
        }
        validEarned = earnedCheck.value;
      }

      let validPaid = 0;
      if (!missingPayAmt && parsed.paidAmount !== null && parsed.paidAmount !== undefined) {
        const paidCheck = validateEntryAmount(parsed.paidAmount, "payment", {
          allowZero: true,
        });
        if (!paidCheck.valid || paidCheck.value === null) {
          const reply = getAmountValidationMessage(paidCheck.reason, "payment", lang);
          return {
            replyText: reply,
            expectFollowUpMic: true,
            pendingDraft: ctx.pendingDraft,
            entries: ctx.entries,
            contractors: ctx.contractors,
            lastSpokenReply: reply,
          };
        }
        validPaid = paidCheck.value;
      }

      draft = {
        draftId: generateId("drf"),
        kind: missingPayAmt
          ? "needs_payment_amount"
          : missingWageAmt
            ? "needs_wage_amount"
            : "shift",
        contractorId: resolvedContractor?.id,
        contractorName: resolvedContractor?.name ?? normName,
        localDate,
        dateUnclear,
        earnedAmount: validEarned,
        paidAmount: missingPayAmt ? null : validPaid,
        paidMentioned: missingPayAmt,
        confirmed: false,
      };
    }

    if (candidates.length > 1) {
      draft.kind = "needs_contractor_disambiguation";
      draft.candidateContractors = candidates.map((c) => ({
        id: c.id,
        name: c.name,
      }));
      const names = candidates.map((c) => c.name).join(", ");
      const reply = p.twoContractorsFound(names);
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: draft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    if (draft.kind === "needs_wage_amount") {
      const reply = p.askHowMuchWage(
        draft.contractorName ?? p.contractorDefault
      );
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: draft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    if (draft.kind === "needs_payment_amount") {
      const reply = p.askHowMuchPaid;
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: draft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    if (draft.kind === "ambiguous_single_amount") {
      const amtWords = amountToRegionalWords(draft.ambiguousAmount ?? 0, lang);
      const reply = p.ambiguousSingleAmount(
        amtWords,
        draft.contractorName ?? p.contractorDefault
      );
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: draft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    if (draft.dateUnclear) {
      draft.kind = "needs_date";
      const reply = p.askDate;
      return {
        replyText: reply,
        expectFollowUpMic: true,
        pendingDraft: draft,
        entries: ctx.entries,
        contractors: ctx.contractors,
        lastSpokenReply: reply,
      };
    }

    const reply = buildDraftReadback(draft, lang);
    return {
      replyText: reply,
      expectFollowUpMic: true,
      pendingDraft: draft,
      entries: ctx.entries,
      contractors: ctx.contractors,
      lastSpokenReply: reply,
    };
  }

  const reply = p.unclear;
  return {
    replyText: reply,
    expectFollowUpMic: true,
    pendingDraft: ctx.pendingDraft,
    pendingQueryAfterDisambig: ctx.pendingQueryAfterDisambig,
    entries: ctx.entries,
    contractors: ctx.contractors,
    lastSpokenReply: reply,
  };
}
