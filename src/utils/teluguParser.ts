import type { ContractorRecord, PendingDraft } from "../types/ledger";
import { getCanonicalContractorKey } from "./ledgerStorage";
import {
  extractNumbers,
  getLocalDateISO,
  normalizeDigits,
  shiftLocalDateISO,
} from "./teluguNumbers";

export type ParsedIntentType =
  | "confirm"
  | "cancel"
  | "replay"
  | "check_balance"
  | "check_history"
  | "record_shift"
  | "record_payment"
  | "ambiguous_amount"
  | "clarify_type"
  | "correct_draft"
  | "provide_amount"
  | "provide_date"
  | "select_contractor"
  | "unclear";

export type DateResolution =
  | { type: "today"; localDate: string }
  | { type: "yesterday"; localDate: string }
  | { type: "day_before_yesterday"; localDate: string }
  | { type: "explicit"; localDate: string }
  | { type: "unclear" }
  | { type: "omitted"; localDate: string };

export interface ParsedUtterance {
  intent: ParsedIntentType;
  contractorName?: string;
  earnedAmount?: number | null;
  paidAmount?: number | null;
  singleAmount?: number | null;
  clarifiedType?: "earnings" | "payment";
  paidMentionedWithoutAmount?: boolean;
  dateInfo: DateResolution;
  confident: boolean;
  rawTranscript: string;
}

const WAKE_WORD_CORE =
  "(?:hisaab|hisab|hissab|hesab|hisav|isaab|isab|hissa|he\\s+saab|he\\s+sab|हिसाब|हिशोब|इसाब|హిసాబ్|ఇసాబ్|హిసాబు|ஹிசாப்|இசாப்)";

const WAKE_TRIGGER_PREFIX =
  "(?:hey|hay|he|ok|okay|o\\.?\\s*k\\.?|oka|oke|hi|hello|హే|ఏ|ఓకే|ఒకే|ఓ\\s*కే|హాయ్|हे|ओके|ओ\\s*के|हाय|हाई|ஹே|ஓகே|ஓ\\s*கே|ஹாய்)";

const WAKE_BOL_SUFFIX = "(?:\\s+(?:bol|బోల్|बोल|போல்))?";

const WAKE_PHRASE_RE = new RegExp(
  `^(?:${WAKE_TRIGGER_PREFIX}\\s*${WAKE_WORD_CORE}${WAKE_BOL_SUFFIX}|${WAKE_WORD_CORE}\\s+(?:bol|బోల్|बोल|போல்))[\\s,.!?।:-]*`,
  "i"
);

const WAKE_CONTAINS_RE = new RegExp(
  `(?:${WAKE_TRIGGER_PREFIX}\\s*${WAKE_WORD_CORE}${WAKE_BOL_SUFFIX}|${WAKE_WORD_CORE}\\s+(?:bol|బోల్|बोल|போல்))`,
  "i"
);

export function containsWakePhrase(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return WAKE_PHRASE_RE.test(trimmed) || WAKE_CONTAINS_RE.test(trimmed);
}

export function stripWakePhrase(raw: string): {
  wakeDetected: boolean;
  remainder: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { wakeDetected: false, remainder: "" };
  if (WAKE_PHRASE_RE.test(trimmed)) {
    const remainder = trimmed
      .replace(WAKE_PHRASE_RE, "")
      .replace(/^[\s,.!?।:-]+/, "")
      .trim();
    return { wakeDetected: true, remainder };
  }
  const match = trimmed.match(WAKE_CONTAINS_RE);
  if (match && typeof match.index === "number") {
    const afterWake = trimmed
      .slice(match.index + match[0].length)
      .replace(/^[\s,.!?।:-]+/, "")
      .trim();
    return { wakeDetected: true, remainder: afterWake };
  }
  return { wakeDetected: false, remainder: trimmed };
}

const CONFIRM_RE =
  /^(అవును|అవునండి|అవున్|హా|హాఁ|సరే|ఓకే|ఒకే|నమోదు\s*చేయి|నమోదు\s*చెయ్యి|నమోదు\s*చేయండి|సేవ్\s*చేయి|हाँ|हां|ठीक\s*है|दर्ज\s*करो|दर्ज\s*करें|सेव\s*करो|हो|होय|नोंद\s*कर|ஆம்|ஆமா|சரி|பதிவு\s*செய்|yes|yeah|yep|ok|okay|confirm|save)[\s.!?।]*$/i;
