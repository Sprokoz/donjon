# Security Specification — Dungeon Bouncer In-Game Accounts (`users/{userId}`)

## 1. Data Invariants
1. A `UserAccountProfile` document at `/users/{userId}` may only be read (`get`), created, or updated by the authenticated non-anonymous user whose `request.auth.uid == userId` (`request.auth.token.firebase.sign_in_provider != 'anonymous'`).
2. `list` and `delete` operations on `/users/{userId}` are strictly denied (`false`) to prevent account enumeration or accidental profile wipe.
3. No PII fields (`email`, `phone`, `address`) are stored inside `/users/{userId}`; auth identity comes strictly from `request.auth.uid`.
4. `uid` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.
5. No ghost or extra fields outside the exact 15 blueprint properties are allowed (`keys().hasAll(...)` + `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update).

## 2. Dirty Dozen Adversarial Payloads (All Expected: `PERMISSION_DENIED`)
1. Unauthenticated read (`request.auth == null`) on `/users/uidA`.
2. Anonymous auth user (`sign_in_provider == 'anonymous'`) attempting create/update/read on `/users/uidA`.
3. Cross-user read (`auth.uid = 'uidB'`) attempting `get` on `/users/uidA`.
4. Collection `list` query on `/users` by any signed-in user.
5. Identity spoofing (`auth.uid = 'uidB'`, payload `uid: 'uidA'`) creating `/users/uidB`.
6. Ghost/shadow field injection on create (`{ ..., isAdmin: true }`).
7. Ghost/shadow field injection on update (`{ ..., extraRole: 'owner' }`).
8. Negative Souls injection (`souls: -500`) or non-integer type (`souls: "9999"`).
9. Oversized string DoS (`displayName` length 200 chars, or `equippedCosmetic` length 500 chars).
10. Unbounded array poisoning (`unlockedCosmetics` with > 32 entries or numeric element).
11. Timestamp tampering (`createdAt` or `updatedAt` set to client date instead of `request.time`, or mutating `createdAt` during update).
12. Path ID poisoning (`/users/uid..invalid!#` failing `isValidId`).
