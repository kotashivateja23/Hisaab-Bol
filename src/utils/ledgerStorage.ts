import type {
  ContractorRecord,
  ContractorSummary,
  EntryType,
  LedgerEntry,
  PendingDraft,
} from "../types/ledger";
import type { RegionLanguage } from "./i18n";
import { validateEntryAmount } from "./wageValidation";

const ENTRIES_KEY = "hisaab_bol_entries_v1";
const CONTRACTORS_KEY = "hisaab_bol_contractors_v1";
const CONFIRMED_DRAFTS_KEY = "hisaab_bol_confirmed_drafts_v1";

export function generateId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

interface MultiScriptName {
  canonical: string;
  en: string;
  te: string;
  hi: string; // also used for mr (Devanagari)
  ta: string;
  aliases: string[];
}

const KNOWN_MULTI_SCRIPT_NAMES: MultiScriptName[] = [
  { canonical: "ramesh", en: "Ramesh", te: "రమేష్", hi: "रमेश", ta: "ரமேஷ்", aliases: ["ramesh", "రమేష్", "रमेश", "ரமேஷ்"] },
  { canonical: "suresh", en: "Suresh", te: "సురేష్", hi: "सुरेश", ta: "சுரேஷ்", aliases: ["suresh", "సురేష్", "सुरेश", "சுரேஷ்"] },
  { canonical: "raju", en: "Raju", te: "రాజు", hi: "राजू", ta: "ராஜு", aliases: ["raju", "రాజు", "राजू", "ராஜு"] },
  { canonical: "mahesh", en: "Mahesh", te: "మహేష్", hi: "महेश", ta: "மகேஷ்", aliases: ["mahesh", "మహేష్", "महेश", "மகேஷ்"] },
  { canonical: "srinu", en: "Srinu", te: "శ్రీను", hi: "श्रीनू", ta: "ஸ்ரீனு", aliases: ["srinu", "శ్రీను", "श्रीनू", "ஸ்ரீனு"] },
  { canonical: "venkatesh", en: "Venkatesh", te: "వెంకటేష్", hi: "वेंकटेश", ta: "வெங்கடேஷ்", aliases: ["venkatesh", "వెంకటేష్", "वेंकटेश", "வெங்கடேஷ்"] },
  { canonical: "ravi", en: "Ravi", te: "రవి", hi: "रवि", ta: "ரவி", aliases: ["ravi", "రవి", "रवि", "ரவி"] },
  { canonical: "kiran", en: "Kiran", te: "కిరణ్", hi: "किरण", ta: "கிரண்", aliases: ["kiran", "కిరణ్", "किरण", "கிரண்"] },
  { canonical: "naresh", en: "Naresh", te: "నరేష్", hi: "नरेश", ta: "நரேஷ்", aliases: ["naresh", "నరేష్", "नरेश", "நரேஷ்"] },
  { canonical: "prakash", en: "Prakash", te: "ప్రకాష్", hi: "प्रकाश", ta: "பிரகாஷ்", aliases: ["prakash", "ప్రకాష్", "प्रकाश", "பிரகாஷ்"] },
  { canonical: "ganesh", en: "Ganesh", te: "గణేష్", hi: "गणेश", ta: "கணேஷ்", aliases: ["ganesh", "గణేష్", "गणेश", "கணேஷ்"] },
  { canonical: "laxman", en: "Laxman", te: "లక్ష్మణ్", hi: "लक्ष्मण", ta: "லக்ஷ்மண்", aliases: ["laxman", "lakshman", "లక్ష్మణ్", "लक्ष्मण", "லக்ஷ்மண்"] },
  { canonical: "mallesh", en: "Mallesh", te: "మల్లేష్", hi: "मल्लेश", ta: "மல்லேஷ்", aliases: ["mallesh", "మల్లేష్", "मल्लेश", "மல்லேஷ்"] },
  { canonical: "yadagiri", en: "Yadagiri", te: "యాదగిరి", hi: "यादगिरि", ta: "யாதகிரி", aliases: ["yadagiri", "యాదగిరి", "यादगिरि", "யாதகிரி"] },
  { canonical: "narsimha", en: "Narsimha", te: "నర్సింహ", hi: "नरसिम्हा", ta: "நரசிம்மா", aliases: ["narsimha", "నర్సింహ", "नरसिम्हा", "நரசிம்மா"] },
  { canonical: "kishan", en: "Kishan", te: "కిషన్", hi: "किशन", ta: "கிஷன்", aliases: ["kishan", "కిషన్", "किशन", "கிஷன்"] },
  { canonical: "shankar", en: "Shankar", te: "శంకర్", hi: "शंकर", ta: "சங்கர்", aliases: ["shankar", "శంకర్", "शंकर", "சங்கர்"] },
  { canonical: "ramu", en: "Ramu", te: "రాము", hi: "रामू", ta: "ராமு", aliases: ["ramu", "రాము", "रामू", "ராமு"] },
  { canonical: "somu", en: "Somu", te: "సోము", hi: "सोमू", ta: "சோமு", aliases: ["somu", "సోము", "सोमू", "சோமு"] },
];

