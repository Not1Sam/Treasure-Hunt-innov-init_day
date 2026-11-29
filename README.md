# EMSI Innovation Club — Initiation Day Treasure Hunt PWA

> **Status:** Active Development (Pre-Release / Proprietary until Event Completion)  
> **Organization:** Innovation Club — *École Marocaine des Sciences de l'Ingénieur (EMSI)*  
> **Target Environment:** Self-Hosted Docker Infrastructure (Home Lab) | iOS & Android Standalone Mobile PWA + Desktop Game Master Command Center

---

## 1. Overview

This repository houses the full-stack, mobile-first **Treasure Hunt Progressive Web App (PWA)** engineered for the **EMSI Innovation Club Initiation Day**. Designed to handle **100–120 concurrent participants and club staff**, the platform coordinates live team formation, in-app democratic team leader elections, parallel station challenges, bonus side quests, high-stakes Team-vs-Team (PvP) wagering duels, and cryptographic QR code validation.

### Core Philosophy
- **True Native Mobile App Feel (iOS & Android):** Built as an installable Standalone PWA with a locked `100dvh` viewport, 60fps Framer Motion transitions, haptic feedback, iOS safe-area insets, and Screen Wake Lock on all QR views—ensuring a seamless, intuitive experience for students from all engineering backgrounds (Civil, Industrial, IT, etc.).
- **100% Self-Hosted & Zero Paid SaaS Dependencies:** Runs entirely on a home-lab Docker stack (Next.js App + PostgreSQL + Self-Hosted SMTP Email Server using a custom domain).
- **Tamper-Proof Security:** Dynamic `HMAC-SHA256` signed QR payloads (`EMSI1.<payload>.<signature>`), strict Role-Based Access Control (`PARTICIPANT`, `STAFF`, `GAME_MASTER`), atomic Prisma transactions, and campus-NAT-aware rate limiting.
- **Privacy-First Ephemeral Data:** All student accounts (`@emsi-edu.ma`) and event data exist strictly for the duration of the Initiation Day event and are permanently wiped afterward.

---

## 2. End-to-End Gameplay & User Flow

```mermaid
flowchart TD
    A["1. Student Sign-Up (@emsi-edu.ma)"] --> B["2. Self-Hosted SMTP Email Verification"]
    B --> C["3. Personal Lobby QR Screen"]
    C --> D["4. Game Master Scans Group & Sets Team Name"]
    D --> E["5. In-App Team Leader Election (Live Vote)"]
    E --> F["6. Active Hunt Phase (Parallel Execution)"]
    F --> G["Main Task Stands (Staff QR Scan)"]
    F --> H["1-2 Member Side Quests (Bonus Progression)"]
    F --> I["Team-vs-Team Challenges (Asymmetric Wager Duels)"]
    G & H & I --> J["7. 100% Progression -> Team Leader Unlocks Master Team QR"]
    J --> K["8. Game Master Validates Master QR -> Final Treasure Access!"]
```

### Role Breakdown
1. **Participant (Mobile PWA Only):**
   - Registers with their `@emsi-edu.ma` email address and verifies via the self-hosted email link/code.
   - Displays their **Personal Lobby QR** while grouping up with peers.
   - Votes in-app for their **Team Leader** once scanned into a team by the Game Master.
   - Divides tasks with teammates across parallel activity stands, embarks on 1–2 member Side Quests, and tracks real-time team progression.
2. **Team Leader (Elected Participant):**
   - Initiates or defends **Team-vs-Team (PvP) Challenges** where teams wager progression points.
   - Unlocks the golden **Master Team QR Code** once all required activities are completed to present to the Game Master for Final Treasure access.
3. **Club Staff (~15 Members — Mobile Scanner View):**
   - Stationed at activity stands and duel arenas.
   - Uses the built-in mobile camera QR scanner to validate Main Tasks, Side Quests, and PvP Duel outcomes.
