# FearlessDraft Copilot — Cloud9 x JetBrains Tactical Bo5 Draft & Role-Pinch Engine

**FearlessDraft Copilot** is a real-time **League of Legends Best-of-5 (Bo5) Fearless Draft tactical assistant** built for the **Cloud9 x JetBrains: Sky's The Limit Hackathon** (*League of Legends Category* + *Best AI-Powered Workflow Story*).

- **Live Tactical Console (4-Tab `100vh` Broadcast UI):** https://fearlessdraft-c9.pages.dev
- **Repository (MIT):** https://github.com/Yuu078/fearlessdraft-c9
- **Demo Video (< 3 min, `1080p60`):** Included as `07_FearlessDraft_C9_1080p60.mp4`

---

## Why FearlessDraft Copilot?

Under competitive **Global Fearless Draft** rules, every champion picked across Games 1–4 is permanently locked out for both teams in subsequent games — removing up to **40 champions** from pro meta pools by Game 5. Traditional pick/ban boards break down in Games 3–5 when coaches must track role depletion in seconds under broadcast draft timers.

FearlessDraft Copilot delivers an **LCS/LCK Broadcast Stage (`100vh`)** with 4 dedicated views (`Live Bo5 Draft Stage`, `Fearless Matrix (G1–G4)`, `GRID Esports GraphQL`, `JetBrains Qodana QA`):

1. **Global Fearless Lockout Engine (`75` Pro Champions, `1–40` Locked Tracked):** Automatically extracts every champion played in Games 1–4, marks them visually with `G1`–`G4` stamps and a dedicated **40-Champion Fearless Matrix**, and prevents illegal duplicate drafts.
2. **Role-Pinch & S-Tier Depletion Detector (`TOP` / `JGL` / `MID` / `ADC` / `SUP`):** Computes remaining viable and S-tier champions per role in real time and raises **`CRITICAL PINCH`** / **`ELEVATED`** tactical alerts when 1–2 bans can force an opponent onto off-meta Tier-B comfort picks.
3. **Champion Splash Banners, Win-Delta & Damage Split (`AD / AP / True`):** Renders full Riot Data Dragon splash banner cards across Blue and Red wings as picks lock (with `Auto-Step Game 5 Draft` + 1-click **`Lock Recommended Action`**), dynamically updating Cloud9 Win Probability and `Frontline / Engage / Scaling` meters.
4. **Dual Live Data Layer (Riot Data Dragon CDN + GRID Esports GraphQL API):**
   - Dynamically pulls latest live patch (`16.24.1`, `173` champions) and official splash/portrait assets directly from `https://ddragon.leagueoflegends.com`.
   - Includes a typed **GRID Esports GraphQL Connector** ([`web/src/services/gridClient.ts`](./web/src/services/gridClient.ts)) supporting `central-data` & `series-state` GraphQL queries with a hackathon `x-api-key`, plus **3 Pro Series Replay Snapshots** conforming to the official GRID `seriesState` schema (`Cloud9 vs FlyQuest Game 5`, `Cloud9 vs Team Liquid Game 4`, `Scrim Game 1`) so judges can evaluate immediately without pasting an API key.
5. **JetBrains Qodana Quality Gate (`qodana.yaml`):** Continuous static inspection via **JetBrains Qodana CLI (`2026.3.4`, `qodana-python-community`)** verifying the Python GRID schema & parity suite alongside TypeScript Vitest tests. See [`JETBRAINS_WORKFLOW_STORY.md`](./JETBRAINS_WORKFLOW_STORY.md).

---

## Reproducing & Testing Locally

### 1. TypeScript Engine Tests (`7/7` Passing) & Production Build

```bash
cd web
npm install
npm test
npm run build
```

### 2. Python GRID Schema & Fearless Verifier Tests (`3/3` Passing)

```bash
python -m unittest discover -s analytics -v
```

### 3. JetBrains Qodana Inspection Gate (`0` Problems Detected)

```bash
qodana scan --project-dir . --linter qodana-python-community --within-docker=false --results-dir .qodana-results
```

Sanitized SARIF output is stored in [`analytics/qodana-report-summary.json`](./analytics/qodana-report-summary.json).

---

## License

[MIT](./LICENSE)
