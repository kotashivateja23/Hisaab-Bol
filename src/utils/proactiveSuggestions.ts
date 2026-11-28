import type { ContractorSummary, LedgerEntry } from "../types/ledger";
import type { RegionLanguage } from "./i18n";
import { processParsedUtterance } from "./conversationEngine";
import { amountToRegionalWords, formatRupees, getLocalDateISO } from "./teluguNumbers";
import { parseUtteranceLocal } from "./teluguParser";

export type TimePeriod = "morning" | "afternoon" | "evening";

export interface ProactiveSuggestion {
  id: string;
  kind: "shift" | "payment" | "balance" | "summary" | "guide";
  label: string;
  prompt: string;
  contractorName?: string;
}

export interface LocalAssistantAction {
  type: "none" | "record_shift" | "record_payment" | "open_month_view";
  contractorName?: string;
  earnedAmount?: number;
  paidAmount?: number;
  localDate?: string;
}

export function getTimePeriod(now: Date = new Date()): TimePeriod {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  return "evening";
}

interface ProactiveTemplates {
  morningTitle: string;
  afternoonTitle: string;
  eveningTitle: string;
  recordShiftLabel: (name: string) => string;
  recordShiftPrompt: (name: string) => string;
  eveningShiftLabel: (name: string) => string;
  eveningShiftPrompt: (name: string) => string;
  recordPaymentLabel: (name: string) => string;
  recordPaymentPrompt: (name: string) => string;
  checkBalanceLabel: (name: string, dueText: string) => string;
  checkBalancePrompt: (name: string) => string;
  monthlySummaryLabel: string;
  monthlySummaryPrompt: string;
  morningTotalsLabel: string;
  morningTotalsPrompt: string;
  eveningRecapLabel: string;
  eveningRecapPrompt: string;
  emptyStarter1Label: string;
  emptyStarter1Prompt: string;
  emptyStarter2Label: string;
  emptyStarter2Prompt: string;
  emptyStarter3Label: string;
  emptyStarter3Prompt: string;
}