const ALIAS_LOOKUP = new Map<string, MultiScriptName>();
for (const entry of KNOWN_MULTI_SCRIPT_NAMES) {
  for (const alias of entry.aliases) {
    ALIAS_LOOKUP.set(alias.toLowerCase(), entry);
  }
}

function formatNameForLanguage(entry: MultiScriptName, lang: RegionLanguage): string {
  if (lang === "en") return entry.en;
  if (lang === "hi" || lang === "mr") return entry.hi;
  if (lang === "ta") return entry.ta;
  return entry.te;
}

export function getCanonicalContractorKey(raw: string): string {
  const tokens = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .split(" ")
    .filter(Boolean);
  return tokens
    .map((tok) => ALIAS_LOOKUP.get(tok)?.canonical ?? tok)
    .join(" ");
}

export function normalizeContractorDisplayName(
  raw: string,
  lang: RegionLanguage = "te"
): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  const lower = cleaned.toLowerCase();
  const direct = ALIAS_LOOKUP.get(lower);
  if (direct) {
    return formatNameForLanguage(direct, lang);
  }
  const parts = cleaned.split(" ");
  const firstMatch = ALIAS_LOOKUP.get(parts[0].toLowerCase());
  if (parts.length > 1 && firstMatch) {
    return [formatNameForLanguage(firstMatch, lang), ...parts.slice(1)].join(" ");
  }
  if (lang === "en" && /^[a-z\s]+$/i.test(cleaned)) {
    return parts
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
      .join(" ");
  }
  return cleaned;
}