const CANCEL_RE =
  /^(వద్దు|వద్దండి|కాదు|రద్దు|రద్దు\s*చేయి|ఆపేయ్|క్యాన్సిల్|नहीं|मत\s*करो|रद्द|नको|रद्द\s*कर|வேண்டாம்|இல்லை|ரத்து|no|nope|cancel|stop)[\s.!?।]*$/i;
const REPLAY_RE =
  /(మళ్లీ\s*చెప్పు|మళ్ళీ\s*చెప్పు|మరోసారి\s*చెప్పు|మళ్లీ\s*చెప్పండి|फिर\s*से\s*बोलो|दोबारा\s*बताओ|पुन्हा\s*सांग|மீண்டும்\s*சொல்லு|repeat|say\s*again)/i;

const WORK_KEYWORDS_RE =
  /(పని\s*చేశా|పని\s*చేసా|పని\s*చేసినా|పని|కూలి|కూలీ|సంపాదించా|సంపాదన|డ్యూటీ|షిఫ్ట్|काम\s*किया|दिहाड़ी|मजदूरी|कमाई|मजुरी|काम\s*केले|வேலை\s*செய்தேன்|கூலி|சம்பாதித்தேன்|\bwork\b|\bworked\b|\bshift\b|\bwages?\b|\bearned\b|\bearn\b|\bcoolie\b|\bkooli\b)/i;
const PAYMENT_KEYWORDS_RE =
  /(ఇచ్చాడు|ఇచ్చారు|ఇచ్చింది|ఇచ్చినది|ఇచ్చేసాడు|ఇచ్చా|ఇవ్వు|ఇవ్వాలి|చెల్లించు|చెల్లించా|జమ|అందింది|అందాయి|పేమెంట్|అడ్వాన్స్|డబ్బులు\s*ఇచ్చా|ఇవ్వడం|दिया|दिए|दिये|दीजिए|दो|मिले|मिला|पेमेंट|भुगतान|जमा|पैसे\s*दिए|दिले|दिला|द्या|मिळाले|भरणा|கொடுத்தார்|கொடுத்தேன்|கொடு|செலுத்து|வந்தது|வரவு|பணம்\s*கொடுத்தார்|\bpaid\b|\bpay\b|\bpaying\b|\bpayment\b|\breceived\b|\bgave\b|\badvance\b)/i;

const BALANCE_QUERY_RE =
  /(ఎంత\s*రావాలి|ఇంకా\s*ఎంత|ఎంత\s*బాకీ|బ్యాలెన్స్|హిసాబ్|లెక్క\s*చెప్పు|లెక్క|कितना\s*बाकी|कितना\s*बाक़ी|बकाया|हिसाब|येणे\s*बाकी|किती\s*बाकी|எவ்வளவு\s*வரணும்|பாக்கி|balance|due|pending|owe|how\s*much)/i;
const HISTORY_QUERY_RE =
  /(వివరాలు|పేమెంట్ల\s*వివరాలు|పని.*వివరాలు|లిస్ట్|రికార్డులు|హిస్టరీ|చరిత్ర|विवरण|हिसाब\s*बताओ|पूरी\s*लिस्ट|तपशील|यादी|விவரங்கள்|பட்டியல்|details|history|entries|statement)/i;

const UNCLEAR_DATE_RE =
  /(ఆ\s*మధ్య|పోయిన\s*వారం|గత\s*వారం|మొన్ననో|ఒక\s*రోజు|ఏదో\s*రోజు|తారీఖు\s*గుర్తులేదు|पिछले\s*हफ्ते|उस\s*दिन|याद\s*नहीं|गेल्या\s*आठवड्यात|போன\s*வாரம்|ஒரு\s*நாள்|last\s*week|some\s*day|few\s*days\s*ago)/i;

