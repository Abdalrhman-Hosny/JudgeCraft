# JudgeCraft — BATU ICPC Training & Contest Platform

**JudgeCraft** is an integrated competitive programming learning and contest management platform built for university **ICPC communities**. It bridges the gap between scattered study resources and real contest environments by combining a structured 4-level roadmap, an automated multi-language Online Judge, AI-assisted learning tools, live ICPC-style contests, and real-time Telegram notifications.

---

## 🎯 The Problem It Solves
University ICPC communities often struggle with:
- **Fragmented Learning:** Beginners get overwhelmed switching between dozens of external sites without a clear progression path.
- **Lack of Immediate Guidance:** Students get stuck on problems without conceptual direction, or rely on copying full solutions instead of learning how to think.
- **Limited Instructor Visibility:** Coaches lack live analytics on student engagement, weakest problems, and inactivity.
- **Contest Logistics:** Running secure, real-time internal college contests with frozen scoreboards (Blind Mode) and live Q&A requires dedicated tooling.

**JudgeCraft** brings all of this together in one unified portal tailored for the college.

---

## ✨ Key Features

### 👨‍🎓 For Students
- **4-Level Structured Roadmap:** 18 curated topics across 4 progressive levels (Basics → Core Algorithms → Intermediate → Advanced), with topic outcomes and vetted C++ video/article resources.
- **Automated Online Judge:** Compile, run, and evaluate solutions in **C**, **C++**, **Python**, and **Java** with visible test case comparisons, runtime tracking, and submission history.
- **AI Placement & Promotion Quizzes:** Diagnostic level quizzes that assess student readiness and generate personalized AI reports highlighting topics to review.
- **Stage-Based AI Conceptual Hints:** After repeated failed attempts, students unlock conceptual thinking hints (in Arabic & English) that guide their logic without revealing code.
- **ICPC-Style Live Contests:** Seat reservation, live scoreboard with penalties and `★ First Solve` badges, **Blind Mode** (scoreboard freeze), and real-time **Ask the Judge** clarifications.
- **Telegram Bot Integration:** Mandatory account linking for instant alerts (new problems, contest openings, `First Solve` congratulations, and secure password reset links).

### 🛡️ For College Admins & Coaches
- **Live Analytics & Period Reports:** Track total/active students, level completion rates, acceptance rates (`AC`), languages used in accepted solutions, hardest problems, and inactive students (`>7 days`) with one-click Telegram reminders.
- **Problem & Quiz Bank Management:** Create/publish problems with visible & hidden test cases, bulk-upload quiz questions via Excel/CSV, and manage topics/resources.
- **Contest Operations:** Create contests with Excel/CSV problem & test-case import, monitor live standings (even during Blind Mode), reply to or broadcast **Ask the Judge** announcements, and send final standings notifications.
- **Role-Based Access Control (RBAC) & Audit Log:** Separate College Admin and Sub-Admin permissions with full action auditing.

---

## 🔒 Security & DevSec Highlights
- **Password Security:** `crypto.scrypt` hashing with random salts, `crypto.timingSafeEqual` verification, and enforced strong password policy.
- **Session Hardening:** `SHA-256` hashed session tokens stored server-side with `HttpOnly`, `SameSite=Lax` (and `Secure` on HTTPS) cookies plus idle session timeout.
- **Role Isolation:** Strict separation between student and admin login endpoints and `/api/v1/admin/*` route authorization.
- **Security Headers & Rate Limiting:** `Content-Security-Policy`, `X-Frame-Options: SAMEORIGIN`, per-IP rate limiting on auth/submission routes, and HMAC-signed human verification challenges.
- **Sandboxed Code Execution:** Isolated temporary execution directories (`mkdtemp`), sanitized environment variables (`cleanEnv`), strict execution timeouts, and hidden test cases stripped from student responses.
- **Zero Committed Secrets:** Environment secrets (`.env`) and live database files are excluded from Git tracking.

---

## 🚀 Quick Start (Docker)

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Abdalrhman-Hosny/JudgeCraft.git
   cd JudgeCraft
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Fill in your `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, and `ABLITERATOR_API_KEY` (if using AI hints/quizzes) inside `.env`.

3. **Build and run:**
   ```bash
   docker compose --profile app up -d --build
   ```

4. **Access the portal:**
   - Login / Sign Up: `http://localhost:3000/login-page/index.html`
   - Student Portal: `http://localhost:3000/student/index.html`
   - Admin Portal: `http://localhost:3000/admin/index.html`
