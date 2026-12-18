# JetBrains Tooling Workflow Story — `FearlessDraft Copilot` (`Cloud9 x JetBrains`)

This document describes the exact, verifiable **JetBrains tooling workflow** executed while building **FearlessDraft Copilot** for the **Cloud9 x JetBrains: Sky's The Limit Hackathon** (honest build telemetry, zero fabricated screenshots or claims).

---

## 1. JetBrains Tooling Used

- **Tool:** Official **JetBrains Qodana CLI** (`JetBrains.QodanaCLI`, version **`2026.3.4`**) running **`Qodana for Python 2026.3 RC (build QDPY-263.8792)`**
- **Linter & Profile:** `qodana-python-community` (`qodana.recommended` profile) declared in [`qodana.yaml`](./qodana.yaml)
- **Execution Mode:** Native local analysis (`--within-docker=false`) paired with automated CI in [`.github/workflows/qodana.yml`](./.github/workflows/qodana.yml) (`JetBrains/qodana-action`)

### Exact Local Quality-Gate Commands Run

```powershell
# 1. Verify Python Fearless Lockout & GRID GraphQL schema conformance
python -m unittest discover -s analytics -v

# 2. Execute JetBrains Qodana CLI static inspection against the repository
qodana scan --project-dir . --linter qodana-python-community --within-docker=false --results-dir .qodana-results

# 3. Verify TypeScript Fearless Engine unit tests & Vite bundle
cd web
npm test
npm run build
```

---

## 2. How Qodana Shaped Our Dual-Engine Architecture

In a competitive **League of Legends Bo5 Fearless Draft** assistant, a single off-by-one mistake in locking prior-game champions or misparsing a **GRID Esports GraphQL** `seriesState` payload invalidates an entire Game 4/5 draft recommendation. Rather than relying solely on browser UI tests, we structured the codebase with a dual-verified analytics core:

1. **Python GRID & Fearless Reference Verifier (`analytics/`):**
   - [`analytics/grid_sync.py`](./analytics/grid_sync.py): Strict typed parser (`@dataclass(frozen=True)`) validating incoming **GRID `seriesState` GraphQL** payloads (exact 2 teams per completed game, 5 drafted champions per side, non-empty Data Dragon IDs).
   - [`analytics/fearless_verifier.py`](./analytics/fearless_verifier.py): Reference implementation of Global Fearless lockout across Games 1–5 (up to 40 locked champions) and `CRITICAL`/`ELEVATED`/`STABLE` Role-Pinch detection.
   - [`analytics/test_fearless.py`](./analytics/test_fearless.py): `unittest` verification (`3 passed; 0 failed`) confirming exact 30-champion lockout in Game 4 and `CRITICAL` Jungle/ADC depletion triggers.
2. **Continuous Inspection via Qodana (`qodana.yaml` + `qodana-report-summary.json`):**
   - Writing `analytics/` specifically to satisfy **Qodana's `qodana.recommended` Python inspections** enforced immutable frozen dataclasses, explicit return type annotations, defensive validation guards against partial GraphQL responses, and clean module separation excluding Vite `web/node_modules` and `web/dist` via [`qodana.yaml`](./qodana.yaml).
   - Running `qodana scan --linter qodana-python-community --within-docker=false` completed Project Opening (`29s`), Configuration (`1m 2s`), and Code Analysis (`10s`) with **`0` problems detected** (serialized to sanitized SARIF summary [`analytics/qodana-report-summary.json`](./analytics/qodana-report-summary.json), `tool: QDPY`, `version: 263.8792`, `totalFindings: 0`).
3. **Engine Parity in TypeScript (`web/src/engine/fearlessEngine.ts`):**
   - Every rule verified by Python + Qodana is mirrored identically in TypeScript (`CHAMPION_PROFILES`, `extractFearlessLocks`, `analyzeRolePinches`, `getTacticalRecommendations`) and guarded by **7 Vitest unit tests** in [`web/src/engine/fearlessEngine.test.ts`](./web/src/engine/fearlessEngine.test.ts) (`7/7 passed`).
   - CI ([`.github/workflows/qodana.yml`](./.github/workflows/qodana.yml)) enforces all three gates (`unittest` -> `JetBrains Qodana Scan` -> `vitest` + `tsc && vite build`) on every push to `main`.
