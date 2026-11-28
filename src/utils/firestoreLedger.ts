import type { User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import type {
  ContractorRecord,
  EntryType,
  LedgerEntry,
  PendingDraft,
} from "../types/ledger";
import type { RegionLanguage } from "./i18n";
import {
  generateId,
  getCanonicalContractorKey,
  normalizeContractorDisplayName,
} from "./ledgerStorage";
import { validateEntryAmount } from "./wageValidation";

export interface UserProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  preferredLanguage: RegionLanguage;
  createdAt: number;
  updatedAt: number;
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (
    val &&
    typeof val === "object" &&
    "toMillis" in val &&
    typeof (val as { toMillis: () => number }).toMillis === "function"
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === "number") return val;
  return Date.now();
}

export function isVerifiedAuthUser(user: User | null): user is User {
  return Boolean(user && user.uid && user.email && user.emailVerified);
}

export async function ensureUserProfile(
  user: User,
  preferredLanguage: RegionLanguage
): Promise<UserProfileDoc> {
  const path = `users/${user.uid}`;
  const ref = doc(db, "users", user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid ?? user.uid),
        displayName: String(data.displayName ?? user.displayName ?? "Worker"),
        email: String(data.email ?? user.email ?? ""),
        photoURL:
          typeof data.photoURL === "string" && data.photoURL
            ? data.photoURL
            : undefined,
        preferredLanguage: (data.preferredLanguage as RegionLanguage) || preferredLanguage,
        createdAt: toMillis(data.createdAt),
        updatedAt: toMillis(data.updatedAt),
      };
    }

    const displayName = (
      user.displayName?.trim() ||
      user.email?.split("@")[0] ||
      "Worker"
    ).slice(0, 100);
    const email = (user.email || "").slice(0, 200);
    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName,
      email,
      preferredLanguage,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (user.photoURL && user.photoURL.trim()) {
      payload.photoURL = user.photoURL.trim().slice(0, 500);
    }

    await setDoc(ref, payload);
    const now = Date.now();
    return {
      uid: user.uid,
      displayName,
      email,
      photoURL:
        typeof payload.photoURL === "string" ? payload.photoURL : undefined,
      preferredLanguage,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileDoc(
  uid: string,
  patch: { displayName?: string; preferredLanguage?: RegionLanguage }
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, "users", uid);
  try {
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.displayName !== undefined) {
      const clean = patch.displayName.trim().slice(0, 100);
      if (clean.length >= 1) {
        updatePayload.displayName = clean;
      }
    }
    if (patch.preferredLanguage !== undefined) {
      updatePayload.preferredLanguage = patch.preferredLanguage;
    }
    await updateDoc(ref, updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToUserLedger(
  uid: string,
  onContractors: (contractors: ContractorRecord[]) => void,
  onEntries: (entries: LedgerEntry[]) => void
): () => void {
  const contractorsPath = `users/${uid}/contractors`;
  const entriesPath = `users/${uid}/entries`;

  const contractorsQ = query(
    collection(db, "users", uid, "contractors"),
    where("ownerId", "==", uid)
  );
  const entriesQ = query(
    collection(db, "users", uid, "entries"),
    where("ownerId", "==", uid)
  );

  const unsubContractors = onSnapshot(
    contractorsQ,
    (snapshot) => {
      const list: ContractorRecord[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            name: String(data.name ?? ""),
            createdAt: toMillis(data.createdAt),
          };
        })
        .sort((a, b) => a.createdAt - b.createdAt);
      onContractors(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, contractorsPath);
    }
  );

  const unsubEntries = onSnapshot(
    entriesQ,
    (snapshot) => {
      const list: LedgerEntry[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            contractorId: String(data.contractorId ?? ""),
            contractorName: String(data.contractorName ?? ""),
            localDate: String(data.localDate ?? ""),
            type: (data.type === "payment" ? "payment" : "earnings") as EntryType,
            amount: Number(data.amount ?? 0),
            draftId: String(data.draftId ?? ""),
            createdAt: toMillis(data.createdAt),
            updatedAt: toMillis(data.updatedAt),
          };
        })
        .sort((a, b) => {
          const dateCmp = a.localDate.localeCompare(b.localDate);
          if (dateCmp !== 0) return dateCmp;
          return a.createdAt - b.createdAt;
        });
      onEntries(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, entriesPath);
    }
  );

  return () => {
    unsubContractors();
    unsubEntries();
  };
}

