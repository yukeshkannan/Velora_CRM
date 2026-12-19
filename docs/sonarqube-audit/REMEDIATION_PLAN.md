# Controlled Remediation Plan (5-Group Accelerated Plan) — Company CRM (`MERN-Project`)

**Original Verified Baseline (2026-12-14):** 307 (`OPEN`: 307, `CONFIRMED`: 0)  
**Latest Verified Scan (`ceTaskId: 10e88783-ba17-4636-98b7-9da8f9e5082f`, 2026-12-15):** **2** `OPEN` (`305` `CLOSED`, `0` reopened, `0` new)  
**Assigned Across 5 Major Groups:** 307 / 307 (`0` unaccounted)  

---

## 1. Final 5-Group Reconciliation

| Group | Focus / Scope | Rules Covered | Total | `CLOSED` | `OPEN` | Group Status |
|---|---|---|---:|---:|---:|---|
| **Group 1** | HR Leave Approval Loop Condition | `javascript:S2189` | 2 | **2** | 0 | **Complete (100%)** |
| **Group 2** | All Security-Related Findings | `S5852`, `S2245`, `S5332`, `S5725`, `S5122`, `S5689`, `docker:S6471` | 45 | **43** | 2 | **43 Closed + 2 Untouched Decisions** |
| **Group 3** | All Backend & Frontend Unhandled Promises | `javascript:S9383` | 88 | **88** | 0 | **Complete (100%)** |
| **Group 4** | All React Accessibility Findings | `javascript:S6853`, `S6848`, `S9379` | 144 | **144** | 0 | **Complete (100%)** |
| **Group 5** | All Remaining Maintainability & Code Quality | `javascript:S7773`, `javascript:S7767` | 28 | **28** | 0 | **Complete (100%)** |
| **Total** | — | **14 rules** | **307** | **305** | **2** | **99.35% Issues Closed (`0` New Issues)** |

---

## 2. Remaining 2 `OPEN` Issues & Final Remediation Status

1. **`ef86c058-cfae-4b7c-b247-6671e460f67e` — `javascript:S5332` (`MINOR`)**
   - **Location:** `apps/client/src/context/AuthContext.jsx:18`
   - **Verification:** Confirmed via source inspection (`sanitizeUser`) and unit tests (`tests/client/components_pages.test.mjs`, `tests/client/interactions.test.mjs`) that `'http://document-service:5007'` is used strictly in `.replace('http://document-service:5007', '')` to strip a legacy internal prefix from user profile URLs and never initiates an HTTP request.
   - **Resolution:** Verified False Positive — kept untouched; mark as **False Positive** in SonarQube UI.

2. **`36f40569-6892-4b70-b825-09770b3631ca` — `docker:S6471` (`MINOR`)**
   - **Location:** `apps/client/Dockerfile:18`
   - **Resolution Applied:** Migrated `apps/client/Dockerfile` to `FROM nginxinc/nginx-unprivileged:stable-alpine` listening on internal port `8080`, `USER nginx`, `EXPOSE 8080`, and updated `docker-compose.yml` (`ports: ["3000:8080"]`) to preserve external port `3000`.
   - **Verification:** Docker build succeeded, runtime container verified `uid=101(nginx)`, `nginx -t` succeeded, and SPA HTTP checks returned `200` on `/` and `/login`. Pending final `npx @sonar/scan` to close server-side.

---

## 3. Quality Gate Preparation Status

- **LCOV Coverage Configuration:** Added `sonar.javascript.lcov.reportPaths=coverage/lcov.info` to `sonar-project.properties`. Generated `coverage/lcov.info` across `9` automated test files (`41 / 41` passed, `82.59%` coverable new/modified diff lines hit: `688 / 833`; `71.33%` across all instrumented files).
- **Duplication Reduction:** Extracted `AuthShell.jsx`, `ActionCard.jsx`, and `googleAuthButton.js`, and deduplicated `LandingPage.jsx`, `Settings.jsx`, `Login.jsx`, `Signup.jsx`, `Forgotpassword.jsx`, `Resetpassword.jsx`, `ClientDashboard.jsx`, `Dashboard.jsx`, and `gateway/server.js`. Local 10-statement duplication check across diff lines dropped from `28` lines (`4.6589%` server baseline) to `2` lines (`0.24%`).
- **Pending Final Action:** Run `npx @sonar/scan "-Dsonar.token=$env:SONAR_TOKEN"` outside the sandbox (since `SONAR_TOKEN`, `@sonar/scan`, and `localhost:9000` network access are unavailable inside the sandbox) and verify Quality Gate `PASSED` via SonarQube MCP.
