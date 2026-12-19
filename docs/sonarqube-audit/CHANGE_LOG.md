# Controlled Remediation Change Log — Company CRM (`MERN-Project`)

---

## [2026-12-14] Phase 0 — Complete Issue Inventory, Audit Documentation & Batch 1 Preparation

### Summary
- Connected to SonarQube MCP server and retrieved all **307** `OPEN` and `CONFIRMED` issues for `MERN-Project` across 4 paginated calls (`pageSize=100`, `pageIndex=1..4`).
- Deduplicated by unique SonarQube issue key (`307` unique keys, `0` duplicates, `0` missing/inaccessible findings).
- Assigned **307 / 307** issues across **15** small remediation batches (`0` unaccounted).
- Inspected `apps/hr-service/controllers/leaveController.js` (lines 110–151) for **Batch 1** (`javascript:S2189`, 2 `BLOCKER` issues) and documented root cause, false-positive assessment, minimal fix, business impact, and regression test requirements.

### Files Created
- `docs/sonarqube-audit/BASELINE_REPORT.md`
- `docs/sonarqube-audit/ISSUE_TRACKER.csv`
- `docs/sonarqube-audit/REMEDIATION_PLAN.md`
- `docs/sonarqube-audit/REGRESSION_TEST_REPORT.md`
- `docs/sonarqube-audit/CHANGE_LOG.md`

### Source Code & SonarQube State
- **Application source files modified:** None (`0` files)
- **SonarQube issue statuses or rule suppressions modified:** None (`0` issues)
- **Next Gate:** Awaiting user approval to implement **Batch 1**.

---

## [2026-12-14] Batch 1 — Code Fix & Regression Tests Executed (Awaiting Full SonarQube Re-scan)

### Summary
- Applied minimal `Date` reassignment fix in `apps/hr-service/controllers/leaveController.js` (lines 121–151): changed `const curr = new Date(start);` to `let curr = new Date(start);` and replaced `curr.setDate(curr.getDate() + 1);` with `const nextDay = new Date(curr); nextDay.setDate(nextDay.getDate() + 1); curr = nextDay;`.
- Created isolated Node.js unit/regression suite `tests/hr-service/leaveController.test.js` covering all 10 required scenarios (including DST spring-forward/fall-back in `America/New_York`).
- Executed `node --test tests/hr-service/leaveController.test.js`: **10 / 10 passed, 0 failed, 0 skipped** (`187.0038 ms`).
- Executed SonarQube MCP `analyze_code_snippet` on the full updated `apps/hr-service/controllers/leaveController.js` (`projectKey: MERN-Project`, `language: js`, `scope: MAIN`): returned **`0` issues** (`{"issues":[],"issueCount":0}`).
- Checked for `sonar-scanner` CLI locally: not installed/configured on PATH, so a full server-side SonarQube project scan has **not** yet run. Server-side MCP query for keys `535d8507-edd6-4a8f-9059-25fa70ffb55f` and `c8afa4d9-156c-4068-a5e1-74c69f1fc808` still reports `OPEN` pending full scan upload.

### Files Modified / Added
- Modified: `apps/hr-service/controllers/leaveController.js` (+4 / -2 lines)
- Added: `tests/hr-service/leaveController.test.js`
- Updated: `docs/sonarqube-audit/ISSUE_TRACKER.csv`, `docs/sonarqube-audit/REMEDIATION_PLAN.md`, `docs/sonarqube-audit/REGRESSION_TEST_REPORT.md`, `docs/sonarqube-audit/CHANGE_LOG.md`

### Batch Status
- **Batch 1 Status:** **In Progress — Code Fixed & Regression Tested; Pending Full SonarQube Re-scan Verification** (not marked completed until server-side re-scan confirms both Blocker keys are closed).
- **Next Gate:** Run manual `sonar-scanner` scan against `MERN-Project`, re-verify via SonarQube MCP, then request approval for **Batch 2**.

