import { UI_STRINGS, type RegionLanguage } from "./i18n";

const REGIONAL_DIGITS: Record<string, string> = {
  // Telugu
  "౦": "0",
  "౧": "1",
  "౨": "2",
  "౩": "3",
  "౪": "4",
  "౫": "5",
  "౬": "6",
  "౭": "7",
  "౮": "8",
  "౯": "9",
  // Devanagari (Hindi / Marathi)
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
  // Tamil
  "௦": "0",
  "௧": "1",
  "௨": "2",
  "௩": "3",
  "௪": "4",
  "௫": "5",
  "௬": "6",
  "௭": "7",
  "௮": "8",
  "௯": "9",
};

const WORD_VALUES: Record<string, number> = {
  // Telugu
  సున్నా: 0,
  ఒక: 1,
  ఒకటి: 1,
  ఒక్క: 1,
  రెండు: 2,
  మూడు: 3,
  నాలుగు: 4,
  ఐదు: 5,
  అయిదు: 5,
  ఆరు: 6,
  ఏడు: 7,
  ఎనిమిది: 8,
  తొమ్మిది: 9,
  పది: 10,
  పదకొండు: 11,
  పన్నెండు: 12,
  పదమూడు: 13,
  పద్నాలుగు: 14,
  పదిహేను: 15,
  పదహారు: 16,
  పదిహేడు: 17,
  పద్దెనిమిది: 18,
  పందొమ్మిది: 19,
  ఇరవై: 20,
  ముప్పై: 30,
  నలభై: 40,
  యాభై: 50,
  అరవై: 60,
  డెబ్భై: 70,
  ఎనభై: 80,
  తొంభై: 90,
  వెయ్యిన్నర: 1500,
  వేయిన్నర: 1500,
  ఒకటిన్నర: 1.5,
  రెండున్నర: 2.5,

  // Hindi & Marathi
  शून्य: 0,
  एक: 1,
  दो: 2,
  दोन: 2,
  तीन: 3,
  चार: 4,
  पांच: 5,
  पाँच: 5,
  पाच: 5,
  छह: 6,
  छे: 6,
  सहा: 6,
  सात: 7,
  आठ: 8,
  नौ: 9,
  नऊ: 9,
  दस: 10,
  दहा: 10,
  ग्यारह: 11,
  अकरा: 11,
  बारह: 12,
  बारा: 12,
  तेरह: 13,
  तेरा: 13,
  चौदह: 14,
  चौदा: 14,
  पंद्रह: 15,
  पंधरा: 15,
  सोलह: 16,
  सोळा: 16,
  सत्रह: 17,
  सतरा: 17,
  अठारह: 18,
  अठरा: 18,
  उन्नीस: 19,
  एकोणीस: 19,
  बीस: 20,
  वीस: 20,
  पच्चीस: 25,
  पंचवीस: 25,
  तीस: 30,
  चालीस: 40,
  चाळीस: 40,
  पचास: 50,
  पन्नास: 50,
  साठ: 60,
  सत्तर: 70,
  पचहत्तर: 75,
  अस्सी: 80,
  ऐंशी: 80,
  नब्बे: 90,
  नव्वद: 90,
  डेढ़: 1.5,
  दीड: 1.5,
  ढाई: 2.5,
  अडीच: 2.5,
  // Marathi compound hundreds
  शंभर: 100,
  दोनशे: 200,
  तीनशे: 300,
  चारशे: 400,
  पाचशे: 500,
  सहाशे: 600,
  सातशे: 700,
  आठशे: 800,
  नऊशे: 900,

  // Tamil
  பூஜ்ஜியம்: 0,
  ஒன்று: 1,
  ஒரு: 1,
  இரண்டு: 2,
  ரெண்டு: 2,
  மூன்று: 3,
  மூணு: 3,
  நான்கு: 4,
  நாலு: 4,
  ஐந்து: 5,
  அஞ்சு: 5,
  ஆறு: 6,
  ஏழு: 7,
  எட்டு: 8,
  ஒன்பது: 9,
  பத்து: 10,
  பதினொன்று: 11,
  பன்னிரண்டு: 12,
  பதிமூன்று: 13,
  பதினான்கு: 14,
  பதினைந்து: 15,
  பதினாறு: 16,
  பதினேழு: 17,
  பதினெட்டு: 18,
  பத்தொன்பது: 19,
  இருபது: 20,
  முப்பது: 30,
  நாற்பது: 40,
  ஐம்பது: 50,
  அறுபது: 60,
  எழுபது: 70,
  எண்பது: 80,
  தொண்ணூறு: 90,
  நூறு: 100,
  இருநூறு: 200,
  முந்நூறு: 300,
  நானூறு: 400,
  ஐநூறு: 500,
  அறுநூறு: 600,
  எழுநூறு: 700,
  எண்ணூறு: 800,
  தொள்ளாயிரம்: 900,
  ஆயிரம்: 1000,

  // English
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

const HUNDRED_WORDS = new Set([
  "వంద",
  "వందలు",
  "వందల",
  "నూరు",
  "నూట",
  "सौ",
  "शंभर",
  "நூறு",
  "நூற்று",
  "hundred",
  "hundreds",
]);

const THOUSAND_WORDS = new Set([
  "వెయ్యి",
  "వేయి",
  "వేలు",
  "వేల",
  "हजार",
  "हज़ार",
  "ஆயிரம்",
  "ஆயிரத்து",
  "thousand",
  "thousands",
]);

const NOISE_CURRENCY_WORDS = new Set([
  "రూపాయలు",
  "రూపాయల",
  "రూపాయి",
  "रुपये",
  "रुपए",
  "रुपया",
  "ரூபாய்",
  "rupees",
  "rupee",
  "rs",
  "inr",
  "and",
  "మరియు",
  "और",
  "ஆக",
  "आणि",
]);

const COMPOUND_HUNDRED_VALUES = new Set([
  100, 200, 300, 400, 500, 600, 700, 800, 900,
]);

export function normalizeDigits(input: string): string {
  return input.replace(/[౦-౯०-९௦-௯]/g, (d) => REGIONAL_DIGITS[d] ?? d);
}

export interface ExtractedNumber {
  value: number;
  start: number;
  end: number;
  raw: string;
}

/**
 * Extracts all numeric values (digits, Telugu/Hindi/Tamil/Marathi words, English words, or mixed)
 * in order of appearance, along with character offsets for context matching.
 */
export function extractNumbers(text: string): ExtractedNumber[] {
  const normalized = normalizeDigits(text).toLowerCase();
  const tokenRegex =
    /[a-z]+|[\u0900-\u0963\u0966-\u097F]+|[\u0B80-\u0BFF]+|[\u0C00-\u0C7F]+|\d+(?:,\d{3})*(?:\.\d+)?/g;
  const tokens: { word: string; start: number; end: number }[] = [];

  let m: RegExpExecArray | null;
  while ((m = tokenRegex.exec(normalized)) !== null) {
    tokens.push({ word: m[0], start: m.index, end: m.index + m[0].length });
  }

  const results: ExtractedNumber[] = [];
  let i = 0;

  while (i < tokens.length) {
    const startIdx = i;
    let total = 0;
    let current = 0;
    let consumed = false;
    let usedDigitToken = false;
    let lastEnd = tokens[i].end;

    while (i < tokens.length) {
      const tok = tokens[i];
      const w = tok.word;

      // Never merge numbers across clause/sentence punctuation (. , ! ? ।)
      if (consumed) {
        const gap = normalized.slice(tokens[i - 1].end, tok.start);
        if (/[.,!?।]/.test(gap)) {
          break;
        }
      }

      if (consumed && NOISE_CURRENCY_WORDS.has(w)) {
        const next = tokens[i + 1];
        if (
          next &&
          (WORD_VALUES[next.word] !== undefined ||
            HUNDRED_WORDS.has(next.word) ||
            THOUSAND_WORDS.has(next.word) ||
            /^\d/.test(next.word))
        ) {
          i++;
          continue;
        }
        break;
      }

      if (/^\d+(?:,\d{3})*(?:\.\d+)?$/.test(w)) {
        const num = Number(w.replace(/,/g, ""));
        if (consumed && current > 0) {
          break;
        }
        current += num;
        consumed = true;
        usedDigitToken = true;
        lastEnd = tok.end;
        i++;
        continue;
      }

      if (w === "వెయ్యిన్నర" || w === "వేయిన్నర") {
        if (consumed && current > 0) break;
        total += 1500;
        consumed = true;
        lastEnd = tok.end;
        i++;
        break;
      }

      if (WORD_VALUES[w] !== undefined) {
        const val = WORD_VALUES[w];
        // Ignore standalone Hindi imperative verb "दो" ("give") when an amount was already parsed
        const atClauseEnd =
          i === tokens.length - 1 ||
          /[.,!?।]/.test(
            normalized.slice(tok.end, tokens[i + 1]?.start ?? normalized.length)
          );
        if (!consumed && w === "दो" && results.length > 0 && atClauseEnd) {
          break;
        }
        if (consumed && usedDigitToken) {
          break;
        }
        // Compound hundred words (e.g. Marathi "सातशे" = 700, Tamil "எழுநூறு" = 700)
        if (COMPOUND_HUNDRED_VALUES.has(val)) {
          if (consumed && (current > 0 || (total > 0 && total % 1000 !== 0))) {
            break;
          }
          total += val;
          consumed = true;
          lastEnd = tok.end;
          i++;
          continue;
        }

        if (val === 1000) {
          if (current === 0) {
            current = 1000;
          } else {
            current = current * 1000;
          }
          total += current;
          current = 0;
          consumed = true;
          lastEnd = tok.end;
          i++;
          continue;
        }

        if (consumed && current >= 100 && val < 100) {
          current += val;
        } else if (consumed && current >= 20 && current % 10 === 0 && val < 10) {
          current += val;
        } else if (!consumed) {
          current = val;
        } else {
          break;
        }
        consumed = true;
        lastEnd = tok.end;
        i++;
        continue;
      }

      if (HUNDRED_WORDS.has(w)) {
        if (w === "నూట") {
          current = 100;
        } else if (current === 0) {
          current = 100;
        } else {
          current = current * 100;
        }
        total += current;
        current = 0;
        consumed = true;
        lastEnd = tok.end;
        i++;
        continue;
      }

      if (THOUSAND_WORDS.has(w)) {
        if (current === 0) {
          current = 1000;
        } else {
          current = current * 1000;
        }
        total += current;
        current = 0;
        consumed = true;
        lastEnd = tok.end;
        i++;
        continue;
      }

      break;
    }

    if (consumed) {
      const finalValue = total + current;
      if (finalValue > 0) {
        results.push({
          value: Math.round(finalValue),
          start: tokens[startIdx].start,
          end: lastEnd,
          raw: text.slice(tokens[startIdx].start, lastEnd),
        });
      }
    } else {
      i++;
    }
  }

  return results;
}

export function parseSingleNumber(text: string): number | null {
  const nums = extractNumbers(text);
  if (nums.length === 0) return null;
  return nums[0].value;
}

const TE_UNITS = [
  "",
  "ఒక",
  "రెండు",
  "మూడు",
  "నాలుగు",
  "ఐదు",
  "ఆరు",
  "ఏడు",
  "ఎనిమిది",
  "తొమ్మిది",
];

const TE_UNITS_STANDALONE = [
  "సున్నా",
  "ఒకటి",
  "రెండు",
  "మూడు",
  "నాలుగు",
  "ఐదు",
  "ఆరు",
  "ఏడు",
  "ఎనిమిది",
  "తొమ్మిది",
];

const TE_TEENS = [
  "పది",
  "పదకొండు",
  "పన్నెండు",
  "పదమూడు",
  "పద్నాలుగు",
  "పదిహేను",
  "పదహారు",
  "పదిహేడు",
  "పద్దెనిమిది",
  "పందొమ్మిది",
];

const TE_TENS = [
  "",
  "పది",
  "ఇరవై",
  "ముప్పై",
  "నలభై",
  "యాభై",
  "అరవై",
  "డెబ్భై",
  "ఎనభై",
  "తొంభై",
];

function twoDigitsToTelugu(n: number): string {
  if (n < 10) return TE_UNITS_STANDALONE[n];
  if (n < 20) return TE_TEENS[n - 10];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones === 0
    ? TE_TENS[tens]
    : `${TE_TENS[tens]} ${TE_UNITS_STANDALONE[ones]}`;
}

export function amountToTeluguWords(amount: number): string {
  const n = Math.round(Math.abs(amount));
  if (n === 0) return "సున్నా";
  if (n < 100) return twoDigitsToTelugu(n);

  const parts: string[] = [];

  const lakhs = Math.floor(n / 100000);
  let rem = n % 100000;

  if (lakhs > 0) {
    parts.push(lakhs === 1 ? "లక్ష" : `${twoDigitsToTelugu(lakhs)} లక్షల`);
  }

  const thousands = Math.floor(rem / 1000);
  rem = rem % 1000;

  if (thousands > 0) {
    if (thousands === 1) {
      parts.push("వెయ్యి");
    } else {
      parts.push(
        rem === 0
          ? `${twoDigitsToTelugu(thousands)} వేలు`
          : `${twoDigitsToTelugu(thousands)} వేల`
      );
    }
  }

  const hundreds = Math.floor(rem / 100);
  rem = rem % 100;

  if (hundreds > 0) {
    if (hundreds === 1) {
      parts.push(rem === 0 ? "వంద" : "నూట");
    } else {
      parts.push(
        rem === 0 ? `${TE_UNITS[hundreds]} వందలు` : `${TE_UNITS[hundreds]} వందల`
      );
    }
  }

  if (rem > 0) {
    parts.push(twoDigitsToTelugu(rem));
  }

  return parts.join(" ");
}

const HI_SMALL = [
  "शून्य",
  "एक",
  "दो",
  "तीन",
  "चार",
  "पांच",
  "छह",
  "सात",
  "आठ",
  "नौ",
  "दस",
  "ग्यारह",
  "बारह",
  "तेरह",
  "चौदह",
  "पंद्रह",
  "सोलह",
  "सत्रह",
  "अठारह",
  "उन्नीस",
];

function amountToHindiWords(amount: number): string {
  const n = Math.round(Math.abs(amount));
  if (n === 0) return "शून्य";
  if (n < 20) return HI_SMALL[n];
  if (n < 100) return `${n}`;
  const parts: string[] = [];
  const thousands = Math.floor(n / 1000);
  let rem = n % 1000;
  if (thousands > 0) {
    parts.push(
      thousands < 20 ? `${HI_SMALL[thousands]} हजार` : `${thousands} हजार`
    );
  }
  const hundreds = Math.floor(rem / 100);
  rem = rem % 100;
  if (hundreds > 0) {
    parts.push(`${HI_SMALL[hundreds]} सौ`);
  }
  if (rem > 0) {
    parts.push(rem < 20 ? HI_SMALL[rem] : `${rem}`);
  }
  return parts.join(" ");
}

const MR_HUNDREDS = [
  "",
  "शंभर",
  "दोनशे",
  "तीनशे",
  "चारशे",
  "पाचशे",
  "सहाशे",
  "सातशे",
  "आठशे",
  "नऊशे",
];

const MR_SMALL = [
  "शून्य",
  "एक",
  "दोन",
  "तीन",
  "चार",
  "पाच",
  "सहा",
  "सात",
  "आठ",
  "नऊ",
  "दहा",
];

function amountToMarathiWords(amount: number): string {
  const n = Math.round(Math.abs(amount));
  if (n === 0) return "शून्य";
  if (n <= 10) return MR_SMALL[n];
  if (n < 100) return `${n}`;
  const parts: string[] = [];
  const thousands = Math.floor(n / 1000);
  let rem = n % 1000;
  if (thousands > 0) {
    parts.push(
      thousands <= 10 ? `${MR_SMALL[thousands]} हजार` : `${thousands} हजार`
    );
  }
  const hundreds = Math.floor(rem / 100);
  rem = rem % 100;
  if (hundreds > 0) {
    parts.push(MR_HUNDREDS[hundreds]);
  }
  if (rem > 0) {
    parts.push(rem <= 10 ? MR_SMALL[rem] : `${rem}`);
  }
  return parts.join(" ");
}

const TA_HUNDREDS = [
  "",
  "நூறு",
  "இருநூறு",
  "முந்நூறு",
  "நானூறு",
  "ஐநூறு",
  "அறுநூறு",
  "எழுநூறு",
  "எண்ணூறு",
  "தொள்ளாயிரம்",
];

const TA_SMALL = [
  "பூஜ்ஜியம்",
  "ஒன்று",
  "இரண்டு",
  "மூன்று",
  "நான்கு",
  "ஐந்து",
  "ஆறு",
  "ஏழு",
  "எட்டு",
  "ஒன்பது",
  "பத்து",
];

function amountToTamilWords(amount: number): string {
  const n = Math.round(Math.abs(amount));
  if (n === 0) return "பூஜ்ஜியம்";
  if (n <= 10) return TA_SMALL[n];
  if (n < 100) return `${n}`;
  const parts: string[] = [];
  const thousands = Math.floor(n / 1000);
  let rem = n % 1000;
  if (thousands > 0) {
    if (thousands === 1) {
      parts.push(rem > 0 ? "ஆயிரத்து" : "ஆயிரம்");
    } else {
      parts.push(
        thousands <= 10 ? `${TA_SMALL[thousands]} ஆயிரம்` : `${thousands} ஆயிரம்`
      );
    }
  }
  const hundreds = Math.floor(rem / 100);
  rem = rem % 100;
  if (hundreds > 0) {
    parts.push(TA_HUNDREDS[hundreds]);
  }
  if (rem > 0) {
    parts.push(rem <= 10 ? TA_SMALL[rem] : `${rem}`);
  }
  return parts.join(" ");
}

const EN_ONES = [
  "",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const EN_TENS = [
  "",
  "",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
];

function twoDigitsToEnglish(n: number): string {
  if (n < 20) return EN_ONES[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones === 0 ? EN_TENS[tens] : `${EN_TENS[tens]} ${EN_ONES[ones]}`;
}

function amountToEnglishWords(amount: number): string {
  const n = Math.round(Math.abs(amount));
  if (n === 0) return "zero";
  const parts: string[] = [];
  const lakhs = Math.floor(n / 100000);
  let rem = n % 100000;
  if (lakhs > 0) {
    parts.push(`${twoDigitsToEnglish(lakhs)} lakh`);
  }
  const thousands = Math.floor(rem / 1000);
  rem = rem % 1000;
  if (thousands > 0) {
    parts.push(`${twoDigitsToEnglish(thousands)} thousand`);
  }
  const hundreds = Math.floor(rem / 100);
  rem = rem % 100;
  if (hundreds > 0) {
    parts.push(`${EN_ONES[hundreds]} hundred`);
  }
  if (rem > 0) {
    parts.push(twoDigitsToEnglish(rem));
  }
  return parts.join(" ");
}

export function amountToRegionalWords(
  amount: number,
  lang: RegionLanguage = "te"
): string {
  switch (lang) {
    case "hi":
      return amountToHindiWords(amount);
    case "ta":
      return amountToTamilWords(amount);
    case "mr":
      return amountToMarathiWords(amount);
    case "en":
      return amountToEnglishWords(amount);
    case "te":
    default:
      return amountToTeluguWords(amount);
  }
}

export function getLocalDateISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftLocalDateISO(
  daysDelta: number,
  base: Date = new Date()
): string {
  const d = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + daysDelta
  );
  return getLocalDateISO(d);
}

export function formatRegionalDate(
  localDate: string,
  lang: RegionLanguage = "te",
  includeRelative = true
): string {
  const strings = UI_STRINGS[lang];
  const today = getLocalDateISO();
  const yesterday = shiftLocalDateISO(-1);
  if (includeRelative) {
    if (localDate === today) return strings.todayWord;
    if (localDate === yesterday) return strings.yesterdayWord;
  }
  const parts = localDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return localDate;
  const [, month, day] = parts;
  const monthName = strings.months[month - 1] ?? String(month);
  return `${day} ${monthName}`;
}

export function formatRegionalFullDate(
  localDate: string,
  lang: RegionLanguage = "te"
): string {
  const strings = UI_STRINGS[lang];
  const today = getLocalDateISO();
  const yesterday = shiftLocalDateISO(-1);
  const parts = localDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return localDate;
  const [, month, day] = parts;
  const monthName = strings.months[month - 1] ?? String(month);
  if (localDate === today) return `${strings.todayWord} (${day} ${monthName})`;
  if (localDate === yesterday)
    return `${strings.yesterdayWord} (${day} ${monthName})`;
  return `${day} ${monthName} ${parts[0]}`;
}

export function formatRegionalMonthYear(
  yearMonth: string,
  lang: RegionLanguage = "te"
): string {
  const [yStr, mStr] = yearMonth.split("-");
  const m = Number(mStr);
  const monthName = UI_STRINGS[lang].months[m - 1] ?? mStr;
  return `${monthName} ${yStr}`;
}

export function formatTeluguDate(
  localDate: string,
  includeRelative = true
): string {
  return formatRegionalDate(localDate, "te", includeRelative);
}

export function formatFullDisplayDate(localDate: string): string {
  return formatRegionalFullDate(localDate, "te");
}

export function formatRupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