const MONTH_MAP: Record<string, number> = {
  జనవరి: 1,
  जनवरी: 1,
  ஜனவரி: 1,
  जानेवारी: 1,
  january: 1,
  jan: 1,
  ఫిబ్రవరి: 2,
  फ़रवरी: 2,
  फरवरी: 2,
  பிப்ரவரி: 2,
  फेब्रुवारी: 2,
  february: 2,
  feb: 2,
  మార్చి: 3,
  मार्च: 3,
  மார்ச்: 3,
  march: 3,
  mar: 3,
  ఏప్రిల్: 4,
  अप्रैल: 4,
  ஏப்ரல்: 4,
  एप्रिल: 4,
  april: 4,
  apr: 4,
  మే: 5,
  मई: 5,
  மே: 5,
  मे: 5,
  may: 5,
  జూన్: 6,
  जून: 6,
  ஜூன்: 6,
  june: 6,
  jun: 6,
  జూలై: 7,
  जुलाई: 7,
  ஜூலை: 7,
  जुलै: 7,
  july: 7,
  jul: 7,
  ఆగస్టు: 8,
  अगस्त: 8,
  ஆகஸ்ட்: 8,
  ऑगस्ट: 8,
  august: 8,
  aug: 8,
  సెప్టెంబర్: 9,
  सितंबर: 9,
  செப்டம்பர்: 9,
  सप्टेंबर: 9,
  september: 9,
  sep: 9,
  sept: 9,
  అక్టోబర్: 10,
  अक्टूबर: 10,
  அக்டோபர்: 10,
  ऑक्टोबर: 10,
  october: 10,
  oct: 10,
  నవంబర్: 11,
  नवंबर: 11,
  நவம்பர்: 11,
  नोव्हेंबर: 11,
  november: 11,
  nov: 11,
  డిసెంబర్: 12,
  दिसंबर: 12,
  டிசம்பர்: 12,
  डिसेंबर: 12,
  december: 12,
  dec: 12,
};