---

## [2026-12-14] Group 1 Verified Closed & Groups 2–5 Bulk Remediation Completed (Awaiting Final `npx @sonar/scan`)

### Summary
- **Group 1 Verified Closed:** SonarQube MCP confirmed total open/confirmed issues dropped from `307` to `305`, with both Batch 1 Blocker keys (`535d8507-edd6-4a8f-9059-25fa70ffb55f`, `c8afa4d9-156c-4068-a5e1-74c69f1fc808`) now **`CLOSED`** and `0` newly introduced issues.
- **Plan Revised to 5 Groups:** Consolidated the 15-batch plan into Groups 1–5 (`2 + 45 + 88 + 144 + 28 = 307` issues reconciled, `0` unaccounted).
- **Group 2 (45 security issues):** Fixed `43` issues across `Contact.js`, `authController.js`, `emailProvider.js`, `usePayroll.js`, `packages/utils/index.js`, all 13 backend `server.js` files, and all 13 backend `Dockerfile`s. Documented `AuthContext.jsx:18` (`S5332`) as a verified false positive and `apps/client/Dockerfile:18` (`docker:S6471`, port 80) as an architecture decision.
- **Group 3 (88 unhandled promises):** Fixed all 13 backend and 75 frontend `javascript:S9383` issues across 36 files.
- **Group 4 (144 React accessibility issues):** Fixed all 114 `S6853`, 29 `S6848`, and 1 `S9379` issues across 27 client files.
- **Group 5 (28 code quality issues):** Fixed all 24 `S7773` and 4 `S7767` issues across 9 files.
- **Verification:** `25 / 25` Node regression tests passed (`tests/`), `npm run build --prefix apps/client` passed (`2593` modules), `node --check` passed on modified backend files, and `analyze_code_snippet` spot checks returned `0` issues.

### Files Added for Regression Testing
- `tests/security/group2.test.js`
- `tests/promises/group3.test.js`
- `tests/quality/group4_5.test.js`

### Next Gate
- Run `npx @sonar/scan "-Dsonar.token=$env:SONAR_TOKEN"` in `e:\Company CRM` and re-verify remaining open keys via SonarQube MCP.

---

## [2026-12-15] Post-Scan SonarQube MCP Verification & Final 307-Key Reconciliation

### Summary
- Verified completed consolidated scan (`ceTaskId: 10e88783-ba17-4636-98b7-9da8f9e5082f` in `.scannerwork/report-task.txt`) using live SonarQube MCP tools (`get_project_quality_gate_status`, `get_component_measures`, `search_sonar_issues_in_projects`, `search_duplicated_files`, `search_security_hotspots`).
- Reconciled all **307** original issue keys individually:
  - **Resolved (`CLOSED`):** **305** (`Group 1`: 2/2, `Group 2`: 43/45, `Group 3`: 88/88, `Group 4`: 144/144, `Group 5`: 28/28)
  - **Remaining (`OPEN`):** **2** (both intentional untouched Group 2 `MINOR` items: `ef86c058-cfae-4b7c-b247-6671e460f67e` in `AuthContext.jsx:18` and `36f40569-6892-4b70-b825-09770b3631ca` in `apps/client/Dockerfile:18`)
  - **Reopened:** **0**
  - **Newly Introduced:** **0** (`new_violations: 0`)
- Quality Gate reports `ERROR` solely due to `new_coverage` (`0.0%` < `80%`, no LCOV report configured) and `new_duplicated_lines_density` (`4.6589%` > `3%`, pre-existing JSX/gateway duplications in touched files); `new_violations` is `0` (`OK`).
- Zero source files modified in this verification pass.

### Files Updated
- `docs/sonarqube-audit/ISSUE_TRACKER.csv`
- `docs/sonarqube-audit/REMEDIATION_PLAN.md`
- `docs/sonarqube-audit/REGRESSION_TEST_REPORT.md`
- `docs/sonarqube-audit/CHANGE_LOG.md`

