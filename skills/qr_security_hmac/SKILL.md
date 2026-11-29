---
name: qr_security_hmac
description: Specification for generating, signing, and validating tamper-proof dynamic QR codes across the 4 phases of the EMSI Treasure Hunt.
---

# Cryptographic QR Token & Scanner Skill (`qr_security_hmac`)

Use this skill whenever working on QR code generation (Participant / Team Leader phones) or QR code scanning & validation (Staff / Game Master phones).

## 1. Never Encode Plain URLs or Raw IDs
Engineering students will inspect QR codes. Never put `/api/validate?team=1` inside a QR code.
Instead, encode a signed JSON token prefixed with `EMSI1.`:
```
EMSI1.<base64url(payload)>.<hmac_sha256_signature>
```

## 2. Four Valid QR Token Types (`t`)
1. `LOBBY`: Displayed by a verified student who has not yet been assigned to a team. Scanned by the **Game Master** during team creation.
2. `TASK`: Displayed by an active team member at a Main Task or Side Quest stand. Scanned by **Station Staff** to credit the entire team.
3. `DUEL`: Displayed by a Team Leader (or representative) when initiating or defending a Team-vs-Team challenge. Scanned by **Referee Staff**.
4. `FINAL`: Unlocked **only on the elected Team Leader's phone** once all required tasks/progression are complete. Scanned by the **Game Master** to grant Final Treasure access.

## 3. Atomic Idempotency & Anti-Replay
- Every validation endpoint must execute inside a Prisma `$transaction`.
- Check that the caller's session role is `STAFF` or `GAME_MASTER` (`FINAL` and `LOBBY` team creation require `GAME_MASTER`).
- Verify the HMAC signature using `crypto.timingSafeEqual`.
- Enforce unique constraints (`@@unique([teamId, questId])`) so scanning a team member twice at the same task stand never double-awards points.