export function parseDateExpression(text: string): DateResolution {
  const norm = normalizeDigits(text).trim();

  if (UNCLEAR_DATE_RE.test(norm)) {
    return { type: "unclear" };
  }

  const isoMatch = norm.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return {
      type: "explicit",
      localDate: `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`,
    };
  }

  const dmyMatch = norm.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](20\d{2}))?\b/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = dmyMatch[3] ? Number(dmyMatch[3]) : new Date().getFullYear();
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return {
        type: "explicit",
        localDate: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      };
    }
  }

  for (const [mName, mNum] of Object.entries(MONTH_MAP)) {
    const re1 = new RegExp(`(\\d{1,2})\\s*(?:వ\\s*తేదీ)?\\s*${mName}`, "i");
    const re2 = new RegExp(`${mName}\\s*(\\d{1,2})`, "i");
    const m1 = norm.match(re1);
    const m2 = norm.match(re2);
    const dayStr = m1?.[1] ?? m2?.[1];
    if (dayStr) {
      const day = Number(dayStr);
      if (day >= 1 && day <= 31) {
        const year = new Date().getFullYear();
        return {
          type: "explicit",
          localDate: `${year}-${String(mNum).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
        };
      }
    }
  }

  if (/(ఈరోజు|ఈ\s*రోజు|నేడు|ఇవాళ|ఇవ్వాళ|आज|இன்று|today)/i.test(norm)) {
    return { type: "today", localDate: getLocalDateISO() };
  }
  if (/(నిన్నటిది|నిన్నటి|నిన్న|कल|काल|நேற்று|yesterday)/i.test(norm)) {
    return { type: "yesterday", localDate: shiftLocalDateISO(-1) };
  }
  if (/(మొన్నటిది|మొన్నటి|మొన్న|परसों|परवा|முந்தாநேற்று|day\s*before\s*yesterday)/i.test(norm)) {
    return { type: "day_before_yesterday", localDate: shiftLocalDateISO(-2) };
  }

  return { type: "omitted", localDate: getLocalDateISO() };
}

const NON_NAME_TOKENS = new Set([
  // Telugu
  "ఈరోజు", "ఈ", "రోజు", "ఇవాళ", "ఇవ్వాళ", "నిన్నటిది", "నిన్నటి", "నిన్న",
  "మొన్నటిది", "మొన్నటి", "మొన్న", "ఆ", "మధ్య", "పోయిన", "వారం", "గత",
  "నేను", "నాకు", "నా", "దగ్గర", "గారి", "గారు", "వద్ద", "కు", "కి", "లో", "తో",
  "పని", "చేశా", "చేసా", "చేశాను", "చేసినా", "కూలి", "కూలీ", "సంపాదించా", "సంపాదించాను",
  "సంపాదించారా", "సంపాదన", "ఇచ్చాడు", "ఇచ్చారు", "ఇచ్చింది", "ఇచ్చినది", "ఇచ్చేసాడు", "ఇచ్చా",
  "ఇవ్వు", "ఇవ్వాలి", "చెల్లించు", "చెల్లించా", "జమ",
  "అందింది", "అందాయి", "పేమెంట్ల", "పేమెంట్", "అడ్వాన్స్", "ఇంకా", "ఎంత", "రావాలి",
  "బాకీ", "బ్యాలెన్స్", "హిసాబ్", "లెక్క", "వివరాలు", "చెప్పు", "చెప్పండి", "చూపించు",
  "పేరు", "కాంట్రాక్టర్", "రూపాయలు", "రూపాయల", "రూపాయి", "మరియు", "లేక",
  "డబ్బులు", "డ్యూటీ", "షిఫ్ట్", "రాయండి", "రాద్దాం",
  // Hindi & Marathi
  "आज", "कल", "काल", "परसों", "परवा", "के", "पास", "से", "को", "ने", "में", "पर",
  "काम", "किया", "केले", "दिहाड़ी", "मजदूरी", "मजुरी", "कमाई", "दिया", "दिए", "दिये", "दीजिए", "दिले", "दिला", "द्या",
  "मिले", "मिला", "मिळाले", "पेमेंट", "भुगतान", "भरणा", "जमा", "पैसे", "रुपये", "रुपए", "रुपया",
  "और", "आणि", "कितना", "किती", "बाकी", "बाक़ी", "बकाया", "येणे", "हिसाब", "हिशोब",
  "विवरण", "तपशील", "बताओ", "सांग", "मेरे", "माझा", "माझे", "ठेकेदार", "कडे", "कडून", "लिखो", "लिहा",
  "अभी", "अजून", "सौ", "शंभर", "हजार", "हज़ार",
  // Tamil
  "இன்று", "நேற்று", "முந்தாநேற்று", "கிட்ட", "அவரிடம்", "வேலை", "செய்தேன்", "கூலி",
  "சம்பாதித்தேன்", "கொடுத்தார்", "கொடுத்தேன்", "கொடு", "செலுத்து", "வரவு", "வந்தது", "பணம்", "ரூபாய்", "எவ்வளவு", "வரணும்",
  "பாக்கி", "கணக்கு", "விவரங்கள்", "சொல்லு", "என்", "இன்னும்", "மற்றும்", "எழுது",
  "நூறு", "ஆயிரம்",
  // English & Shared numbers
  "నమోదు", "నమోదుచేయి", "చేయి", "చెయ్యి", "చెయ్",
  "दर्ज", "करो", "करें", "लिखो", "नोंद", "करा", "பதிவு", "செய்",
  "record", "log", "add", "enter", "save", "shift", "work", "worked", "working",
  "wage", "wages", "coolie", "kooli", "earned", "earn", "paid", "pay", "paying",
  "payment", "payments", "received", "receive", "gave", "give", "got", "send", "sending",
  "advance", "balance", "due", "pending", "details", "history", "entries",
  "statement", "record", "records", "rupees", "rupee", "rs", "inr", "cash",
  "money", "total", "amount", "and", "or", "for", "from", "with", "to", "at",
  "on", "in", "by", "of", "about", "the", "a", "an", "is", "are", "was",
  "were", "be", "been", "how", "much", "many", "what", "which", "who",
  "still", "yet", "already", "more", "less", "i", "me", "my", "we", "you",
  "your", "he", "him", "his", "she", "they", "them", "tell", "show", "check",
  "say", "again", "repeat", "confirm", "cancel", "yes", "no", "ok", "please",
  "okay", "contractor", "name", "day", "days", "date", "did", "do",
  "today", "yesterday", "tomorrow",
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight",
  "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen",
  "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "thirty",
  "forty", "fifty", "sixty", "seventy", "eighty", "ninety", "hundred",
  "hundreds", "thousand", "thousands",
  "సున్నా", "ఒక", "ఒకటి", "ఒక్క", "రెండు", "మూడు", "నాలుగు", "ఐదు", "అయిదు",
  "ఆరు", "ఏడు", "ఎనిమిది", "తొమ్మిది", "పది", "పదకొండు", "పన్నెండు", "పదమూడు",
  "పద్నాలుగు", "పదిహేను", "పదహారు", "పదిహేడు", "పద్దెనిమిది", "పందొమ్మిది",
  "ఇరవై", "ముప్పై", "నలభై", "యాభై", "అరవై", "డెబ్భై", "ఎనభై", "తొంభై",
  "వంద", "వందలు", "వందల", "నూరు", "నూట", "వెయ్యి", "వేయి", "వేలు", "వేల",
  "వెయ్యిన్నర", "వేయిన్నర",
  "एक", "दो", "दोन", "तीन", "चार", "पांच", "पाँच", "पाच", "छह", "छे", "सहा",
  "सात", "आठ", "नौ", "नऊ", "दस", "दहा", "बीस", "वीस", "तीस", "पचास", "पन्नास",
  "साठ", "सत्तर", "अस्सी", "नब्बे", "दोनशे", "तीनशे", "चारशे", "पाचशे",
  "सहाशे", "सातशे", "आठशे", "नऊशे",
  "ஒன்று", "ஒரு", "இரண்டு", "ரெண்டு", "மூன்று", "மூணு", "நான்கு", "நாலு",
  "ஐந்து", "அஞ்சு", "ஆறு", "ஏழு", "எட்டு", "ஒன்பது", "பத்து", "இருநூறு",
  "முந்நூறு", "நானூறு", "ஐநூறு", "அறுநூறு", "எழுநூறு", "எண்ணூறு", "தொள்ளாயிரம்",
]);

function stripRegionalDativeSuffix(token: string): string {
  // Telugu dative/postpositional attachments like రాముకి -> రాము, రాముకు -> రాము, రమేష్‌కు -> రమేష్
  const teCleaned = token.replace(/\u200c/g, "");
  if (/^[\u0C00-\u0C7F]+$/.test(teCleaned) && teCleaned.length >= 4) {
    const teMatch = teCleaned.match(/^(.{2,}?)(?:కి|కు|తో|గా|గారి|గారు)$/);
    if (teMatch) return teMatch[1];
  }
  // Tamil dative attachments like ராமுக்கு -> ராமு
  if (/^[\u0B80-\u0BFF]+$/.test(token) && token.length >= 5) {
    const taMatch = token.match(/^(.{2,}?)க்கு$/);
    if (taMatch) return taMatch[1];
  }
  // Marathi/Devanagari dative/ergative attachments like राजूला -> राजू, रामूला -> रामू, रामूने -> रामू
  if (/^[\u0900-\u097F]+$/.test(token) && token.length >= 4) {
    const mrMatch = token.match(/^(.{3,}?)(?:ला|कडे|ने)$/);
    if (mrMatch) return mrMatch[1];
  }
  return token;
}

function filterNameTokens(rawSegment: string): string | undefined {
  const tokens = rawSegment
    .split(/[\s,.!?₹।\-\d]+/)
    .map((t) => stripRegionalDativeSuffix(t.trim()))
    .filter((t) => t.length >= 2 && !NON_NAME_TOKENS.has(t.toLowerCase()));
  if (tokens.length === 0) return undefined;
  return tokens.slice(0, 2).join(" ");
}

export function extractContractorName(
  text: string,
  knownContractors: ContractorRecord[]
): string | undefined {
  const norm = normalizeDigits(text).trim();

  // 1. Direct match against known contractors (longest names first), including cross-script canonical aliases
  const sortedKnown = [...knownContractors].sort(
    (a, b) => b.name.length - a.name.length
  );
  const normLower = norm.toLowerCase();
  for (const c of sortedKnown) {
    if (normLower.includes(c.name.toLowerCase())) {
      return c.name;
    }
  }
  const canonicalUtteranceTokens = normLower
    .split(/[\s,.!?₹।\-\d]+/)
    .filter(Boolean)
    .map((tok) => getCanonicalContractorKey(stripRegionalDativeSuffix(tok)));
  for (const c of sortedKnown) {
    const cCanon = getCanonicalContractorKey(c.name);
    if (cCanon && canonicalUtteranceTokens.includes(cCanon)) {
      return c.name;
    }
  }

  // 2. Telugu "<name> దగ్గర" / Hindi "<name> के पास" / Tamil "<name> கிட்ட" / Marathi "<name> कडे"
  const postpositionMatch = norm.match(
    /(?:^|[\s,.])([\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7Fa-zA-Z]+(?:\s+[\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7Fa-zA-Z]+){0,2})\s+(?:గారి\s+)?(?:దగ్గర|వద్ద|के\s+पास|से|कிட்ட|कडे|कडून)(?=$|[\s,.!?।])/
  );
  if (postpositionMatch) {
    const candidate = filterNameTokens(postpositionMatch[1]);
    if (candidate) return candidate;
  }

  // 3. Explicit "పేరు X" or "కాంట్రాక్టర్ X"
  const explicitNameMatch = norm.match(
    /(?:పేరు|కాంట్రాక్టర్|नाम|ठेकेदार|பெயர்|नाव)\s+([\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7Fa-zA-Z]+(?:\s+[\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7Fa-zA-Z]+)?)(?=$|[\s,.!?।])/
  );
  if (explicitNameMatch) {
    const candidate = filterNameTokens(explicitNameMatch[1]);
    if (candidate) return candidate;
  }

  // 4. English prepositions ("for Ramesh", "from Ramesh", "with Ramesh")
  const englishPrepMatch = norm.match(
    /\b(?:for|from|with|to)\s+([a-zA-Z]{2,}(?:\s+[a-zA-Z]{2,})?)(?=$|[\s,.!?])/i
  );
  if (englishPrepMatch) {
    const candidate = filterNameTokens(englishPrepMatch[1]);
    if (candidate) return candidate;
  }

  // 5. Residual token extraction after filtering non-name words
  return filterNameTokens(norm);
}

function classifyAmounts(text: string): {
  earnedAmount: number | null;
  paidAmount: number | null;
  singleAmount: number | null;
  paidMentionedWithoutAmount: boolean;
} {
  const numbers = extractNumbers(text);
  const hasWork = WORK_KEYWORDS_RE.test(text);
  const hasPayment = PAYMENT_KEYWORDS_RE.test(text);

  if (numbers.length === 0) {
    return {
      earnedAmount: null,
      paidAmount: null,
      singleAmount: null,
      paidMentionedWithoutAmount: hasPayment,
    };
  }

  if (numbers.length === 1) {
    const val = numbers[0].value;
    if (hasWork && hasPayment) {
      const numMid = (numbers[0].start + numbers[0].end) / 2;
      const allWork = Array.from(
        text.matchAll(new RegExp(WORK_KEYWORDS_RE.source, "gi"))
      );
      const allPay = Array.from(
        text.matchAll(new RegExp(PAYMENT_KEYWORDS_RE.source, "gi"))
      );
      const minDist = (matches: RegExpMatchArray[]) =>
        matches.reduce((best, m) => {
          const idx = m.index ?? 0;
          const end = idx + m[0].length;
          const d =
            end <= numbers[0].start
              ? numbers[0].start - end
              : idx >= numbers[0].end
                ? idx - numbers[0].end + 4
                : Math.abs(idx - numMid);
          return Math.min(best, d);
        }, 9999);

      const workDist = minDist(allWork);
      const payDist = minDist(allPay);
      if (workDist <= payDist) {
        return {
          earnedAmount: val,
          paidAmount: null,
          singleAmount: val,
          paidMentionedWithoutAmount: true,
        };
      } else {
        return {
          earnedAmount: null,
          paidAmount: val,
          singleAmount: val,
          paidMentionedWithoutAmount: false,
        };
      }
    }
    if (hasWork) {
      return {
        earnedAmount: val,
        paidAmount: 0,
        singleAmount: val,
        paidMentionedWithoutAmount: false,
      };
    }
    if (hasPayment) {
      return {
        earnedAmount: null,
        paidAmount: val,
        singleAmount: val,
        paidMentionedWithoutAmount: false,
      };
    }
    return {
      earnedAmount: null,
      paidAmount: null,
      singleAmount: val,
      paidMentionedWithoutAmount: false,
    };
  }

  let earnedAmount: number | null = null;
  let paidAmount: number | null = null;
  const assigned = new Array<boolean>(numbers.length).fill(false);

  const contexts = numbers.map((n, idx) => {
    const windowStart = Math.max(0, idx === 0 ? 0 : numbers[idx - 1].end);
    const windowEnd = Math.min(
      text.length,
      idx === numbers.length - 1 ? text.length : numbers[idx + 1].start
    );
    const rawBefore = text.slice(windowStart, n.start);
    const rawAfter = text.slice(n.end, windowEnd);

    // Stop context across clause punctuation so "700, paid 200" doesn't leak "paid" backward into 700
    const beforeParts = rawBefore.split(/[,.;।]+/);
    const before = beforeParts[beforeParts.length - 1] ?? "";
    const afterParts = rawAfter.split(/[,.;।]+/);
    const after = afterParts[0] ?? "";

    const localCtx = `${before} ${after}`;
    return {
      value: n.value,
      localPay: PAYMENT_KEYWORDS_RE.test(localCtx),
      localWork: WORK_KEYWORDS_RE.test(localCtx),
    };
  });

  // Pass 1: Assign numbers with unambiguous local work/payment keywords
  for (let idx = 0; idx < contexts.length; idx++) {
    const c = contexts[idx];
    if (c.localPay && !c.localWork && paidAmount === null) {
      paidAmount = c.value;
      assigned[idx] = true;
    } else if (c.localWork && !c.localPay && earnedAmount === null) {
      earnedAmount = c.value;
      assigned[idx] = true;
    }
  }

  // Pass 2: Assign remaining untagged numbers in order (wage first, then payment)
  for (let idx = 0; idx < contexts.length; idx++) {
    if (assigned[idx]) continue;
    const c = contexts[idx];
    if (earnedAmount === null) {
      earnedAmount = c.value;
    } else if (paidAmount === null) {
      paidAmount = c.value;
    }
  }

  return {
    earnedAmount,
    paidAmount,
    singleAmount: numbers[0].value,
    paidMentionedWithoutAmount: false,
  };
}

export function parseUtteranceLocal(
  rawTranscript: string,
  knownContractors: ContractorRecord[],
  pendingDraft: PendingDraft | null
): ParsedUtterance {
  const { remainder } = stripWakePhrase(rawTranscript);
  const text = normalizeDigits(remainder).trim();
  const dateInfo = parseDateExpression(text);

  if (!text || text.length < 2) {
    return {
      intent: "unclear",
      dateInfo,
      confident: true,
      rawTranscript,
    };
  }

  if (REPLAY_RE.test(text)) {
    return {
      intent: "replay",
      dateInfo,
      confident: true,
      rawTranscript,
    };
  }

  if (CONFIRM_RE.test(text)) {
    return {
      intent: "confirm",
      dateInfo,
      confident: true,
      rawTranscript,
    };
  }
  if (CANCEL_RE.test(text)) {
    return {
      intent: "cancel",
      dateInfo,
      confident: true,
      rawTranscript,
    };
  }

  if (pendingDraft && !pendingDraft.confirmed) {
    if (
      pendingDraft.kind === "needs_contractor_disambiguation" &&
      pendingDraft.candidateContractors
    ) {
      const lower = text.toLowerCase();
      const matched = pendingDraft.candidateContractors.find((c) =>
        lower.includes(c.name.toLowerCase())
      );
      if (matched) {
        return {
          intent: "select_contractor",
          contractorName: matched.name,
          dateInfo,
          confident: true,
          rawTranscript,
        };
      }
    }

    if (pendingDraft.kind === "ambiguous_single_amount") {
      const isPay = PAYMENT_KEYWORDS_RE.test(text);
      const isWork = WORK_KEYWORDS_RE.test(text);
      if (isPay && !isWork) {
        return {
          intent: "clarify_type",
          clarifiedType: "payment",
          dateInfo,
          confident: true,
          rawTranscript,
        };
      }
      if (isWork && !isPay) {
        return {
          intent: "clarify_type",
          clarifiedType: "earnings",
          dateInfo,
          confident: true,
          rawTranscript,
        };
      }
    }

    if (pendingDraft.kind === "needs_payment_amount") {
      const nums = extractNumbers(text);
      if (nums.length === 1 && !WORK_KEYWORDS_RE.test(text)) {
        return {
          intent: "provide_amount",
          singleAmount: nums[0].value,
          paidAmount: nums[0].value,
          dateInfo,
          confident: true,
          rawTranscript,
        };
      }
    }

    if (pendingDraft.kind === "needs_wage_amount") {
      const { earnedAmount, paidAmount, singleAmount } = classifyAmounts(text);
      const val = earnedAmount ?? singleAmount;
      if (val && val > 0) {
        return {
          intent: "provide_amount",
          singleAmount: val,
          earnedAmount: val,
          paidAmount: paidAmount ?? undefined,
          dateInfo,
          confident: true,
          rawTranscript,
        };
      }
    }

    if (
      (pendingDraft.kind === "needs_date" || pendingDraft.dateUnclear) &&
      dateInfo.type !== "omitted" &&
      dateInfo.type !== "unclear" &&
      extractNumbers(text).length === 0
    ) {
      return {
        intent: "provide_date",
        dateInfo,
        confident: true,
        rawTranscript,
      };
    }

    const nums = extractNumbers(text);
    const hasWork = WORK_KEYWORDS_RE.test(text);
    const hasPay = PAYMENT_KEYWORDS_RE.test(text);
    const hasExplicitDateOnly =
      nums.length === 0 &&
      dateInfo.type !== "omitted" &&
      dateInfo.type !== "unclear" &&
      !BALANCE_QUERY_RE.test(text) &&
      !HISTORY_QUERY_RE.test(text);

    if (hasExplicitDateOnly && !hasWork && !hasPay) {
      return {
        intent: "correct_draft",
        dateInfo,
        confident: true,
        rawTranscript,
      };
    }

    if (
      nums.length === 1 &&
      hasPay !== hasWork &&
      !BALANCE_QUERY_RE.test(text) &&
      !HISTORY_QUERY_RE.test(text)
    ) {
      const maybeContractor = extractContractorName(text, knownContractors);
      const sameOrOmittedContractor =
        !maybeContractor ||
        maybeContractor.toLowerCase() ===
          (pendingDraft.contractorName ?? "").toLowerCase();

      if (sameOrOmittedContractor) {
        if (hasPay) {
          return {
            intent: "correct_draft",
            paidAmount: nums[0].value,
            dateInfo,
            confident: true,
            rawTranscript,
          };
        }
        if (hasWork) {
          return {
            intent: "correct_draft",
            earnedAmount: nums[0].value,
            dateInfo,
            confident: true,
            rawTranscript,
          };
        }
      }
    }
  }

  if (HISTORY_QUERY_RE.test(text)) {
    const contractorName = extractContractorName(text, knownContractors);
    return {
      intent: "check_history",
      contractorName,
      dateInfo,
      confident: Boolean(contractorName),
      rawTranscript,
    };
  }

  if (BALANCE_QUERY_RE.test(text)) {
    const contractorName = extractContractorName(text, knownContractors);
    return {
      intent: "check_balance",
      contractorName,
      dateInfo,
      confident: Boolean(contractorName),
      rawTranscript,
    };
  }

  const contractorName = extractContractorName(text, knownContractors);
  const {
    earnedAmount,
    paidAmount,
    singleAmount,
    paidMentionedWithoutAmount,
  } = classifyAmounts(text);

  const hasWork = WORK_KEYWORDS_RE.test(text);
  const hasPay = PAYMENT_KEYWORDS_RE.test(text);

  if (hasWork || (earnedAmount !== null && earnedAmount > 0)) {
    return {
      intent: "record_shift",
      contractorName,
      earnedAmount,
      paidAmount,
      paidMentionedWithoutAmount,
      dateInfo,
      confident: Boolean(contractorName),
      rawTranscript,
    };
  }

  if (hasPay) {
    return {
      intent: "record_payment",
      contractorName,
      paidAmount,
      paidMentionedWithoutAmount,
      dateInfo,
      confident: Boolean(
        contractorName && (paidAmount || paidMentionedWithoutAmount)
      ),
      rawTranscript,
    };
  }

  if (contractorName && singleAmount && singleAmount > 0) {
    return {
      intent: "ambiguous_amount",
      contractorName,
      singleAmount,
      dateInfo,
      confident: true,
      rawTranscript,
    };
  }

  return {
    intent: "unclear",
    contractorName,
    earnedAmount,
    paidAmount,
    singleAmount,
    paidMentionedWithoutAmount,
    dateInfo,
    confident: false,
    rawTranscript,
  };
}