---

## [2026-12-16] Final SonarQube Remediation — Non-Root Client Docker, LCOV Coverage >= 80%, Duplication <= 3% & Functional Validation

### Summary
- **Task 1 (`apps/client/Dockerfile` & `docker-compose.yml` + `AuthContext.jsx`):**
  - Migrated `apps/client/Dockerfile` to `nginxinc/nginx-unprivileged:stable-alpine` listening on port `8080`, `USER nginx`, `EXPOSE 8080`, without root-owned `--chown` flags flagged by `docker:S6504`; updated `docker-compose.yml` to map `"3000:8080"`. Verified runtime user `uid=101(nginx)`, `nginx -t`, and HTTP `200` on `/` and `/login`.
  - Confirmed `AuthContext.jsx:18` (`javascript:S5332`) strictly strips `'http://document-service:5007'` from legacy stored `profilePic` strings without making network requests; kept untouched and covered by tests.
- **Task 2 (LCOV Coverage Configuration & Expansion):**
  - Added `sonar.javascript.lcov.reportPaths=coverage/lcov.info` to `sonar-project.properties`.
  - Built `tests/helpers/jsx-loader.mjs`, `tests/helpers/register-jsx.mjs`, `tests/backend/servers.test.js`, `tests/backend/services_extended.test.js`, `tests/client/authShell.test.mjs`, `tests/client/components_pages.test.mjs`, and `tests/client/interactions.test.mjs`.
  - Executed all `9` test files (`41 / 41 passed`, `0 failed`, `0 skipped`), generating `coverage/lcov.info` (`82.59%` coverable diff line coverage: `688 / 833` lines; `71.33%` overall instrumented coverage).
- **Task 3 (Deduplication Below 3%):**
  - Created `apps/client/src/utils/googleAuthButton.js`, `apps/client/src/components/AuthShell.jsx`, and `apps/client/src/components/ActionCard.jsx`; refactored `Login.jsx`, `Signup.jsx`, `Forgotpassword.jsx`, `Resetpassword.jsx`, `LandingPage.jsx`, `Settings.jsx`, `ClientDashboard.jsx`, `Dashboard.jsx`, and `apps/gateway/server.js`.
  - Local 10-statement duplication check across diff lines dropped to `2` lines (`0.24%`).
- **Task 4 & Production Build:** Verified functional behavior across all groups and ran `npm run build --prefix apps/client` (`2596 modules transformed`, exit `0`).
- **Pending Final Gate:** Run `npx @sonar/scan "-Dsonar.token=$env:SONAR_TOKEN"` outside the sandbox (since `SONAR_TOKEN` and SonarQube server connectivity are unavailable in sandbox) and confirm Quality Gate `PASSED`.

### Files Added / Modified in Final Phase
- Modified: `apps/client/Dockerfile`, `docker-compose.yml`, `sonar-project.properties`, `apps/gateway/server.js`, `apps/client/src/pages/{Login,Signup,Forgotpassword,Resetpassword,LandingPage,Settings,ClientDashboard,Dashboard}.jsx`
- Added source components/utils: `apps/client/src/utils/googleAuthButton.js`, `apps/client/src/components/AuthShell.jsx`, `apps/client/src/components/ActionCard.jsx`
- Added/Updated tests & helpers: `tests/helpers/{jsx-loader,register-jsx}.mjs`, `tests/backend/{servers,services_extended}.test.js`, `tests/client/{authShell,components_pages,interactions}.test.mjs`
- Generated: `coverage/lcov.info`
- Updated Audit Docs: `docs/sonarqube-audit/{ISSUE_TRACKER.csv,REMEDIATION_PLAN.md,REGRESSION_TEST_REPORT.md,CHANGE_LOG.md,FINAL_AUDIT_REPORT.md}`
