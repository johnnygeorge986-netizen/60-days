# Security Specification — 60 DAYS Multi-User Isolation

## 1. Data Invariants
1. Every document under `/users/{userId}` belongs strictly to `userId` and is readable/writable only when `request.auth != null && request.auth.uid == userId`.
2. Every subcollection document (`goals`, `logs`, `journal`, `exceptions`, `notifications`, `meta`) MUST include `ownerId == request.auth.uid` on create and keep `ownerId` immutable on update.
3. No user may read, list, create, update, or delete another user's profile, email, goals, logs, journal entries, exceptions, notification history, or migration checkpoints.
4. No email-string matching is used in Firestore rules; authorization depends exclusively on the verified Firebase Auth UID (`request.auth.uid`).
5. All IDs match `^[a-zA-Z0-9_-]+$` (max 128 chars), dates match `^\d{4}-\d{2}-\d{2}$`, strings have explicit `.size()` limits, and bounded lists enforce `.size() <= MAX`.
6. Timestamps (`createdAt`, `updatedAt`) MUST equal `request.time` on creation/update; `createdAt` and `ownerId`/`uid` are immutable.
7. Shadow/unknown fields are rejected via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update.

## 2. "Dirty Dozen" Attack Payloads (Must All Return PERMISSION_DENIED)
1. Cross-user profile read: User B requests `get /users/userA`.
2. Cross-user email/PII leak via list: User B runs `list /users`.
3. Cross-user goal create: User B writes `/users/userA/goals/g1` with `ownerId: "userB"`.
4. Owner spoofing: User B writes `/users/userB/goals/g1` with `ownerId: "userA"`.
5. Shadow field injection on profile create: User A creates `/users/userA` with extra field `isAdmin: true`.
6. Shadow field injection on goal update: User A updates `/users/userA/goals/g1` with `ownerId` changed or extra `verified: true`.
7. Oversized ID poisoning: User A writes `/users/userA/goals/<1500 chars>`.
8. Oversized string resource exhaustion: User A creates journal entry with `content` of 10,000 characters.
9. Invalid date format: User A writes `/users/userA/logs/not-a-date`.
10. Unbounded array injection: User A writes `completedSlotIds` with 200 items.
11. Client timestamp forgery: User A writes `createdAt` set to year 2099 instead of server timestamp.
12. Cross-user journal delete: User B deletes `/users/userA/journal/j1`.