const TEMPLATES: Record<RegionLanguage, ProactiveTemplates> = {
  te: {
    morningTitle: "ఉదయం సూచనలు",
    afternoonTitle: "మధ్యాహ్నం సూచనలు",
    eveningTitle: "సాయంత్రం సూచనలు",
    recordShiftLabel: (name) => `${name} దగ్గర పని నమోదు చేయాలా?`,
    recordShiftPrompt: (name) => `${name} దగ్గర ఈరోజు పని నమోదు చెయ్యి`,
    eveningShiftLabel: (name) => `${name} దగ్గర ఈరోజు కూలి రాద్దామా?`,
    eveningShiftPrompt: (name) => `${name} దగ్గర ఈరోజు పని నమోదు చెయ్యి`,
    recordPaymentLabel: (name) => `${name} ఈరోజు డబ్బులు ఇచ్చాడా?`,
    recordPaymentPrompt: (name) => `${name} ఈరోజు పేమెంట్ ఇచ్చాడు`,
    checkBalanceLabel: (name, due) => `${name} బాకీ (${due}) చూడాలా?`,
    checkBalancePrompt: (name) => `${name} దగ్గర ఇంకా ఎంత రావాలి?`,
    monthlySummaryLabel: "ఈ నెల మొత్తం సంపాదన చూడాలా?",
    monthlySummaryPrompt: "ఈ నెల మొత్తం ఎంత సంపాదించాను, ఎంత అందింది?",
    morningTotalsLabel: "ఇప్పటివరకు మొత్తం బాకీ ఎంత?",
    morningTotalsPrompt: "అన్ని కాంట్రాక్టర్ల దగ్గర ఇంకా ఎంత రావాలి?",
    eveningRecapLabel: "ఈరోజు పని & ఈ నెల లెక్క చూపు",
    eveningRecapPrompt: "ఈ నెల మొత్తం ఎంత సంపాదించాను, ఎంత అందింది?",
    emptyStarter1Label: "ఈరోజు కూలి నమోదు చేయండి",
    emptyStarter1Prompt:
      "ఈరోజు రమేష్ దగ్గర పని చేశా. కూలి ఏడు వందలు. రెండు వందలు ఇచ్చాడు.",
    emptyStarter2Label: "తర్వాత అందిన డబ్బులు రాయండి",
    emptyStarter2Prompt: "రమేష్ మూడు వందలు ఇచ్చాడు",
    emptyStarter3Label: "సగం కూలి తర్వాత ఇస్తే ఎలా?",
    emptyStarter3Prompt:
      "కూలి సగం ఇచ్చి మిగతాది తర్వాత ఇస్తే ఎలా నమోదు చేయాలి?",
  },
  hi: {
    morningTitle: "सुबह के सुझाव",
    afternoonTitle: "दोपहर के सुझाव",
    eveningTitle: "शाम के सुझाव",
    recordShiftLabel: (name) => `${name} के पास आज का काम लिखें?`,
    recordShiftPrompt: (name) => `${name} के पास आज काम किया`,
    eveningShiftLabel: (name) => `${name} के पास आज की दिहाड़ी दर्ज करें?`,
    eveningShiftPrompt: (name) => `${name} के पास आज काम किया`,
    recordPaymentLabel: (name) => `${name} से आज पेमेंट मिला?`,
    recordPaymentPrompt: (name) => `${name} ने आज पेमेंट दिया`,
    checkBalanceLabel: (name, due) => `${name} का बकाया (${due}) देखें?`,
    checkBalancePrompt: (name) => `${name} से अभी कितना बाकी है?`,
    monthlySummaryLabel: "इस महीने की कुल कमाई देखें?",
    monthlySummaryPrompt: "इस महीने कुल कितनी कमाई और पेमेंट हुई?",
    morningTotalsLabel: "कुल बकाया हिसाब पूछें",
    morningTotalsPrompt: "किस ठेकेदार से सबसे ज़्यादा पैसा लेना बाकी है?",
    eveningRecapLabel: "आज और इस महीने का हिसाब देखें",
    eveningRecapPrompt: "इस महीने कुल कितनी कमाई और पेमेंट हुई?",
    emptyStarter1Label: "आज की दिहाड़ी दर्ज करें",
    emptyStarter1Prompt:
      "आज रमेश के पास काम किया। दिहाड़ी सात सौ। दो सौ दिया।",
    emptyStarter2Label: "बाद में मिला पेमेंट लिखें",
    emptyStarter2Prompt: "रमेश ने तीन सौ दिया",
    emptyStarter3Label: "आधी दिहाड़ी बाद में मिले तो कैसे लिखें?",
    emptyStarter3Prompt:
      "आधी दिहाड़ी मिलने पर बाकी पैसे बाद में कैसे दर्ज करें?",
  },
  ta: {
    morningTitle: "காலை பரிந்துரைகள்",
    afternoonTitle: "மதிய பரிந்துரைகள்",
    eveningTitle: "மாலை பரிந்துரைகள்",
    recordShiftLabel: (name) => `${name} கிட்ட வேலை பதிவு செய்யவா?`,
    recordShiftPrompt: (name) => `${name} கிட்ட இன்று வேலை செய்தேன்`,
    eveningShiftLabel: (name) => `${name} கிட்ட இன்றைய கூலி எழுதவா?`,
    eveningShiftPrompt: (name) => `${name} கிட்ட இன்று வேலை செய்தேன்`,
    recordPaymentLabel: (name) => `${name} இன்று பணம் கொடுத்தாரா?`,
    recordPaymentPrompt: (name) => `${name} இன்று பணம் கொடுத்தார்`,
    checkBalanceLabel: (name, due) => `${name} பாக்கி (${due}) பார்க்கவா?`,
    checkBalancePrompt: (name) => `${name} கிட்ட இன்னும் எவ்வளவு வரணும்?`,
    monthlySummaryLabel: "இந்த மாத மொத்த வருமானம் பார்க்கவா?",
    monthlySummaryPrompt: "இந்த மாதம் மொத்த சம்பாத்தியம் மற்றும் வரவு எவ்வளவு?",
    morningTotalsLabel: "மொத்த பாக்கி எவ்வளவு?",
    morningTotalsPrompt: "யாரிடமிருந்து அதிக பாக்கி வர வேண்டும்?",
    eveningRecapLabel: "இன்றைய வேலை & மாத கணக்கு",
    eveningRecapPrompt: "இந்த மாதம் மொத்த சம்பாத்தியம் மற்றும் வரவு எவ்வளவு?",
    emptyStarter1Label: "இன்றைய கூலி பதிவு செய்",
    emptyStarter1Prompt:
      "இன்று ரமேஷ் கிட்ட வேலை செய்தேன். கூலி எழுநூறு. இருநூறு கொடுத்தார்.",
    emptyStarter2Label: "பின்னர் வந்த பணம் எழுதவும்",
    emptyStarter2Prompt: "ரமேஷ் முந்நூறு கொடுத்தார்",
    emptyStarter3Label: "பகுதி பணம் எப்படி பதிவு செய்வது?",
    emptyStarter3Prompt:
      "பகுதி பணம் வாங்கிய பிறகு மீதியை எப்படிப் பதிவு செய்வது?",
  },
  mr: {
    morningTitle: "सकाळच्या सूचना",
    afternoonTitle: "दुपारच्या सूचना",
    eveningTitle: "संध्याकाळच्या सूचना",
    recordShiftLabel: (name) => `${name} कडे आजचे काम नोंदवायचे का?`,
    recordShiftPrompt: (name) => `${name} कडे आज काम केले`,
    eveningShiftLabel: (name) => `${name} कडे आजची मजुरी लिहायची का?`,
    eveningShiftPrompt: (name) => `${name} कडे आज काम केले`,
    recordPaymentLabel: (name) => `${name} ने आज पैसे दिले का?`,
    recordPaymentPrompt: (name) => `${name} ने आज पैसे दिले`,
    checkBalanceLabel: (name, due) => `${name} ची बाकी (${due}) पाहायची का?`,
    checkBalancePrompt: (name) => `${name} कडून अजून किती येणे बाकी आहे?`,
    monthlySummaryLabel: "या महिन्याची एकूण कमाई पाहा",
    monthlySummaryPrompt: "या महिन्यात एकूण किती कमाई आणि पेमेंट झाले?",
    morningTotalsLabel: "एकूण येणे बाकी विचारा",
    morningTotalsPrompt: "कोणत्या ठेकेदाराकडून सर्वाधिक येणे बाकी आहे?",
    eveningRecapLabel: "आजचा व या महिन्याचा हिशोब",
    eveningRecapPrompt: "या महिन्यात एकूण किती कमाई आणि पेमेंट झाले?",
    emptyStarter1Label: "आजची मजुरी नोंदवा",
    emptyStarter1Prompt:
      "आज रमेशकडे काम केले. मजुरी सातशे. दोनशे दिले.",
    emptyStarter2Label: "नंतर मिळालेले पैसे लिहा",
    emptyStarter2Prompt: "रमेश तीनशे दिले",
    emptyStarter3Label: "अर्धे पैसे नंतर मिळाल्यावर नोंद कशी करावी?",
    emptyStarter3Prompt:
      "अर्धे पैसे नंतर मिळाल्यावर नोंद कशी करावी?",
  },
  en: {
    morningTitle: "Morning Suggestions",
    afternoonTitle: "Afternoon Suggestions",
    eveningTitle: "Evening Wrap-Up",
    recordShiftLabel: (name) => `Record shift for ${name}?`,
    recordShiftPrompt: (name) => `Record shift for ${name} today`,
    eveningShiftLabel: (name) => `Log today's shift for ${name}?`,
    eveningShiftPrompt: (name) => `Record shift for ${name} today`,
    recordPaymentLabel: (name) => `Record payment from ${name}?`,
    recordPaymentPrompt: (name) => `${name} paid today`,
    checkBalanceLabel: (name, due) => `Check ${name} balance (${due})?`,
    checkBalancePrompt: (name) => `How much is due from ${name}?`,
    monthlySummaryLabel: "Check this month's earnings?",
    monthlySummaryPrompt: "What are my total earnings and payments this month?",
    morningTotalsLabel: "Check highest unpaid balance?",
    morningTotalsPrompt: "Which contractor currently owes me the most?",
    eveningRecapLabel: "Review this month's totals",
    eveningRecapPrompt: "What are my total earnings and payments this month?",
    emptyStarter1Label: "Record your first shift",
    emptyStarter1Prompt: "Worked for Ramesh today. Wage 700, paid 200.",
    emptyStarter2Label: "Record a later payment",
    emptyStarter2Prompt: "Ramesh paid 300 today",
    emptyStarter3Label: "How do split payments work?",
    emptyStarter3Prompt:
      "How do I record a partial payment received days later?",
  },
};