export async function saveDraftToFirestore(
  user: User,
  draft: PendingDraft,
  existingContractors: ContractorRecord[],
  existingEntries: LedgerEntry[],
  preferredLanguage: RegionLanguage
): Promise<{ alreadyConfirmed: boolean; savedContractorId: string | null }> {
  const uid = user.uid;
  if (
    draft.confirmed ||
    existingEntries.some((e) => e.draftId === draft.draftId)
  ) {
    return { alreadyConfirmed: true, savedContractorId: null };
  }

  const rawName = draft.contractorName?.trim();
  if (!rawName) {
    return { alreadyConfirmed: false, savedContractorId: null };
  }

  await ensureUserProfile(user, preferredLanguage);

  const cleanName = normalizeContractorDisplayName(rawName, preferredLanguage).slice(0, 100);
  const canonicalKey = getCanonicalContractorKey(cleanName);
  let targetContractor =
    (draft.contractorId
      ? existingContractors.find((c) => c.id === draft.contractorId)
      : undefined) ||
    existingContractors.find(
      (c) =>
        c.name.trim().toLowerCase() === cleanName.toLowerCase() ||
        getCanonicalContractorKey(c.name) === canonicalKey
    );

  const batch = writeBatch(db);
  let needsNewContractor = !targetContractor;
  if (!targetContractor) {
    targetContractor = {
      id: generateId("ctr"),
      name: cleanName,
      createdAt: Date.now(),
    };
  } else {
    // Double-check Firestore doc presence so security rule existsAfter always succeeds
    try {
      const ctrSnap = await getDoc(
        doc(db, "users", uid, "contractors", targetContractor.id)
      );
      if (!ctrSnap.exists()) {
        needsNewContractor = true;
      }
    } catch {
      // Proceed; rule check handles authorization
    }
  }

  if (needsNewContractor) {
    const ctrRef = doc(db, "users", uid, "contractors", targetContractor.id);
    batch.set(ctrRef, {
      id: targetContractor.id,
      ownerId: uid,
      name: targetContractor.name,
      createdAt: serverTimestamp(),
    });
  }

  let wroteAnyEntry = false;

  if (draft.earnedAmount !== null && draft.earnedAmount > 0) {
    const earnedCheck = validateEntryAmount(draft.earnedAmount, "earnings");
    if (!earnedCheck.valid || earnedCheck.value === null) {
      throw new Error("Invalid daily wage amount.");
    }
    const earnedId = generateId("ent");
    const entRef = doc(db, "users", uid, "entries", earnedId);
    batch.set(entRef, {
      id: earnedId,
      ownerId: uid,
      contractorId: targetContractor.id,
      contractorName: targetContractor.name,
      localDate: draft.localDate,
      type: "earnings",
      amount: earnedCheck.value,
      draftId: draft.draftId.slice(0, 128),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    wroteAnyEntry = true;
  }

  if (draft.paidAmount !== null && draft.paidAmount > 0) {
    const paidCheck = validateEntryAmount(draft.paidAmount, "payment");
    if (!paidCheck.valid || paidCheck.value === null) {
      throw new Error("Invalid payment amount.");
    }
    const paidId = generateId("ent");
    const entRef = doc(db, "users", uid, "entries", paidId);
    batch.set(entRef, {
      id: paidId,
      ownerId: uid,
      contractorId: targetContractor.id,
      contractorName: targetContractor.name,
      localDate: draft.localDate,
      type: "payment",
      amount: paidCheck.value,
      draftId: draft.draftId.slice(0, 128),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    wroteAnyEntry = true;
  }

  if (!wroteAnyEntry) {
    return { alreadyConfirmed: false, savedContractorId: null };
  }

  const batchPath = `users/${uid}/entries`;
  try {
    await batch.commit();
    return {
      alreadyConfirmed: false,
      savedContractorId: targetContractor.id,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, batchPath);
  }
}

export async function updateFirestoreEntry(
  uid: string,
  entryId: string,
  patch: {
    amount: number;
    type: EntryType;
    localDate: string;
    contractorName?: string;
  }
): Promise<void> {
  const amountCheck = validateEntryAmount(patch.amount, patch.type);
  if (!amountCheck.valid || amountCheck.value === null) {
    throw new Error("Invalid entry amount.");
  }
  const path = `users/${uid}/entries/${entryId}`;
  const ref = doc(db, "users", uid, "entries", entryId);
  try {
    const payload: Record<string, unknown> = {
      amount: amountCheck.value,
      type: patch.type,
      localDate: patch.localDate,
      updatedAt: serverTimestamp(),
    };
    if (patch.contractorName && patch.contractorName.trim()) {
      payload.contractorName = patch.contractorName.trim().slice(0, 100);
    }
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFirestoreEntry(
  uid: string,
  entryId: string
): Promise<void> {
  const path = `users/${uid}/entries/${entryId}`;
  const ref = doc(db, "users", uid, "entries", entryId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllFirestoreEntries(
  uid: string,
  entryIds: string[]
): Promise<void> {
  if (entryIds.length === 0) return;
  const CHUNK_SIZE = 350;
  const path = `users/${uid}/entries`;
  try {
    for (let i = 0; i < entryIds.length; i += CHUNK_SIZE) {
      const chunk = entryIds.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.delete(doc(db, "users", uid, "entries", id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncLocalEntriesToFirestore(
  user: User,
  localContractors: ContractorRecord[],
  localEntries: LedgerEntry[],
  cloudContractors: ContractorRecord[],
  cloudEntries: LedgerEntry[],
  preferredLanguage: RegionLanguage
): Promise<number> {
  if (localEntries.length === 0) return 0;

  await ensureUserProfile(user, preferredLanguage);
  const uid = user.uid;

  const cloudEntryKeys = new Set(
    cloudEntries.map((e) => `${e.id}|${e.draftId}|${e.type}`)
  );
  const cloudEntryIds = new Set(cloudEntries.map((e) => e.id));
  const cloudDraftTypeKeys = new Set(
    cloudEntries.map((e) => `${e.draftId}|${e.type}`)
  );

  const contractorById = new Map<string, ContractorRecord>();
  const contractorByName = new Map<string, ContractorRecord>();
  for (const c of cloudContractors) {
    contractorById.set(c.id, c);
    contractorByName.set(c.name.trim().toLowerCase(), c);
  }

  const missingContractors: ContractorRecord[] = [];
  const resolveContractor = (
    localContractorId: string,
    fallbackName: string
  ): ContractorRecord => {
    const byId = contractorById.get(localContractorId);
    if (byId) return byId;
    const localCtr = localContractors.find((c) => c.id === localContractorId);
    const cleanName = (localCtr?.name || fallbackName || "Contractor")
      .trim()
      .slice(0, 100);
    const byName = contractorByName.get(cleanName.toLowerCase());
    if (byName) return byName;

    const safeId = /^[a-zA-Z0-9_-]{1,128}$/.test(localContractorId)
      ? localContractorId
      : generateId("ctr");
    const created: ContractorRecord = {
      id: safeId,
      name: cleanName,
      createdAt: Date.now(),
    };
    contractorById.set(created.id, created);
    contractorByName.set(cleanName.toLowerCase(), created);
    missingContractors.push(created);
    return created;
  };

  const missingEntries: LedgerEntry[] = [];
  for (const e of localEntries) {
    if (
      cloudEntryIds.has(e.id) ||
      cloudDraftTypeKeys.has(`${e.draftId}|${e.type}`) ||
      cloudEntryKeys.has(`${e.id}|${e.draftId}|${e.type}`)
    ) {
      continue;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.localDate) || e.amount <= 0) {
      continue;
    }
    const targetCtr = resolveContractor(e.contractorId, e.contractorName);
    const safeEntryId = /^[a-zA-Z0-9_-]{1,128}$/.test(e.id)
      ? e.id
      : generateId("ent");
    missingEntries.push({
      ...e,
      id: safeEntryId,
      contractorId: targetCtr.id,
      contractorName: targetCtr.name,
      draftId: (e.draftId || safeEntryId).slice(0, 128),
      amount: Math.min(10000000, Math.max(1, Math.round(e.amount))),
    });
  }

  if (missingContractors.length === 0 && missingEntries.length === 0) {
    return 0;
  }

  const ops: Array<{
    ref: ReturnType<typeof doc>;
    data: Record<string, unknown>;
  }> = [];

  for (const c of missingContractors) {
    ops.push({
      ref: doc(db, "users", uid, "contractors", c.id),
      data: {
        id: c.id,
        ownerId: uid,
        name: c.name,
        createdAt: serverTimestamp(),
      },
    });
  }
  for (const e of missingEntries) {
    ops.push({
      ref: doc(db, "users", uid, "entries", e.id),
      data: {
        id: e.id,
        ownerId: uid,
        contractorId: e.contractorId,
        contractorName: e.contractorName,
        localDate: e.localDate,
        type: e.type,
        amount: e.amount,
        draftId: e.draftId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
  }

  const CHUNK_SIZE = 350;
  try {
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const chunk = ops.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const op of chunk) {
        batch.set(op.ref, op.data);
      }
      await batch.commit();
    }
    return missingEntries.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/entries`);
  }
}
