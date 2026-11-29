# `detailed_info.md` — Deep Technical Architecture & State Machine Blueprint

## 1. Tech Stack Specification
- **Frontend & Backend Framework:** Next.js 15 (App Router, TypeScript, `output: 'standalone'` for Docker).
- **Styling & Native Motion:** Tailwind CSS + Framer Motion (60fps spring transitions, bottom sheets, celebratory overlays) + Lucide React icons.
- **Database & ORM:** PostgreSQL 16 + Prisma ORM.
- **Authentication:** Custom JWT sessions (`jose`, HTTP-only cookies) + `bcryptjs` password hashing + email domain restriction (`*@emsi-edu.ma`).
- **Email Delivery:** `nodemailer` connected to self-hosted SMTP container (Postfix / Mailpit for dev).
- **QR Engine:**
  - Generation: `qrcode.react` rendering `HMAC-SHA256` signed payloads.
  - Scanning: `html5-qrcode` wrapped in a custom mobile viewfinder with torch/camera-flip support.

---

## 2. Participant State Machine (Auto-Transitioning Mobile Views)

Every `PARTICIPANT` user's screen is deterministically driven by their database state (`User` + `Team`):

```
[1. UNVERIFIED]
   User registers with @emsi-edu.ma -> Enters 6-digit email code (or Game Master instant-verifies)
       │
       ▼
[2. VERIFIED_NO_TEAM (Lobby QR Screen)]
   Displays high-contrast Personal Lobby QR (`type: "JOIN_TEAM"`).
   Students physically group up -> Game Master creates team, enters Team Name, scans each student's QR.
       │
       ▼
[3. TEAM_VOTING (In-App Leader Election)]
   Game Master locks team roster (`Team.status = VOTING`).
   Every teammate's phone switches to the Voting Ballot listing all members of their team.
   Each member taps one teammate (can vote for self).
   When all members have voted (or majority/tie-breaker resolves), `Team.leaderId` is set and `Team.status = ACTIVE`.
       │
       ▼
[4. TEAM_ACTIVE (Parallel Hunt Dashboard)]
   - Live Progression Bar (Points & Tasks Completed).
   - Main Tasks: Teammates split up across stands. Station Staff scans member's QR (`type: "TASK_VALIDATE"`) -> credits entire team.
   - Side Quests: 1–2 members take on optional side quests -> Station Staff scans QR -> awards bonus progression to team.
   - Team-vs-Team Challenges (PvP): Challenger team stakes progression against Defender team.
       │
       ▼
[5. TEAM_READY_FINAL (Master Team QR Unlocked)]
   When all required tasks/progression are reached, `Team.status = READY_FINAL`.
   The elected Team Leader's phone unlocks the golden Master Team QR (`type: "FINAL_TREASURE"`).
   Team Leader presents Master QR to Game Master -> Game Master scans & validates.
       │
       ▼
[6. TEAM_COMPLETED (Treasure Access Granted)]
   All teammates' phones unlock the Final Treasure access screen / final riddle!
```

---

## 3. Cryptographic QR Payload Format (`lib/qr-crypto.ts`)
To prevent engineering students from forging QR codes or replaying screenshots:
- Every QR code encodes a compact base64url JSON string + `HMAC-SHA256` signature using the server's `QR_HMAC_SECRET` and the user/team's `qrSecret`:
  ```json
  {
    "v": 1,
    "t": "LOBBY" | "ACT" | "FINAL",
    "id": "<userId_or_teamId>",
    "ts": 1764435000,
    "sig": "<hmac_sha256_hex>"
  }
  ```
- **Anti-Replay:**
  - `QuestCompletion` enforces `@@unique([teamId, questId])` in PostgreSQL so scanning the same student twice at the same stand is rejected atomically.
  - Rotating timestamp (`ts`) ensures old screenshots expire automatically.

---

## 4. Rate Limiting & Campus Wi-Fi NAT Strategy
Because 100+ students at EMSI may be connected to the same campus Wi-Fi or 4G tower (sharing 1–3 public IP addresses):
- **Do NOT block low thresholds by IP alone.** IP rate limit is set high (e.g., 500 req/min per IP) to stop DDoS while never blocking the room.
- **Strict Per-User / Per-Account Rate Limits:**
  - `POST /api/auth/register`: 5 attempts / 10 min per email.
  - `POST /api/auth/verify`: 6 attempts / 5 min per userId (prevents brute-forcing 6-digit OTP).
  - `POST /api/team/vote`: 3 requests / min per userId.
  - `POST /api/staff/scan`: Restricted strictly to `STAFF` and `GAME_MASTER` roles.

---

## 5. Native iOS & Android UX Specification
1. **Viewport Lock:** `height: 100dvh; overflow: hidden;` on app shell with internal momentum scrolling (`overflow-y: auto`) on content panes.
2. **No Web Artifacts:** `user-select: none; -webkit-tap-highlight-color: transparent;` on interactive buttons/cards.
3. **Screen Wake Lock:** Automatic `navigator.wakeLock.request('screen')` whenever a QR code component mounts so phone screens never dim while waiting in line for the Game Master or Station Staff.
4. **Real-Time Sync:** Client polls `/api/me/state` every 2.5 seconds (lightweight indexed query returning `< 1 KB` JSON) + optimistic UI updates so transitions feel instantaneous on scan.
