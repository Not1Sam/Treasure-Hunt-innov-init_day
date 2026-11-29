# `basic_info.md` — General Facts & Project Overview

## 1. What Is This Project?
A self-hosted, native-feel mobile **Progressive Web App (PWA)** built for the **EMSI Innovation Club** (*École Marocaine des Sciences de l'Ingénieur*) for their **Initiation / Integration Day Treasure Hunt** taking place **this Saturday**.

## 2. Key Facts at a Glance
- **Owner / Lead:** President of the EMSI Innovation Club.
- **Total Users:** 100 to 120 maximum concurrent users.
  - **Participants:** ~85–105 EMSI students across all engineering majors (Civil, Industrial, IT, etc.).
  - **Club Staff:** ~15 staff members managing activity stands and refereeing challenges.
  - **Game Master:** The President / lead organizers assembling teams, overseeing the PC dashboard, and validating the final treasure QR code.
- **Devices:**
  - **Participants:** Smartphones only (iOS Safari & Android Chrome), running as a full-screen standalone native-feel app.
  - **Staff:** Smartphones (for QR scanning at stands) + optional PC access.
  - **Game Master:** Smartphone (for scanning students into teams and final treasure validation) + Desktop PC (Command Dashboard & Leaderboard).
- **Hosting & Infrastructure:**
  - Self-hosted on the President's home lab via **Docker Containers**.
  - Separate **PostgreSQL** database container.
  - Self-hosted **SMTP Email Server** using the President's own domain name (zero paid third-party services).
- **Data Lifecycle & Open Source Goal:**
  - **Temporary Database:** All user data and `@emsi-edu.ma` emails are wiped after Saturday's event so no personal student data is retained.
  - **Open-Source Template:** The codebase itself will be published on GitHub after the event so other university clubs can host similar treasure hunts.
