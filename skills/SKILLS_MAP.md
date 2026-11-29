# `SKILLS_MAP.md` — Portable Multi-Agent Skills Registry & Track Map

> **PROTOCOL FOR ALL AI AGENTS (Antigravity, OpenCode CLI, Claude, Cursor):**
> 1. Whenever you use an external or built-in skill during this project, you **MUST** copy its `SKILL.md` (and any helper templates/scripts) into a subfolder inside [`skills/`](./) and register it in the Track Map table below.
> 2. Any agent (such as OpenCode CLI) that does not natively have a skill installed can read the portable copy directly from [`skills/<skill-name>/SKILL.md`](./) and follow its instructions.

---

## Active & Portable Skills Track Map

| Skill ID / Folder | Origin Agent | Status | When to Use It | Local Portable Path |
| :--- | :---: | :---: | :--- | :--- |
| **`generative_ui`** | Antigravity Built-in | Copied & Active | Rendering rich interactive HTML widgets, live diagrams, interactive state-machine previews, and visual walkthroughs. | [`skills/generative_ui/SKILL.md`](./generative_ui/SKILL.md) |
| **`native_pwa_ux`** | Project Custom Skill | Active | Ensuring 60fps native iOS/Android standalone PWA behavior (viewport lock, safe-area insets, Screen Wake Lock, haptics, QR scanner optimization). | [`skills/native_pwa_ux/SKILL.md`](./native_pwa_ux/SKILL.md) |
| **`qr_security_hmac`** | Project Custom Skill | Active | Generating, signing, rotating, and validating tamper-proof `HMAC-SHA256` QR codes for Lobby check-in, Station Tasks, Side Quests, PvP Duels, and Final Treasure. | [`skills/qr_security_hmac/SKILL.md`](./qr_security_hmac/SKILL.md) |

---

## How to Add a New Skill to This Folder
1. Create directory `skills/<skill_name>/`.
2. Copy or write `skills/<skill_name>/SKILL.md` with YAML frontmatter (`name`, `description`) and full step-by-step instructions.
3. Add a row to the **Active & Portable Skills Track Map** table above.
4. Log the skill addition in [`memory/DAILY_LOG.md`](../memory/DAILY_LOG.md).
