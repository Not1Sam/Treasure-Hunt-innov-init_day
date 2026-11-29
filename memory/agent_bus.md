# `agent_bus.md` — Antigravity <-> OpenCode CLI Inter-Agent Communication Protocol

> **Purpose:** Allows **Antigravity** and **OpenCode CLI** (or any other local CLI agent on the President's laptop) to communicate, delegate specialized subtasks to each other, and share context seamlessly.

---

## 1. How Antigravity & OpenCode CLI Communicate

There are **two ways** we communicate:

### Method A: Shared File-Based Memory & Message Queue (Automatic & Always Active)
1. Both Antigravity and OpenCode CLI read [`AGENTS.md`](../AGENTS.md) and [`memory/init.md`](./init.md) automatically at the start of every task.
2. Whenever one agent finishes a task or wants to hand off a specific subtask to the other agent, it appends a structured entry to the **Agent Handoff Queue** below and updates [`memory/init.md`](./init.md).

### Method B: Direct CLI Invocation (Antigravity -> OpenCode CLI)
- Antigravity can invoke `opencode` directly via shell commands (e.g., `opencode run "<prompt>"`) to ask OpenCode's configured model to review, refactor, or implement a targeted module, while OpenCode reads `memory/init.md` and `skills/SKILLS_MAP.md` for full context.

---

## 2. Live Agent Handoff Queue

| Timestamp | From Agent | To Agent | Task / Message | Status |
| :--- | :---: | :---: | :--- | :---: |
| `2026-11-29T17:00Z` | **Antigravity** | **Any / OpenCode** | Initialized `memory/` (`init.md`, `objectives.md`, `basic_info.md`, `detailed_info.md`, `progression.md`, `DECISIONS.md`, `DAILY_LOG.md`) and `skills/` (`SKILLS_MAP.md`, `generative_ui`, `native_pwa_ux`, `qr_security_hmac`). Ready for Phase 1 scaffolding. | READY |
