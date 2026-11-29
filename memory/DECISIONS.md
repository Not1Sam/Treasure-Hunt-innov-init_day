# Architecture Decision Records (ADR)

All major architectural and product decisions are logged here chronologically so any developer or AI model understands *why* the system is built this way.

---

## ADR-001: Next.js (App Router + TypeScript) + PostgreSQL (Prisma) Monolith
- **Date:** 2026-11-29
- **Context:** The event is this Saturday. The Club President needs a rock-solid system built within 2–3 days so there are at least 2 full days before Saturday for stress-testing, home-lab deployment, staff training, and building a presentation.
- **Decision:** Use a single full-stack **Next.js (TypeScript) + Tailwind CSS + Framer Motion + Prisma + PostgreSQL** repository deployed via Docker (`output: 'standalone'`).
- **Consequences:** Shared TypeScript types between backend API routes, mobile participant PWA, mobile staff scanner, and desktop Game Master dashboard. Single container build + Postgres container + SMTP container.

---

## ADR-002: Custom `@emsi-edu.ma` Email/Password Auth + Self-Hosted SMTP (No Microsoft OAuth, No Paid SaaS)
- **Date:** 2026-11-29
- **Context:** Students all have `@emsi-edu.ma` Outlook emails, but using Microsoft Entra OAuth risks school tenant admin-consent blocks, and paid third-party email APIs are unwanted. Furthermore, the database will be wiped after Saturday for privacy.
- **Decision:**
  1. Implement local account registration restricted strictly to `*@emsi-edu.ma` emails with `bcryptjs` password hashing.
  2. Send verification emails (6-digit OTP code + clickable verification link) directly from a self-hosted SMTP service on the home lab using the President's custom domain.
  3. Include a Game Master "Instant Verify" fallback button on the staff interface in case campus Outlook delays an incoming email.

---

## ADR-003: Cryptographically Signed Dynamic QR Codes & RBAC Rate Limiting
- **Date:** 2026-11-29
- **Context:** Engineering students may attempt to screenshot QR codes, guess URLs, or spam endpoints.
- **Decision:**
  1. QR codes encode signed tokens (`HMAC-SHA256` over `{ type, userId/teamId, nonce, timestamp }`), never plain URLs.
  2. Three strict RBAC roles (`PARTICIPANT`, `STAFF`, `GAME_MASTER`) enforced in middleware and API handlers.
  3. Rate limiting applied per User ID / Team ID (and high-ceiling IP rate limiting to accommodate campus NAT where dozens of students share one public IP).

---

## ADR-004: On-the-Spot Team Creation via Game Master QR Scanning & In-App Leader Vote
- **Date:** 2026-11-29
- **Context:** Rather than pre-assigning teams in a spreadsheet, students should form natural groups at the venue, get scanned together by the Game Master, pick a team name, and democratically elect their Team Leader in the app.
- **Decision:**
  1. Newly verified users enter a `LOBBY` state displaying a personal check-in QR code.
  2. Game Master opens a "Create Team" session, scans each group member's QR code, inputs their chosen team name, and locks the team (`TeamStatus.VOTING`).
  3. Member screens automatically transition to an in-app ballot where every member votes for a teammate (self-votes allowed). Once all votes are cast, `leaderId` is assigned and the team transitions to `TeamStatus.ACTIVE`.

---

## ADR-005: Parallel Tasks, Side Quests, and Asymmetric Team-vs-Team Wagering Engine
- **Date:** 2026-11-29
- **Context:** Teams divide members across parallel activities, send 1–2 members on Side Quests for bonus progression, and can challenge rival teams to high-stakes PvP duels where the challenger risks losing progression while the defender can win boosted (e.g., 2x) progression. Exact challenge rules will be provided tonight.
- **Decision:**
  1. Track progression via an auditable points & task-completion ledger (`QuestCompletion` + `TeamDuel` + `Team.points`).
  2. Keep PvP wager multipliers (`challengerWinReward`, `challengerLossPenalty`, `defenderWinReward`) parameterized in database/config so tonight's exact rules plug right in without schema rewrites.
  3. Only the elected **Team Leader** unlocks the final **Master Team QR Code** once requirements are met, which the Game Master scans to grant final treasure access.

---

## ADR-006: Native App Look & Feel (Standalone PWA) for Non-Technical & Technical Students Alike
- **Date:** 2026-11-29
- **Context:** Participants include Civil, Industrial, and IT engineering students on both iOS and Android. It must not feel like a clunky website.
- **Decision:**
  - Full PWA standalone manifest + iOS standalone meta tags + guided "Install App" prompt.
  - Locked `100dvh` app shell with bottom navigation bar, safe-area padding, Framer Motion spring transitions, haptic feedback, and Screen Wake Lock on all QR views.
  - "One screen, one clear action" UX design during onboarding and gameplay.
