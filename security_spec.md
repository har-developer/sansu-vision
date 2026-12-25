# Security Specification — さんすうビジョン (Sansu Vision)

## 1. Data Invariants
1. **Owner-Only Private Isolation**: Every document lives under `/users/{userId}/...`. A user may read, create, update, or delete ONLY their own documents where `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.uid == userId`.
2. **No Cross-User Listing**: Zero `allow list` rules exist. All accesses are single-document `get`, `create`, `update`, or `delete` keyed by exact document paths (`profile/info` and `toolData/rittai`).
3. **Immutable Ownership & Timestamps**: `ownerId` must equal `request.auth.uid` on create and cannot change on update. `createdAt` must equal `request.time` on create and cannot change on update. `updatedAt` must equal `request.time` on both create and update.
4. **Strict Closed Schemas**: All documents enforce `keys().hasAll(...)` and `keys().hasOnly(...)` on create, and `diff(...).affectedKeys().hasOnly(...)` on update. Every string, number, map, and list has explicit type, size, range, enum, and regex constraints matching `firebase-blueprint.json`.
5. **PII Isolation**: `email`, `displayName`, and `photoURL` live strictly inside `/users/{userId}/profile/info` with owner-only `get`, never exposed to other signed-in or anonymous users.
6. **Color & Palette Integrity**: Every face/edge/vertex color map allows only exact part index keys (`0`–`5` faces, `0`–`11` edges, `0`–`7` vertices) with `#rrggbb` hex string values. `customPalette` must contain exactly 8 valid palette item objects.

## 2. "Dirty Dozen" Adversarial Payloads (all MUST be denied)
1. **Unauthenticated read** of `/users/alice/toolData/rittai`.
2. **Unverified email write** (`request.auth.token.email_verified == false`) to own `/users/alice/profile/info`.
3. **Cross-user read** of `/users/alice/profile/info` (PII) by `bob`.
4. **Owner spoofing create** where `ownerId: "alice"` while authenticated as `bob`.
5. **Shadow/ghost field injection** on create: adding `isAdmin: true` or `role: "teacher"` to `/users/alice/toolData/rittai`.
6. **Shadow/ghost field injection** on update: modifying `isAdmin` or `ownerId`.
7. **ID poisoning**: targeting `/users/<200-char-invalid-id>/toolData/rittai`.
8. **Fake timestamp**: setting `createdAt` or `updatedAt` to a client-supplied date instead of `request.time`.
9. **Immutable `createdAt` mutation** on update.
10. **Invalid dimension poisoning**: setting `dims.width = 999999` or `"12"` (string).
11. **Invalid color map value poisoning**: setting `allColors.box.faces['0'] = "red"` (non-hex) or adding key `'99'`.
12. **Unbounded palette array poisoning**: passing `customPalette` with 9 items or invalid hex in slot `0`–`7`.

## 3. Manual Verification Summary
- Global safety net `match /{document=**} { allow read, write: if false; }` denies all unmatched paths and all `list` operations.
- Every rule block follows: auth check -> `email_verified` -> `isValidId(userId)` -> `isOwner(userId)` -> static schema helper `isValid*()`.
- Zero `get()` / `exists()` calls needed because path wildcard `{userId}` binds ownership directly.
