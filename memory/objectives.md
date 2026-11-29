# `objectives.md` — Master Project Task & Objective Checklist

> **Rule for All Agents:** Check off (`[x]`) items immediately after verifying they work. Never mark an objective complete without testing it.

---

## Phase 0: Memory, Architecture & Multi-Agent Setup
- [x] **0.1** Define optimal tech stack for 100–120 concurrent users on home lab Docker.
- [x] **0.2** Design end-to-end participant, staff, and Game Master flows (Lobby QR -> Team Scan -> Leader Vote -> Parallel Tasks/Side Quests/PvP -> Master Treasure QR).
- [x] **0.3** Scaffold `memory/` root folder (`init.md`, `objectives.md`, `basic_info.md`, `detailed_info.md`, `progression.md`, `DECISIONS.md`, `DAILY_LOG.md`, `agent_bus.md`).
- [x] **0.4** Scaffold `skills/` folder with `SKILLS_MAP.md` and copy relevant agent skills into the repo for cross-agent portability (OpenCode CLI, Antigravity, etc.).
- [x] **0.5** Configure Antigravity <-> OpenCode CLI inter-agent communication workflow.

---

## Phase 1: Project Foundation, Database & Docker Infrastructure
- [ ] **1.1** Initialize Next.js (App Router, TypeScript, Tailwind CSS, Framer Motion) in root directory.
- [ ] **1.2** Write complete `prisma/schema.prisma` (Users, Teams, Quests, QuestCompletions, TeamDuels, ProgressionLedger, SystemConfig).
- [ ] **1.3** Create `docker-compose.yml` containing Next.js standalone app, PostgreSQL 16, and self-hosted SMTP server / relay.
- [ ] **1.4** Create database seed script (`prisma/seed.ts`) with default Game Master account, sample Staff accounts, sample Main Tasks, and sample Side Quests.

---

## Phase 2: Security, `@emsi-edu.ma` Auth, Rate Limiting & Self-Hosted Email
- [ ] **2.1** Build registration endpoint strictly validating `*@emsi-edu.ma` addresses and hashing passwords with `bcryptjs`.
- [ ] **2.2** Build Nodemailer SMTP service sending 6-digit verification code + verification link from the custom domain.
- [ ] **2.3** Implement HTTP-only signed JWT session cookies and RBAC middleware protecting `/staff/*` and `/admin/*` (Game Master PC) routes.
- [ ] **2.4** Implement sliding-window rate limiter (per-User/Team ID + campus-NAT-aware IP ceiling).
- [ ] **2.5** Implement `HMAC-SHA256` dynamic QR token generator and verifier (`lib/qr-crypto.ts`).

---

## Phase 3: Native-Feel Mobile PWA Shell (iOS & Android)
- [ ] **3.1** Configure `manifest.json` (`display: standalone`, icons, theme colors) and iOS Safari standalone meta tags.
- [ ] **3.2** Build guided "Install App to Home Screen" drawer for iOS Safari and Android Chrome.
- [ ] **3.3** Lock mobile viewport (`100dvh`, disable pinch-zoom, iOS safe-area insets) and add Haptic feedback helper (`navigator.vibrate`) + Screen Wake Lock hook (`navigator.wakeLock`) for QR screens.

---

## Phase 4: Participant Mobile Screens (State-Driven Auto-Flow)
- [ ] **4.1** **Screen A — Auth & Email Verification:** Clean login/signup + 6-digit OTP verification input.
- [ ] **4.2** **Screen B — Personal Lobby QR:** Full-screen animated QR card waiting for Game Master to scan into a team.
- [ ] **4.3** **Screen C — Team Leader Live Voting Ballot:** Real-time roster of teammates where each member taps to vote for Team Leader (self-vote enabled).
- [ ] **4.4** **Screen D — Active Hunt Dashboard:**
  - [ ] Animated Team Progression Bar & Score counter.
  - [ ] **Tab 1 (My QR):** Dynamic personal QR for station validation + **Master Team QR** (unlocked only for Team Leader when requirements are met).
  - [ ] **Tab 2 (Tasks & Side Quests):** Parallel task assignment ("I'm tackling this") so teammates can split up across stands + 1–2 member Side Quests.
  - [ ] **Tab 3 (PvP Team Challenges):** Team-vs-Team challenge status & history (awaiting final wagering rules tonight).
- [ ] **4.5** **Screen E — Final Treasure Unlocked:** Celebratory screen revealed after Game Master validates the Team Leader's Master QR code.

---

## Phase 5: Staff & Game Master Mobile Scanner Views
- [ ] **5.1** Build camera QR scanner component (`html5-qrcode`) with instant haptic/audio feedback.
- [ ] **5.2** **Game Master Team Assembly Mode:** Create Team -> Enter Team Name -> Scan multiple participants' Lobby QR codes -> Lock Team & trigger Leader Voting.
- [ ] **5.3** **Station Staff Task & Side Quest Validation Mode:** Select station -> Scan participant QR -> Confirm points awarded to their team.
- [ ] **5.4** **PvP Duel Referee Mode:** Scan Challenger Team QR + Defender Team QR -> Record winner -> Apply asymmetric wager rewards/penalties.
- [ ] **5.5** **Game Master Final Treasure Validation Mode:** Scan Team Leader's Master Team QR -> Verify 100% completion -> Grant Treasure access.

---

## Phase 6: Game Master PC Command Dashboard (Desktop Only)
- [ ] **6.1** Live overview of all teams, members, elected leaders, current points, and task completion matrix.
- [ ] **6.2** CRUD manager for Main Tasks, Side Quests, and Staff role assignments.
- [ ] **6.3** Configurable PvP Wagering Multipliers & Progression Threshold controls.
- [ ] **6.4** Manual override controls (instant email verification toggle if Outlook lags, manual team/point adjustment).
- [ ] **6.5** Big-screen Projector Leaderboard mode for the venue hall.

---

## Phase 7: Stress Testing, Docker Verification & Presentation Prep
- [ ] **7.1** Write automated load/stress test script simulating 120 concurrent users (registrations, votes, QR scans, parallel tasks, duels).
- [ ] **7.2** Verify full Docker Compose stack startup and clean DB wipe script for post-event privacy.
- [ ] **7.3** Create Staff & Participant visual guide / presentation overview for Saturday morning briefing.