export function loadEntries(): LedgerEntry[] {
  try {
    const raw = localStorage.getItem(ENTRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEntries(entries: LedgerEntry[]): void {
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
}

export function loadContractors(): ContractorRecord[] {
  try {
    const raw = localStorage.getItem(CONTRACTORS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveContractors(contractors: ContractorRecord[]): void {
  localStorage.setItem(CONTRACTORS_KEY, JSON.stringify(contractors));
}

export function loadConfirmedDraftIds(): string[] {
  try {
    const raw = localStorage.getItem(CONFIRMED_DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveConfirmedDraftIds(ids: string[]): void {
  localStorage.setItem(CONFIRMED_DRAFTS_KEY, JSON.stringify(ids.slice(-200)));
}

/**
 * Matches a spoken contractor name against existing contractors across scripts.
 * Returns:
 * - exact single match if unambiguous
 * - multiple candidates if the spoken name could refer to two or more contractors
 * - empty array if this is a brand-new contractor
 */
export function findContractorCandidates(
  spokenName: string,
  contractors: ContractorRecord[]
): ContractorRecord[] {
  const norm = getCanonicalContractorKey(spokenName);
  if (!norm) return [];

  const partialMatches = contractors.filter((c) => {
    const cNorm = getCanonicalContractorKey(c.name);
    if (!cNorm) return false;
    if (cNorm === norm) return true;
    const cTokens = cNorm.split(/\s+/);
    const sTokens = norm.split(/\s+/);
    if (sTokens.length === 1 && cTokens.some((t) => t === norm || t.startsWith(norm))) {
      return true;
    }
    return cNorm.includes(norm) || norm.includes(cNorm);
  });

  if (partialMatches.length <= 1) {
    return partialMatches;
  }

  const exactMatches = partialMatches.filter(
    (c) => getCanonicalContractorKey(c.name) === norm
  );
  if (exactMatches.length === 1 && (norm.includes(" ") || exactMatches.length < partialMatches.length)) {
    return exactMatches;
  }

  return partialMatches;
}

export function resolveOrCreateContractor(
  name: string,
  explicitId?: string,
  lang: RegionLanguage = "te"
): { contractor: ContractorRecord; contractors: ContractorRecord[] } {
  const contractors = loadContractors();
  const cleanName = normalizeContractorDisplayName(name, lang);
  const canonicalKey = getCanonicalContractorKey(cleanName);

  if (explicitId) {
    const byId = contractors.find((c) => c.id === explicitId);
    if (byId) {
      return { contractor: byId, contractors };
    }
  }

  const exact = contractors.find(
    (c) =>
      c.name.trim().toLowerCase() === cleanName.toLowerCase() ||
      getCanonicalContractorKey(c.name) === canonicalKey
  );
  if (exact) {
    return { contractor: exact, contractors };
  }

  const created: ContractorRecord = {
    id: generateId("ctr"),
    name: cleanName,
    createdAt: Date.now(),
  };
  const next = [...contractors, created];
  saveContractors(next);
  return { contractor: created, contractors: next };
}

export interface AtomicSaveResult {
  saved: boolean;
  alreadyConfirmed: boolean;
  entries: LedgerEntry[];
  contractors: ContractorRecord[];
  createdEntries: LedgerEntry[];
}

/**
 * Atomically saves a confirmed draft (shift earnings and/or payment) as one operation.
 * Idempotent on draftId: confirming the same draft twice is completely harmless.
 */
export function saveDraftAtomically(
  draft: PendingDraft,
  lang: RegionLanguage = "te"
): AtomicSaveResult {
  const confirmedIds = loadConfirmedDraftIds();
  const existingEntries = loadEntries();
  const existingContractors = loadContractors();

  if (draft.confirmed || confirmedIds.includes(draft.draftId)) {
    return {
      saved: false,
      alreadyConfirmed: true,
      entries: existingEntries,
      contractors: existingContractors,
      createdEntries: [],
    };
  }

  const rawName = draft.contractorName?.trim();
  if (!rawName) {
    return {
      saved: false,
      alreadyConfirmed: false,
      entries: existingEntries,
      contractors: existingContractors,
      createdEntries: [],
    };
  }

  const { contractor, contractors } = resolveOrCreateContractor(
    rawName,
    draft.contractorId,
    lang
  );

  const now = Date.now();
  const createdEntries: LedgerEntry[] = [];

  if (draft.earnedAmount !== null && draft.earnedAmount > 0) {
    const earnedCheck = validateEntryAmount(draft.earnedAmount, "earnings");
    if (earnedCheck.valid && earnedCheck.value !== null) {
      createdEntries.push({
        id: generateId("ent"),
        contractorId: contractor.id,
        contractorName: contractor.name,
        localDate: draft.localDate,
        type: "earnings",
        amount: earnedCheck.value,
        draftId: draft.draftId,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  if (draft.paidAmount !== null && draft.paidAmount > 0) {
    const paidCheck = validateEntryAmount(draft.paidAmount, "payment");
    if (paidCheck.valid && paidCheck.value !== null) {
      createdEntries.push({
        id: generateId("ent"),
        contractorId: contractor.id,
        contractorName: contractor.name,
        localDate: draft.localDate,
        type: "payment",
        amount: paidCheck.value,
        draftId: draft.draftId,
        createdAt: now + 1,
        updatedAt: now + 1,
      });
    }
  }

  if (createdEntries.length === 0) {
    return {
      saved: false,
      alreadyConfirmed: false,
      entries: existingEntries,
      contractors,
      createdEntries: [],
    };
  }

  const nextEntries = [...existingEntries, ...createdEntries];
  saveEntries(nextEntries);
  saveConfirmedDraftIds([...confirmedIds, draft.draftId]);

  return {
    saved: true,
    alreadyConfirmed: false,
    entries: nextEntries,
    contractors,
    createdEntries,
  };
}

export function updateLedgerEntry(
  entryId: string,
  patch: { amount?: number; type?: EntryType; localDate?: string; contractorName?: string }
): LedgerEntry[] {
  const entries = loadEntries();
  const now = Date.now();
  const next = entries.map((e) => {
    if (e.id !== entryId) return e;
    const nextType = patch.type ?? e.type;
    let nextAmount = e.amount;
    if (patch.amount !== undefined) {
      const check = validateEntryAmount(patch.amount, nextType);
      if (!check.valid || check.value === null) {
        return e;
      }
      nextAmount = check.value;
    }
    return {
      ...e,
      amount: nextAmount,
      type: nextType,
      localDate: patch.localDate ?? e.localDate,
      contractorName: patch.contractorName ?? e.contractorName,
      updatedAt: now,
    };
  });
  saveEntries(next);
  return next;
}

export function deleteLedgerEntry(entryId: string): LedgerEntry[] {
  const entries = loadEntries();
  const next = entries.filter((e) => e.id !== entryId);
  saveEntries(next);
  return next;
}

export function clearAllLedgerData(): void {
  localStorage.removeItem(ENTRIES_KEY);
  localStorage.removeItem(CONTRACTORS_KEY);
  localStorage.removeItem(CONFIRMED_DRAFTS_KEY);
}

/**
 * Computes each contractor's balance strictly in code:
 * totalEarned - totalReceived = balanceDue
 */
export function calculateContractorSummaries(
  entries: LedgerEntry[]
): ContractorSummary[] {
  const map = new Map<string, ContractorSummary>();

  for (const entry of entries) {
    const existing = map.get(entry.contractorId) ?? {
      contractorId: entry.contractorId,
      contractorName: entry.contractorName,
      totalEarned: 0,
      totalReceived: 0,
      balanceDue: 0,
      entryCount: 0,
      earningsCount: 0,
      paymentCount: 0,
      lastDate: entry.localDate,
    };

    if (entry.type === "earnings") {
      existing.totalEarned += entry.amount;
      existing.earningsCount += 1;
    } else {
      existing.totalReceived += entry.amount;
      existing.paymentCount += 1;
    }

    existing.entryCount += 1;
    existing.balanceDue = existing.totalEarned - existing.totalReceived;
    if (entry.localDate > existing.lastDate) {
      existing.lastDate = entry.localDate;
    }

    map.set(entry.contractorId, existing);
  }

  return Array.from(map.values()).sort((a, b) =>
    b.lastDate.localeCompare(a.lastDate)
  );
}

export function getContractorHistory(
  entries: LedgerEntry[],
  contractorId: string
): LedgerEntry[] {
  return entries
    .filter((e) => e.contractorId === contractorId)
    .sort((a, b) => {
      const dateCmp = a.localDate.localeCompare(b.localDate);
      if (dateCmp !== 0) return dateCmp;
      return a.createdAt - b.createdAt;
    });
}
