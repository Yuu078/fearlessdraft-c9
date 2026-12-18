# Devpost Submission Ready — FearlessDraft Copilot (`Cloud9 x JetBrains: Sky's The Limit`)

- **Hackathon:** Cloud9 x JetBrains: Sky's The Limit Hackathon (`https://cloud9jetbrains.devpost.com/`)
- **Category:** **League of Legends** (+ Bonus: **Best AI-Powered Workflow Story**)
- **Deadline:** `2027-01-13 02:00 WIB` (`12 Jan 2027, 11:00 AM PST`)
- **Project Title:** `FearlessDraft Copilot`
- **Elevator Pitch:** `Real-time Bo5 Fearless Draft lockout tracker, Role-Pinch depletion detector, and GRID GraphQL coach console for Cloud9.`
- **Live Demo URL:** `https://fearlessdraft-c9.pages.dev`
- **GitHub Repository URL:** `https://github.com/Yuu078/fearlessdraft-c9`
- **Demo Video (< 3 min, `1080p60` MP4):** `07_FearlessDraft_C9_1080p60.mp4` (in `UPLOAD_SEKARANG_2026_12_18`)

---

## Project Story (Ready to Paste into Devpost)

### Inspiration
Under **Global Fearless Draft**, every champion selected across Games 1–4 is locked out for both teams for the remainder of a Best-of-5 series—eliminating up to **40 pro-meta champions** by Game 5. In high-pressure draft phases, coaches have seconds to spot whether banning two junglers or ADCs will pinch an opponent out of every remaining S-tier comfort pick. **FearlessDraft Copilot** turns live match data into deterministic **Role-Pinch** and **Win-Delta** recommendations on an esports broadcast console.

### What It Does
- **4-Tab `100vh` Broadcast Console:** Includes **Live Bo5 Draft Stage** (full Champion Splash Banner Cards on Blue/Red wings, red-strike horizontal Bans, `Auto-Step Game 5 Draft`), **Fearless Matrix (G1–G4)** showing all 40 burned champions in a 4-Game role matrix, **GRID Esports GraphQL**, and **JetBrains Qodana QA**.
- **Tracks 0–40 Global Fearless Locks Across 75 Curated Champions:** Switch between verified Bo5 series states (**Cloud9 vs FlyQuest Game 5 · 40 Locked · 2–2 Silver Scrapes**, **Cloud9 vs Team Liquid Game 4 · 30 Locked**, or **Scrim Game 1**) synced with live **Riot Data Dragon CDN** (`16.24.1`, `173` champions).
- **Detects Critical Role-Pinches:** Monitors remaining S-tier & total viable pool depth across `TOP / JGL / MID / ADC / SUP`, highlighting **`CRITICAL PINCH`** roles in crimson/amber so coaches immediately spot choke-ban opportunities.
- **Computes Real-Time Win-Delta & Damage Split (`AD / AP / True`):** Scores every ban and pick turn (`1–20`) across `Physical AD % / Magic AP % / True %` split, `Frontline`, `Engage`, `Scaling`, synergy tags, and counter-matchups, surfacing Top 3 actionable moves with 1-click **`Lock Recommended Action`**.
- **Connects to GRID Esports GraphQL API:** Executes `series-state` and `central-data` GraphQL queries when provided with a hackathon `x-api-key`, while defaulting to GRID-schema Pro Series Replay Snapshots with live schema validation so judges can test immediately with zero setup.

### How We Built It & JetBrains Tooling Workflow
- **Frontend & Tactical Engine:** Built with **React 19, TypeScript, and Vite**, deployed on Cloudflare Pages, with **7/7 passing Vitest unit tests** covering Fearless lockouts, Role-Pinch thresholds, Win-Delta evaluation, and GRID GraphQL parsing.
- **Python Analytics & JetBrains Qodana Quality Gate:** Paired with a typed Python parity & GRID schema verification suite (`3/3` passing `unittest` cases) inspected natively with **JetBrains Qodana CLI `2026.3.4`** (`Qodana for Python 2026.3 RC / QDPY-263.8792`, `qodana-python-community` profile `qodana.recommended`, **`0` problems detected**) and automated via `.github/workflows/qodana.yml`. Full details in [`JETBRAINS_WORKFLOW_STORY.md`](./JETBRAINS_WORKFLOW_STORY.md).

### Built With
`TypeScript`, `React`, `Vite`, `Vitest`, `Python`, `JetBrains Qodana`, `GRID Esports GraphQL API`, `Riot Data Dragon CDN`, `Cloudflare Pages`
