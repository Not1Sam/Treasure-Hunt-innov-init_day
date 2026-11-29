# `init.md` — Instant AI Bootloader & Session Handoff

> **READ THIS FIRST:** Every AI agent (Antigravity, OpenCode CLI, Claude, Cursor) starting a session MUST read this file first to get up to speed in <30 seconds, and MUST update this file at the end of its session.

---

## 1. Current Project Snapshot (Last Updated: 2026-11-29)
- **Project:** EMSI Innovation Club — Initiation Day Treasure Hunt PWA
- **Event Date:** This Saturday (Target completion: 2+ days before Saturday for stress-testing, hosting on home lab, and staff training presentation).
- **Current Phase:** Phase 0 Complete (Architecture, Memory System & Multi-Agent Skills Scaffolding). Ready to execute Phase 1 (Next.js + Prisma + Docker Scaffolding).
- **Active Blockers / Pending Inputs from President (Expected Tonight 2026-11-29):**
  1. Exact **Team-vs-Team (PvP) Challenge** wagering math/rules (how much progression is won/lost, double reward rules for defenders, referee validation flow).
  2. Specific list of **Main Tasks (Stands)** and **Side Quests** (though the app will make these 100% configurable in the Game Master PC Dashboard).

---

## 2. What Has Been Done So Far
1. **Architecture Finalized:**
   - Full-stack **Next.js (App Router, TypeScript, Tailwind CSS, Framer Motion)** + **PostgreSQL (Prisma)** + **Self-Hosted SMTP (Nodemailer)** in Docker.
   - Custom `@emsi-edu.ma` email + password registration & 6-digit/link verification via self-hosted SMTP (zero Microsoft OAuth dependency, zero paid third-party email APIs).
   - Cryptographically signed (`HMAC-SHA256`) dynamic QR codes with role-based access control (`PARTICIPANT`, `STAFF`, `GAME_MASTER`) and campus-NAT-safe rate limiting.
2. **Core Gameplay Loop Defined:**
   - **Sign Up & Verify** -> **Personal Lobby QR** -> **Game Master scans group into a Team & sets Team Name** -> **In-App Team Leader Election Vote (self-vote allowed)** -> **Parallel Main Tasks + 1–2 Member Side Quests + Team-vs-Team Wagering Duels** -> **Team Leader Master QR validated by Game Master for Final Treasure**.
3. **Persistent Memory & Multi-Agent Skills System Scaffolded:**
   - Full `memory/` tree (`init.md`, `objectives.md`, `basic_info.md`, `detailed_info.md`, `progression.md`, `DECISIONS.md`, `DAILY_LOG.md`, `agent_bus.md`) and `skills/` registry (`skills/SKILLS_MAP.md`).

---

## 3. Immediate Next Actions (For Next Agent Turn)
1. **Task 1.1:** Initialize Next.js TypeScript project with Tailwind CSS, Framer Motion, Lucide Icons, Prisma, and QR packages in the root workspace.
2. **Task 1.2:** Create `docker-compose.yml` (App + PostgreSQL + Self-Hosted SMTP / Mailpit) and `prisma/schema.prisma`.
3. **Task 2.1:** Build the `@emsi-edu.ma` Auth & Verification flow + Native Standalone PWA shell (`manifest.json`, Wake Lock, Haptics, 60fps transitions).

---

## 4. Quick Directory Map of `memory/` & `skills/`
| File Path | Purpose |
| :--- | :--- |
| [`memory/init.md`](./init.md) | **Start Here:** Session handoff summary, current state, and immediate next steps. |
| [`memory/objectives.md`](./objectives.md) | Master checklist of every objective/task (`[x]` done vs `[ ]` pending). |
| [`memory/basic_info.md`](./basic_info.md) | High-level facts: club, scale, roles, hosting philosophy, golden rules. |
| [`memory/detailed_info.md`](./detailed_info.md) | Deep technical blueprint: DB schema, state machine, QR cryptography, API routes, UX rules. |
| [`memory/progression.md`](./progression.md) | Module-by-module completion percentages and milestone health tracker. |
| [`memory/DECISIONS.md`](./DECISIONS.md) | Architecture Decision Records (ADR-001 to ADR-007) with rationale. |
| [`memory/DAILY_LOG.md`](./DAILY_LOG.md) | Chronological session-by-session engineering journal. |
| [`memory/agent_bus.md`](./agent_bus.md) | Inter-agent communication protocol & message queue between Antigravity and OpenCode CLI. |
| [`../skills/SKILLS_MAP.md`](../skills/SKILLS_MAP.md) | Track map and portable copies of all agent skills used in this project. |