export function getProactiveSectionTitle(
  language: RegionLanguage,
  now: Date = new Date()
): string {
  const period = getTimePeriod(now);
  const t = TEMPLATES[language];
  if (period === "morning") return t.morningTitle;
  if (period === "afternoon") return t.afternoonTitle;
  return t.eveningTitle;
}

export function generateProactiveSuggestions(params: {
  language: RegionLanguage;
  entries: LedgerEntry[];
  summaries: ContractorSummary[];
  now?: Date;
}): ProactiveSuggestion[] {
  const { language, entries, summaries, now = new Date() } = params;
  const tpl = TEMPLATES[language];
  const period = getTimePeriod(now);
  const todayISO = getLocalDateISO(now);

  if (entries.length === 0 || summaries.length === 0) {
    return [
      {
        id: "starter-shift",
        kind: "shift",
        label: tpl.emptyStarter1Label,
        prompt: tpl.emptyStarter1Prompt,
      },
      {
        id: "starter-payment",
        kind: "payment",
        label: tpl.emptyStarter2Label,
        prompt: tpl.emptyStarter2Prompt,
      },
      {
        id: "starter-guide",
        kind: "guide",
        label: tpl.emptyStarter3Label,
        prompt: tpl.emptyStarter3Prompt,
      },
    ];
  }

  const latestEntry = [...entries].sort((a, b) => {
    const dateCmp = b.localDate.localeCompare(a.localDate);
    if (dateCmp !== 0) return dateCmp;
    return (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt);
  })[0];

  const lastContractorName =
    latestEntry?.contractorName || summaries[0].contractorName;
  const todayShiftLogged = entries.some(
    (e) => e.localDate === todayISO && e.type === "earnings"
  );
  const highestDue = [...summaries]
    .filter((s) => s.balanceDue > 0)
    .sort((a, b) => b.balanceDue - a.balanceDue)[0];

  const items: ProactiveSuggestion[] = [];

  if (!todayShiftLogged || period === "morning") {
    items.push({
      id: "proactive-shift-last",
      kind: "shift",
      label:
        period === "evening"
          ? tpl.eveningShiftLabel(lastContractorName)
          : tpl.recordShiftLabel(lastContractorName),
      prompt:
        period === "evening"
          ? tpl.eveningShiftPrompt(lastContractorName)
          : tpl.recordShiftPrompt(lastContractorName),
      contractorName: lastContractorName,
    });
  } else {
    items.push({
      id: "proactive-pay-last",
      kind: "payment",
      label: tpl.recordPaymentLabel(lastContractorName),
      prompt: tpl.recordPaymentPrompt(lastContractorName),
      contractorName: lastContractorName,
    });
  }

  if (highestDue) {
    items.push({
      id: "proactive-balance-due",
      kind: "balance",
      label: tpl.checkBalanceLabel(
        highestDue.contractorName,
        formatRupees(highestDue.balanceDue)
      ),
      prompt: tpl.checkBalancePrompt(highestDue.contractorName),
      contractorName: highestDue.contractorName,
    });

    if (!todayShiftLogged && highestDue.contractorName !== lastContractorName) {
      items.push({
        id: "proactive-pay-due",
        kind: "payment",
        label: tpl.recordPaymentLabel(highestDue.contractorName),
        prompt: tpl.recordPaymentPrompt(highestDue.contractorName),
        contractorName: highestDue.contractorName,
      });
    } else if (period === "morning" && todayShiftLogged) {
      items.push({
        id: "proactive-shift-anyway",
        kind: "shift",
        label: tpl.recordShiftLabel(lastContractorName),
        prompt: tpl.recordShiftPrompt(lastContractorName),
        contractorName: lastContractorName,
      });
    }
  }

  if (period === "evening") {
    items.push({
      id: "proactive-evening-summary",
      kind: "summary",
      label: tpl.eveningRecapLabel,
      prompt: tpl.eveningRecapPrompt,
    });
  } else if (period === "morning") {
    items.push({
      id: "proactive-morning-totals",
      kind: "summary",
      label: tpl.morningTotalsLabel,
      prompt: tpl.morningTotalsPrompt,
    });
  } else {
    items.push({
      id: "proactive-monthly-summary",
      kind: "summary",
      label: tpl.monthlySummaryLabel,
      prompt: tpl.monthlySummaryPrompt,
    });
  }

  return items.slice(0, 3);
}

