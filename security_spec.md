# Hisaab Bol Security Specification (Phase 0)

## Data Invariants

1. **PII Isolation**: User profile documents (`/users/{userId}`) contain PII (`email`, `displayName`) and are readable/writable strictly by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`). Collection-level listing of `/users` is denied (`allow list: if false`).
2. **Tenant Isolation**: Every contractor and ledger entry resides under `/users/{userId}/...` and carries an immutable `ownerId == request.auth.uid`.
3. **Referential & Atomic Integrity**: A ledger entry cannot be created unless its referenced contractor exists or is created atomically in the same batch (`existsAfter(/databases/$(database)/documents/users/$(userId)/contractors/$(incoming().contractorId))`).
4. **Immutable Ownership & Timestamps**: `uid`, `id`, `ownerId`, `draftId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)

1. Unauthenticated read or write on `/users/uid1/entries/ent1`.
2. Unverified email (`email_verified: false`) creating `/users/uid1`.
3. Cross-tenant `get` or `list` on `/users/victimUid/entries` by `attackerUid`.
4. Shadow field injection (`isAdmin: true`) on `/users/uid1` creation.
5. Role/ownership spoofing (`ownerId: "victimUid"`) inside `/users/attackerUid/entries/ent1`.
6. Document ID poisoning (`id` > 128 chars or containing invalid symbols like `../admin`).
7. Oversized `contractorName` (> 100 chars) causing resource exhaustion.
8. Invalid `localDate` format (`"yesterday"` instead of `^\d{4}-\d{2}-\d{2}$`).
9. Negative or zero `amount` (`0` or `-500`) or invalid `type` (`"bonus"`).
10. Client-forged timestamp (`createdAt` != `request.time`).
11. Mutating immutable `ownerId` or `createdAt` during an `update` on an existing entry.
12. Creating an orphaned entry referencing a non-existent `contractorId`.
