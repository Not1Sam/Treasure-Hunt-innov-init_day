# EMSI Innovation Club — Initiation Day Treasure Hunt PWA Specification

## 1. Event Overview & Scale
- **Organization:** Innovation Club at EMSI (*École Marocaine des Sciences de l'Ingénieur*).
- **Event:** Initiation / Integration Day (this Saturday).
- **Scale:** ~100–120 concurrent users total (~85–105 student participants divided into teams + ~15 Club Staff + Game Master / Admin).
- **Hosting:** Self-hosted on the Club President's home lab via Docker containers with a custom domain and separate PostgreSQL database container.
- **Post-Event Lifecycle:** Database wiped immediately after the event for student privacy; repository open-sourced on GitHub for future events.

---

## 2. Roles & Access Control (RBAC)
1. **`PARTICIPANT` (Mobile-Only Native-Feel PWA):**
   - Registers with school email (`@emsi-edu.ma`) + password.
   - Verifies account via email sent from self-hosted SMTP server.
   - Moves through strict state-driven mobile screens (Lobby QR -> Team Leader Vote -> Active Hunt Dashboard -> Final Treasure status).
   - Cannot access any desktop/staff routes.
2. **`STAFF` (Mobile Scanner View + Optional PC View):**
   - ~15 Innovation Club members stationed at activity stands or roaming as referees.
   - Scans participant QR codes to validate Main Tasks, Side Quests, and Team-vs-Team Duels.
3. **`GAME_MASTER` / `ADMIN` (Mobile Scanner + PC Command Dashboard):**
   - Creates teams on the spot by scanning grouped participants' personal Lobby QR codes and entering their chosen team name.
   - Configures quests, side quests, and PvP wagering multipliers on the PC dashboard.
   - Scans the **Team Leader's Master Team QR Code** at the end of the hunt to verify all tasks are complete and unlock access to the final treasure.
   - Has manual override capabilities (e.g., instant manual email verification if Outlook delays an email, point adjustments).

---

## 3. End-to-End User & Gameplay Journey

### Phase 1: Registration & Email Verification
- Student opens the app on iOS or Android (prompted to install to Home Screen for full-screen standalone native mode).
- Signs up using their `@emsi-edu.ma` email address and password.
- Receives a verification email (6-digit code + link) via the self-hosted SMTP server into their EMSI Outlook inbox.
- Once verified, lands on the **Lobby QR Screen**.

### Phase 2: On-the-Spot Team Assembly by Game Master
- Verified students physically group up with friends/peers they want to form a team with.
- Each student's phone displays a high-contrast, full-screen **Personal Lobby QR Code** (with Screen Wake Lock active).
- The **Game Master** approaches the group, opens **"Create Team"** on their device, scans each member's QR code into the team, asks the group what team name they want, enters the **Team Name**, and locks the roster.

### Phase 3: In-App Team Leader Election
- The moment the Game Master finalizes the team, every team member's phone automatically transitions (with smooth animation) from the Lobby QR screen to the **Team Leader Voting Screen**.
- Shows the team name and a list of all team members.
- Each member taps who they want to vote for as **Team Leader** (voting for oneself is allowed).
- Once all votes are cast (or tie-broken), the winner is designated **Team Leader** and the team enters **Active Gameplay**.

### Phase 4: Active Gameplay (Parallel Tasks, Side Quests & Team-vs-Team Challenges)
- **Parallel Task Division:** Teammates can divide and conquer! Member A (e.g., Team Leader) goes to Task Stand A while Member B goes to Task Stand B.
- **Stand Validation via QR:** When a member completes a task at a stand, the Staff member at that stand scans the participant's dynamic QR code, marking that task complete for the **entire team** and awarding progression points.
- **Side Quests (1–2 Members):** A team can dispatch 1 or 2 members to complete optional Side Quests to earn bonus progression for their team.
- **Team-vs-Team Challenges (PvP Wagering):**
  - A team can challenge another team (e.g., Team A with 5 pts challenges Team B with 7 pts for a 3-point stake).
  - **Rule Framework (Exact numbers/details to be finalized tonight):**
    - The **initiating (challenger) team MUST win** the challenge to earn the reward.
    - If the challenger fails/loses, the **challenger loses progression**, and the **defending (challenged) team wins boosted progression** (e.g., double the progression stake).
- **Live Progression Screen:** Every member sees a super clear, animated progression tracker showing overall team points, which Main Tasks/Side Quests are done, who is working on what, and recent duel outcomes.

### Phase 5: Final Validation & The Treasure
- Once the team completes the required activities/progression, the **Team Leader's phone** unlocks the golden **Master Team QR Code**.
- The team goes to the **Game Master**, and the Team Leader presents the Master Team QR Code.
- The Game Master scans it -> Server verifies all requirements are met -> Unlocks the **Final Treasure Access / Clue**!

---

## 4. UI/UX & Native Mobile Requirements
- **Universal Usability:** Built for all engineering students (Civil, Industrial, Electrical, IT, etc.). Must be intuitive, self-explanatory, and zero-friction.
- **True Native App Feel on iOS & Android:**
  - Configured as an installable Standalone PWA (`manifest.json`, Apple meta tags, service worker app-shell caching).
  - Locked `100dvh` viewport, no accidental browser pinch-zoom, native bottom navigation bar with iOS safe-area insets.
  - 60fps Framer Motion transitions, bottom sheets, haptic vibration feedback (`navigator.vibrate`), and Screen Wake Lock whenever a QR code is displayed.
