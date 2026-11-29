# AGENTS.md — Universal AI Agent & Multi-Model Memory Protocol

> **CRITICAL INSTRUCTION FOR ALL AI AGENTS (Antigravity, OpenCode CLI, Claude, Cursor, etc.):**
> 1. **On Startup:** Read [`memory/init.md`](./memory/init.md) FIRST to get up to speed in 30 seconds, then check [`memory/objectives.md`](./memory/objectives.md) and [`skills/SKILLS_MAP.md`](./skills/SKILLS_MAP.md).
> 2. **During Work:** Follow the architectural rules in [`memory/detailed_info.md`](./memory/detailed_info.md) and [`memory/DECISIONS.md`](./memory/DECISIONS.md). If you use any skill, copy it into [`skills/`](./skills/) and register it in [`skills/SKILLS_MAP.md`](./skills/SKILLS_MAP.md).
> 3. **Before Ending a Session:** You **MUST** update [`memory/init.md`](./memory/init.md), check off finished items in [`memory/objectives.md`](./memory/objectives.md), update [`memory/progression.md`](./memory/progression.md), and append a dated log to [`memory/DAILY_LOG.md`](./memory/DAILY_LOG.md).

---

## Memory Root Directory Structure (`memory/`)

- **[`memory/init.md`](./memory/init.md)** — **START HERE:** Updated at the end of every session. Gives any AI instant context on what was done, current state, and exact next tasks.
- **[`memory/objectives.md`](./memory/objectives.md)** — Master hierarchical checklist of all project objectives (`[x]` done vs `[ ]` pending).
- **[`memory/basic_info.md`](./memory/basic_info.md)** — High-level facts (EMSI Innovation Club Initiation Day, 100–120 users, roles, home-lab Docker hosting, privacy wipe).
- **[`memory/detailed_info.md`](./memory/detailed_info.md)** — Deep technical blueprint (Prisma DB schema, state machine, HMAC QR tokens, rate limits, native iOS/Android PWA rules).
- **[`memory/progression.md`](./memory/progression.md)** — Module-by-module completion tracker and milestone status.
- **[`memory/DECISIONS.md`](./memory/DECISIONS.md)** — Architecture Decision Records (ADRs) explaining *why* each technical choice was made.
- **[`memory/DAILY_LOG.md`](./memory/DAILY_LOG.md)** — Chronological day-by-day session log.
- **[`memory/agent_bus.md`](./memory/agent_bus.md)** — Inter-agent message bus for Antigravity <-> OpenCode CLI task delegation.

## Portable Skills Directory (`skills/`)

- **[`skills/SKILLS_MAP.md`](./skills/SKILLS_MAP.md)** — Track map of all skills used in this repository so any agent (even if it lacks built-in skills) can read and apply them.
  - [`skills/native_pwa_ux/SKILL.md`](./skills/native_pwa_ux/SKILL.md)
  - [`skills/qr_security_hmac/SKILL.md`](./skills/qr_security_hmac/SKILL.md)
  - [`skills/generative_ui/SKILL.md`](./skills/generative_ui/SKILL.md)