4. **Game Master / Admin (Mobile Scanner + Desktop PC Command Center):**
   - **Mobile:** Creates teams on the spot by scanning grouped students' Lobby QR codes and entering their chosen Team Name; validates the final Master Team QR code.
   - **Desktop PC Only:** Live team matrix, quest & side-quest configurator, PvP wagering multiplier controls, manual verification overrides, and venue projector leaderboard.

---

## 3. Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js 15 (App Router, TypeScript) | Unified full-stack mobile PWA, staff scanner, and PC dashboard (`output: 'standalone'`) |
| **UI & Motion** | Tailwind CSS + Framer Motion + Lucide | Native mobile app shell, spring transitions, bottom sheets, celebratory point animations |
| **Database** | PostgreSQL 16 + Prisma ORM | Atomic transactions for leader voting, quest completions, and PvP point ledgers |
| **Authentication** | Custom JWT (`jose`) + `bcryptjs` | `@emsi-edu.ma` domain-restricted accounts, HTTP-only cookies, RBAC middleware |
| **Email Service** | Nodemailer + Self-Hosted SMTP | Zero-cost custom-domain verification emails without third-party SaaS |
| **QR Cryptography** | `qrcode.react` + `html5-qrcode` + Node `crypto` | `HMAC-SHA256` signed dynamic tokens (`LOBBY`, `TASK`, `DUEL`, `FINAL`) |

---

## 4. Persistent AI Memory & Multi-Agent Architecture (`memory/` & `skills/`)

This repository is equipped with a structured **Infinite AI Memory System** so any coding agent (**Antigravity**, **OpenCode CLI**, **Claude**, **Cursor**) can immediately understand the project history, architectural decisions, and active tasks before writing a single line of code.

> **For AI Agents:** Always start by reading **[`AGENTS.md`](./AGENTS.md)** and **[`memory/init.md`](./memory/init.md)**.

### Repository Structure
```text
├── AGENTS.md                  # Mandatory entry-point rules for all AI coding agents
├── LICENSE                    # Restrictive All-Rights-Reserved license (pre-event protection)
├── README.md                  # Project documentation & architecture overview
├── memory/                    # Root AI Memory & Project Tracking System
│   ├── init.md                # Instant 30-second session handoff & current status bootloader
│   ├── objectives.md          # Master hierarchical checklist of all project milestones ([x] / [ ])
│   ├── basic_info.md          # High-level facts, user roles, scale (100-120 users), and hosting
│   ├── detailed_info.md       # Deep technical blueprint: DB schema, state machine, QR HMAC, NAT rate limits
│   ├── progression.md         # Live module-by-module completion percentages
│   ├── DECISIONS.md           # Chronological Architecture Decision Records (ADR-001 through ADR-006)
│   ├── DAILY_LOG.md           # Day-by-day engineering & session journal
│   ├── PROJECT_SPEC.md        # Consolidated functional specification
│   ├── NEXT_STEPS.md          # Immediate upcoming development milestones
│   └── agent_bus.md           # Inter-agent communication queue (Antigravity <-> OpenCode CLI)
└── skills/                    # Portable Agent Skills Registry
    ├── SKILLS_MAP.md          # Track map of all specialized agent skills used in this repo
    ├── native_pwa_ux/         # Skill: 60fps iOS/Android standalone PWA shell, Wake Lock & haptics
    ├── qr_security_hmac/      # Skill: Tamper-proof HMAC-SHA256 QR token generation & validation
    └── generative_ui/         # Skill: Interactive widgets & visual state-machine previews
```

---

## 5. License & Usage Notice

**PROPRIETARY & CONFIDENTIAL UNTIL POST-EVENT RELEASE.**  
All rights are strictly reserved by the author (President of the EMSI Innovation Club). Unauthorized copying, modification, distribution, deployment, or use of this software or any of its documentation is strictly prohibited prior to the official post-event open-source release. See **[`LICENSE`](./LICENSE)** for full legal terms.
