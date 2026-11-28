export type EntryType = "earnings" | "payment";

export interface LedgerEntry {
  id: string;
  contractorId: string;
  contractorName: string;
  localDate: string; // YYYY-MM-DD in device local timezone
  type: EntryType;
  amount: number;
  draftId: string;
  createdAt: number;
  updatedAt: number;
}

export interface ContractorRecord {
  id: string;
  name: string;
  createdAt: number;
}

export interface ContractorSummary {
  contractorId: string;
  contractorName: string;
  totalEarned: number;
  totalReceived: number;
  balanceDue: number;
  entryCount: number;
  earningsCount: number;
  paymentCount: number;
  lastDate: string;
}

export type DraftKind =
  | "shift"
  | "payment"
  | "ambiguous_single_amount"
  | "needs_wage_amount"
  | "needs_payment_amount"
  | "needs_date"
  | "needs_contractor_disambiguation";

export interface PendingDraft {
  draftId: string;
  kind: DraftKind;
  contractorId?: string;
  contractorName?: string;
  candidateContractors?: { id: string; name: string }[];
  localDate: string;
  dateUnclear?: boolean;
  earnedAmount: number | null;
  paidAmount: number | null;
  ambiguousAmount?: number | null;
  paidMentioned?: boolean;
  confirmed: boolean;
}

export interface ConversationMessage {
  id: string;
  role: "worker" | "app";
  text: string;
  timestamp: number;
  audioUnavailable?: boolean;
}
