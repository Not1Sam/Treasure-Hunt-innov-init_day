# Next Steps & Active Roadmap

## Pending User Input (Expected Tonight — 2026-11-29)
- [ ] **Exact Team-vs-Team Challenge Rules:** Specific point/progression formulas, wager limits, cooldowns, and how winners are decided/validated at a stand or by a referee.
- [ ] **Initial List of Stands / Main Tasks & Side Quests:** Names and descriptions (we will also make these editable via the Game Master PC Dashboard).

## Implementation Milestones (Target: Complete 2+ Days Before Saturday)
- [x] **Milestone 0: Persistent Memory System (`AGENTS.md` + `memory/`)** — Completed 2026-11-29.
- [ ] **Milestone 1: Project Scaffolding & Database Schema**
  - Initialize Next.js (TypeScript + Tailwind CSS + Framer Motion) + Prisma + PostgreSQL.
  - Create `docker-compose.yml` (Next.js App + Postgres + self-hosted SMTP relay / Mailpit for local testing).
- [ ] **Milestone 2: Auth, Rate Limiting & Self-Hosted Email Verification**
  - `@emsi-edu.ma` registration, bcrypt hashing, JWT session cookies, RBAC middleware, and Nodemailer SMTP verification flow.
- [ ] **Milestone 3: Mobile Participant Native-Feel PWA**
  - Standalone `manifest.json`, iOS meta tags, Screen Wake Lock, Haptics, and Framer Motion transitions.
  - Auto-transitioning State Machine UI:
    1. Auth & 6-digit Email Verification
    2. Personal Lobby QR Code (waiting for Game Master scan)
    3. Team Leader Live Voting Ballot
    4. Active Hunt Dashboard (Animated Progression Bar, Parallel Main Tasks, Side Quests, Team Leader PvP Challenge & Master Final QR)
- [ ] **Milestone 4: Staff & Game Master Mobile Scanner**
  - Camera QR scanner (`html5-qrcode`) with modes for:
    - Game Master: Create Team & Scan Members + Final Treasure Master QR Validation
    - Station Staff: Validate Main Task / Side Quest / Referee PvP Duel
- [ ] **Milestone 5: Game Master PC Command Center**
  - Desktop-only dashboard for live team monitoring, managing quests/side-quests, configuring PvP multipliers, and projector leaderboard view.