/**
 * Deterministic regional assistant responder used when GEMINI_API_KEY is not configured
 * or network is unavailable offline. Computes exact ledger totals and drafts cleanly.
 */
export function answerAssistantLocally(params: {
  message: string;
  language: RegionLanguage;
  entries: LedgerEntry[];
  summaries: ContractorSummary[];
  activeMonth: string;
}): { reply: string; action: LocalAssistantAction } {
  const { message, language, entries, summaries, activeMonth } = params;
  const clean = message.trim();

  // 1. Monthly overview query
  const isMonthQuery =
    /(ఈ\s*నెల|నెల\s*మొత్తం|इस\s*महीने|मासिक|இந்த\s*மாதம்|மாத|या\s*महिन्यात|महिन्याची|this\s*month|monthly)/i.test(
      clean
    );
  if (isMonthQuery) {
    let earned = 0;
    let received = 0;
    for (const e of entries) {
      if (e.localDate.startsWith(activeMonth)) {
        if (e.type === "earnings") earned += e.amount;
        else received += e.amount;
      }
    }
    const due = earned - received;
    const eW = amountToRegionalWords(earned, language);
    const rW = amountToRegionalWords(received, language);
    const dW = amountToRegionalWords(Math.abs(due), language);
    const replies: Record<RegionLanguage, string> = {
      te: `ఈ నెలలో మొత్తం ${eW} సంపాదించారు, ${rW} అందాయి. నికర బాకీ ${dW}.`,
      hi: `इस महीने आपने कुल ${eW} कमाए हैं और ${rW} मिले हैं। कुल ${dW} बाकी हैं।`,
      ta: `இந்த மாதம் மொத்தம் ${eW} சம்பாதித்துள்ளீர்கள், ${rW} வந்துள்ளது. பாக்கி ${dW}.`,
      mr: `या महिन्यात एकूण ${eW} कमावले आहेत आणि ${rW} मिळाले आहेत. बाकी ${dW} आहे.`,
      en: `This month you earned ${eW} rupees and received ${rW} rupees. Net balance due is ${dW} rupees.`,
    };
    return {
      reply: replies[language],
      action: { type: "open_month_view" },
    };
  }

  // 2. Highest due / overall summary query
  const isHighestOrOverall =
    /(ఎక్కువ\s*బాకీ|అన్ని\s*కాంట్రాక్టర్|మొత్తం\s*బాకీ|सबसे\s*ज़्यादा|कुल\s*बकाया|அதிக\s*பாக்கி|மொத்த\s*பாக்கி|सर्वाधिक|एकूण\s*बाकी|most|owe\s*me|highest|overall)/i.test(
      clean
    );
  if (isHighestOrOverall) {
    if (summaries.length === 0) {
      const emptyReplies: Record<RegionLanguage, string> = {
        te: "ఇంకా ఏ కాంట్రాక్టర్ వివరాలు నమోదు కాలేదు.",
        hi: "अभी किसी ठेकेदार का हिसाब दर्ज नहीं है।",
        ta: "இன்னும் எந்த ஒப்பந்ததாரர் கணக்கும் பதியவில்லை.",
        mr: "अजून कोणत्याही ठेकेदाराचा हिशोब नोंदवलेला नाही.",
        en: "No contractor entries are recorded yet.",
      };
      return { reply: emptyReplies[language], action: { type: "none" } };
    }
    const totalEarned = summaries.reduce((s, c) => s + c.totalEarned, 0);
    const totalReceived = summaries.reduce((s, c) => s + c.totalReceived, 0);
    const totalDue = totalEarned - totalReceived;
    const topDue = [...summaries]
      .filter((s) => s.balanceDue > 0)
      .sort((a, b) => b.balanceDue - a.balanceDue)[0];

    const dueW = amountToRegionalWords(Math.max(0, totalDue), language);
    if (topDue) {
      const topW = amountToRegionalWords(topDue.balanceDue, language);
      const replies: Record<RegionLanguage, string> = {
        te: `అన్నింటికంటే ఎక్కువ బాకీ ${topDue.contractorName} దగ్గర ${topW} రావాలి. మొత్తం అన్ని ఖాతాల బాకీ ${dueW}.`,
        hi: `सबसे ज़्यादा ${topDue.contractorName} के पास ${topW} बाकी हैं। सभी ठेकेदारों से कुल ${dueW} बाकी हैं।`,
        ta: `மிக அதிகமாக ${topDue.contractorName} கிட்ட ${topW} வர வேண்டும். மொத்த பாக்கி ${dueW}.`,
        mr: `सर्वाधिक ${topDue.contractorName} कडून ${topW} येणे बाकी आहे. एकूण सर्व बाकी ${dueW} आहे.`,
        en: `${topDue.contractorName} currently owes the most at ${topW} rupees. Across everyone, ${dueW} rupees is due.`,
      };
      return { reply: replies[language], action: { type: "none" } };
    }

    const settledReplies: Record<RegionLanguage, string> = {
      te: "అందరి కాంట్రాక్టర్ల దగ్గర బాకీ మొత్తం క్లియర్ అయింది.",
      hi: "सभी ठेकेदारों का हिसाब पूरा चुकता हो चुका है।",
      ta: "அனைத்து ஒப்பந்ததாரர் கணக்குகளும் தீர்ந்துவிட்டன.",
      mr: "सर्व ठेकेदारांचा हिशोब पूर्ण झाला आहे.",
      en: "All contractor balances are settled with zero dues.",
    };
    return { reply: settledReplies[language], action: { type: "none" } };
  }

  // 3. Split-payment / how-to guide question
  const isSplitQuestion =
    /(ఎలా\s*నమోదు|कैसे\s*दर्ज|எப்படிப்?\s*பதிவு|नोंद\s*कशी|partial\s*payment|split\s*payment|how\s*do\s*i\s*record)/i.test(
      clean
    );
  if (isSplitQuestion) {
    const howToReplies: Record<RegionLanguage, string> = {
      te: "కూలి పని అయిన రోజు 'రమేష్ దగ్గర కూలి ఏడు వందలు, రెండు వందలు ఇచ్చాడు' అని చెప్పండి. తర్వాత డబ్బులు ఇచ్చిన రోజు 'రమేష్ మూడు వందలు ఇచ్చాడు' అని చెబితే చాలు, మిగతా బాకీ యాప్ లెక్క వేస్తుంది.",
      hi: "काम वाले दिन बोलें 'रमेश के पास दिहाड़ी सात सौ, दो सौ दिया'। बाद में जब बाकी पैसे मिलें तब सिर्फ़ 'रमेश ने तीन सौ दिए' बोलें, ऐप अपने आप बाकी हिसाब जोड़ लेगा।",
      ta: "வேலை செய்த நாளில் 'ரமேஷ் கிட்ட கூலி எழுநூறு, இருநூறு கொடுத்தார்' எனச் சொல்லுங்கள். பின்னர் பணம் தரும்போது 'ரமேஷ் முந்நூறு கொடுத்தார்' எனச் சொன்னால் போதும்.",
      mr: "कामाच्या दिवशी 'रमेशकडे मजुरी सातशे, दोनशे दिले' असे सांगा. नंतर उरलेले पैसे मिळाल्यावर फक्त 'रमेशने तीनशे दिले' असे सांगा, अॅप आपोआप बाकी मोजेल.",
      en: "On the workday say 'Worked for Ramesh, wage 700, paid 200'. Days later when they pay more, simply say 'Ramesh paid 300' and the balance updates automatically.",
    };
    return { reply: howToReplies[language], action: { type: "none" } };
  }

  // 4. General ledger query or record command via local parser + conversationEngine
  const contractors = summaries.map((s) => ({
    id: s.contractorId,
    name: s.contractorName,
    createdAt: Date.now(),
  }));
  const parsed = parseUtteranceLocal(clean, contractors, null);

  if (
    parsed.intent === "record_shift" ||
    parsed.intent === "record_payment" ||
    parsed.intent === "ambiguous_amount"
  ) {
    const outcome = processParsedUtterance(parsed, {
      entries,
      contractors,
      pendingDraft: null,
      lastSpokenReply: null,
      language,
      skipLocalSave: true,
    });
    const actionType: LocalAssistantAction["type"] =
      parsed.intent === "record_payment" ? "record_payment" : "record_shift";
    return {
      reply: outcome.replyText,
      action: parsed.contractorName
        ? {
            type: actionType,
            contractorName: parsed.contractorName,
            earnedAmount: parsed.earnedAmount ?? undefined,
            paidAmount: parsed.paidAmount ?? undefined,
            localDate:
              parsed.dateInfo.type === "unclear"
                ? getLocalDateISO()
                : parsed.dateInfo.localDate,
          }
        : { type: "none" },
    };
  }

  const outcome = processParsedUtterance(parsed, {
    entries,
    contractors,
    pendingDraft: null,
    lastSpokenReply: null,
    language,
    skipLocalSave: true,
  });

  if (parsed.intent !== "unclear") {
    return { reply: outcome.replyText, action: { type: "none" } };
  }

  const fallbackHelp: Record<RegionLanguage, string> = {
    te: "నన్ను మీ కాంట్రాక్టర్ బాకీ, ఈ నెల సంపాదన, లేదా కొత్త పని/పేమెంట్ నమోదు గురించి అడగండి.",
    hi: "आप मुझसे किसी ठेकेदार का बकाया, इस महीने की कमाई, या नया काम व पेमेंट दर्ज करने के बारे में पूछ सकते हैं।",
    ta: "ஒப்பந்ததாரர் பாக்கி, இந்த மாத வருமானம் அல்லது புதிய கூலி/பணம் பதிவு பற்றி என்னிடம் கேளுங்கள்.",
    mr: "तुम्ही मला ठेकेदाराची बाकी, या महिन्याची कमाई किंवा नवीन काम व पेमेंट नोंदवण्याबद्दल विचारू शकता.",
    en: "Ask me about any contractor's balance, this month's earnings, or tell me a shift or payment to record.",
  };
  return { reply: fallbackHelp[language], action: { type: "none" } };
}
