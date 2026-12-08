# SuaSpeak Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}/...` belongs solely to `request.auth.uid == userId`, with `uid` field in payload matching `request.auth.uid` and `email_verified == true`.
2. **PII Isolation**: Private learner data (daily goals, reminder schedule, conversation transcripts, vocabulary) resides strictly under `/users/{userId}`. Public `/leaderboard/{userId}` contains zero email/phone/PII fields and requires `isPublic == true`.
3. **Immutable Ownership & Timestamps**: `uid` and `createdAt` cannot be modified after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **Bounded Volumetric Limits**: All strings, IDs (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and arrays (`size() <= 40`) have strict upper limits to prevent storage exhaustion.
5. **Reflex 3-Session Bounds**: `sessionsCompleted` is strictly an integer between `0` and `3`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/userA`.
2. Unverified email (`email_verified: false`) attempting write to `/users/userA`.
3. Cross-user read of `/users/userA/sessions/s1` by `userB`.
4. Identity spoofing: `userB` creating `/users/userB/sessions/s1` with `uid: "userA"`.
5. Shadow field injection: creating `/users/userA` with extra ghost field `isAdmin: true`.
6. Leaderboard spoofing: `userB` updating `/leaderboard/userA` with `xp: 999999`.
7. Timestamp spoofing: creating `/users/userA/sessions/s1` with client-supplied past `createdAt`.
8. Immutable field tampering: updating `uid` or `createdAt` on `/users/userA`.
9. Oversized ID injection: creating `/users/userA/savedWords/${'x'.repeat(200)}`.
10. Type poisoning: updating `xp: "9000"` (string instead of int) on `/leaderboard/userA`.
11. Out-of-bounds reflex session: updating `sessionsCompleted: 99` on `/users/userA/reflexTopics/t1`.
12. Unbounded array attack: creating `shadowingLines` with 100+ items on `/users/userA/customScenarios/c1`.
