# DRAGONS FC — Firestore Security Specification

## 1. Data Invariants
1. **Identity & RBAC**: The owner (`dragonsfcvehari@gmail.com` with `email_verified == true`) is permanently authorized. Additional admins are stored in `/admins/{emailId}` and checked via `exists()` using `request.auth.token.email.lower()`. Non-admins cannot read the full `/admins` list or create/revoke admin grants.
2. **Public Club Portal Read vs Admin-Only Mutations**: Club profile settings, squad players, match records, tournaments, fines, news, and chat messages are publicly readable (without PII), while all club management writes require `isAdmin()`.
3. **Verified Chat Writes & Anti-Spoofing**: Posting to `/chat/{messageId}` requires a verified Firebase user (`email_verified == true`), `senderUid == request.auth.uid`, `isAdmin == isAdmin()`, and `createdAt == request.time`. No `senderEmail` PII is stored in public chat documents.
4. **Strict Keys & Size Boundaries**: Every document creation enforces both `keys().hasAll(...)` and `keys().hasOnly(...)` to block shadow fields. Every string and list enforces explicit `.size()` bounds.
5. **Relational Integrity**: `ManualFine` creation verifies `exists(/players/$(playerId))`. `MatchRecord` creation with a `tournamentId` verifies `exists(/tournaments/$(tournamentId))`.
6. **Immutable Audit Fields & Server Timestamps**: `createdAt`, `id`, and `authorUid` / `senderUid` are immutable after creation. All server timestamps are enforced with `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Player Create**: `{ id: "p_1", name: "Test", ..., isVerified: true }` -> `PERMISSION_DENIED` (`hasOnly` rejects `isVerified`).
2. **Admin Role Escalation in Chat**: Non-admin user sends `{ ..., isAdmin: true }` to `/chat/msg_1` -> `PERMISSION_DENIED` (`incoming().isAdmin == isAdmin()` fails).
3. **UID Spoofing in Chat**: User A sends `{ senderUid: "other_uid", ... }` to `/chat/msg_1` -> `PERMISSION_DENIED` (`senderUid == request.auth.uid` fails).
4. **Unverified Email Bypass**: User with `email_verified: false` and `email: "dragonsfcvehari@gmail.com"` attempts to update `/club/settings` -> `PERMISSION_DENIED` (`isVerifiedUser()` fails).
5. **PII Scraping on `/admins`**: Non-admin authenticated user attempts `list` on `/admins` or `get` on `/admins/other@example.com` -> `PERMISSION_DENIED`.
6. **Path ID Poisoning**: Admin creates `/players/..bad$id` or 200-char ID -> `PERMISSION_DENIED` (`isValidId` fails).
7. **Client Timestamp Forgery**: User sends `createdAt: Timestamp(2020-01-01)` on `/chat/msg_2` -> `PERMISSION_DENIED` (`createdAt == request.time` fails).
8. **Orphaned Manual Fine**: Admin creates `/manualFines/f_1` with non-existent `playerId: "ghost_player"` -> `PERMISSION_DENIED` (`exists()` check fails).
9. **Orphaned Tournament Match**: Admin creates `/matches/m_99` referencing non-existent `tournamentId: "t_missing"` -> `PERMISSION_DENIED`.
10. **Denial-of-Wallet String Bomb**: Verified user posts 10,000-char `text` to `/chat/msg_3` -> `PERMISSION_DENIED` (`text.size() <= 600` fails).
11. **Unbounded Array Bomb**: Admin creates `/matches/m_100` with 150 `goals` entries -> `PERMISSION_DENIED` (`goals.size() <= 100` fails).
12. **Immutable Field Tampering**: Admin attempts to mutate `authorUid` or `createdAt` on `/news/n_1` -> `PERMISSION_DENIED`.
