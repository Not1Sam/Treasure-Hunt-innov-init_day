# Daily Engineering & Decision Log

> **Instruction for all AI agents:** Append a dated entry below after every work session detailing what was discussed with the user, what decisions were made, and which files were created or modified.

---

## 2026-11-29 — Session 1: Architecture Brainstorming, Gameplay Design & Memory Scaffolding

### Summary of User Requirements & Decisions Captured
1. **Event Context:** Initiation Day for the EMSI Innovation Club taking place this Saturday. Maximum 100–120 users (~15 club staff + participants).
2. **Infrastructure:** Self-hosted on the President's home lab via Docker with a separate PostgreSQL database and custom domain. The database will be wiped after Saturday (privacy-first), and the code will be published on GitHub.
3. **Authentication & Email:**
   - Students register with their `@emsi-edu.ma` email address and password.
   - No Microsoft OAuth and no paid third-party email providers; verification emails are sent via a self-hosted SMTP server using the custom domain.
   - Added RBAC (`PARTICIPANT`, `STAFF`, `GAME_MASTER`) and rate limiting.
4. **Onboarding, Team Formation & Voting Flow:**
   - Participant signs up -> verifies via Outlook email -> sees a full-screen Personal Lobby QR code.
   - Participants form physical groups; Game Master creates a team, asks for their chosen Team Name, and scans each member's QR code into that team.
   - Phones automatically transition to an **In-App Team Leader Vote** screen (self-voting allowed).
5. **Active Gameplay Mechanics:**
   - **Parallel Main Tasks:** Teammates split up across different task stands. Station staff scan the individual member's QR code upon task completion to credit the whole team.
   - **Side Quests:** Teams can send 1–2 members to complete side quests to win bonus progression.
   - **Team-vs-Team Challenges (PvP Wagering):** A team can challenge another team to wager points/progression. The initiating team *must* win to get the reward; if they lose, they lose progression and the challenged team wins boosted (e.g., double) progression. *(Note: User will provide the exact detailed rules for challenges tonight).*
   - **Final Treasure Validation:** Once all tasks/progression requirements are finished, the **Team Leader** presents the **Master Team QR Code** to the Game Master to validate and unlock access to find the final treasure.
6. **UI/UX Requirements:**
   - Must work on both iOS and Android and feel like a **real native mobile app** (standalone PWA, smooth animations, no browser chrome feel).
   - Must be super intuitive and straightforward for students from all engineering backgrounds (Civil, Industrial, IT, etc.).
   - PC pages are strictly restricted to Staff / Game Master.
7. **Persistent AI Memory System:**
   - Created `AGENTS.md` and the `memory/` directory (`PROJECT_SPEC.md`, `DECISIONS.md`, `DAILY_LOG.md`, `NEXT_STEPS.md`) so any AI agent (Antigravity, OpenCode, etc.) has persistent context across sessions.

### Artifacts Created
- `AGENTS.md`
- `memory/PROJECT_SPEC.md`
- `memory/DECISIONS.md`
- `memory/DAILY_LOG.md`
- `memory/NEXT_STEPS.md`
