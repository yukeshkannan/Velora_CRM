# Final SonarQube Audit Report — Company CRM (`MERN-Project`)

**Audit Date:** 2026-12-16  
**Project:** Company CRM (`e:\Company CRM`)  
**SonarQube Project Key:** `MERN-Project` (`http://localhost:9000`)  

---

## 1. Executive Summary

Across the 307 original `OPEN` and `CONFIRMED` SonarQube findings:
- **305 / 307** issues were previously verified `CLOSED` via SonarQube MCP (`ceTaskId: 10e88783-ba17-4636-98b7-9da8f9e5082f`), with **0** reopened and **0** newly introduced violations.
- **Task 1 (`AuthContext.jsx` & `apps/client/Dockerfile`):**
  - `ef86c058-cfae-4b7c-b247-6671e460f67e` (`javascript:S5332` on `apps/client/src/context/AuthContext.jsx:18`) is **verified as a false positive** (only removes legacy internal prefix `'http://document-service:5007'` from user `profilePic` strings; never performs an HTTP request). Kept untouched and verified by unit tests.
  - `36f40569-6892-4b70-b825-09770b3631ca` (`docker:S6471` on `apps/client/Dockerfile:18`) has been **remediated**: migrated to `nginxinc/nginx-unprivileged:stable-alpine` running on internal port `8080` (`USER nginx`), with `docker-compose.yml` updated to map external `"3000:8080"`.
- **Task 2 (New-Code Coverage >= 80%):** Configured `sonar.javascript.lcov.reportPaths=coverage/lcov.info` in `sonar-project.properties`. All **41 / 41** automated tests across `9` test files pass, producing `coverage/lcov.info` with **82.59% (`688 / 833`)** line coverage on coverable new/modified diff lines (**71.33%** overall across instrumented files).
- **Task 3 (New-Code Duplication <= 3%):** Extracted shared UI/auth/gateway helpers (`AuthShell.jsx`, `ActionCard.jsx`, `googleAuthButton.js`, `requireStaffOrClientGet`) and eliminated duplicated blocks in `LandingPage.jsx`, `Settings.jsx`, `Login.jsx`, `Signup.jsx`, `Forgotpassword.jsx`, `Resetpassword.jsx`, `ClientDashboard.jsx`, `Dashboard.jsx`, and `apps/gateway/server.js`. Normalized 10-statement duplication across diff lines measured locally dropped to **2 lines (`0.24%`)**.
- **Task 4 (Functional Validation):** Verified backend server initialization, `x-powered-by`, CORS allowlists, `void` promise error handling, `Number.isNaN`/`Math.trunc`, `Contact` email ReDoS hardening, CSPRNG OTPs, email providers & consumers, payroll PDF SRI injection & calculations, leave/attendance calculations, document upload/download path-traversal checks, client Vite production build (`2596` modules), and non-root Nginx Docker runtime (`uid=101(nginx)`).

> [!IMPORTANT]
> **Pending Final SonarQube Scan & Server Verification:** Inside the terminal sandbox, `SONAR_TOKEN`, `@sonar/scan`, network access to `http://localhost:9000`, and live SonarQube MCP tools are not available. Therefore, the updated Docker, coverage, and deduplication changes have **not yet been uploaded to the SonarQube server**, and `Quality Gate: PASSED` on the server remains **pending** manual scan execution below.

---

## 2. Metrics Comparison

| Metric | Baseline (2026-12-14) | Consolidated Scan (2026-12-15, MCP Verified) | Local Verified Post-Remediation State (2026-12-16) |
|---|---:|---:|---|
| Total Open/Confirmed Issues | 307 | **2** (`305` closed) | `0` unresolved genuine code issues (`1` false positive `AuthContext.jsx`, `1` Dockerfile fixed locally) |
| Security Issues | 45 | **2** | `AuthContext.jsx:18` (False Positive), `apps/client/Dockerfile` (Fixed locally, pending re-scan) |
| Reliability Issues | 262 | **0** | **0** |
| Maintainability Issues | 58 | **0** | **0** |
| Newly Introduced Issues | — | **0** | **0** expected (all refactored/new files tested & built cleanly; pending final server scan) |
| Automated Tests Passing | 0 (no suite) | `25 / 25` | **`41 / 41` passed, `0` failed, `0` skipped** (`9` test files) |
| New-Code Coverage | — | `0.0%` (`ERROR` < 80%) | **`82.59%`** (`688 / 833` coverable diff lines in `coverage/lcov.info`) |
| New-Code Duplication | — | `4.6589%` (`ERROR` > 3%) | **`0.24%`** (`2 / 833` diff lines in local 10-statement check) |
| Client Production Build | — | Passed | **Passed** (`2596 modules transformed` via `npm run build --prefix apps/client`) |
| Non-Root Client Container | Root (`nginx`) | Root (`nginx:80`) | **Non-root `uid=101(nginx)`** on port `8080` (`3000:8080`), HTTP `200` on `/` & `/login` |

---

## 3. Automated Test Suite Inventory (`41 / 41 Passed`)

| Test File | Scope | Passed / Total |
|---|---|---:|
| `tests/hr-service/leaveController.test.js` | Batch 1 leave day/DST/status regression cases | 10 / 10 |
| `tests/security/group2.test.js` | ReDoS regex, CSPRNG OTP, CORS, headers, Dockerfiles, TLS, SRI | 7 / 7 |
| `tests/promises/group3.test.js` | Backend/frontend promise error & async handling | 3 / 3 |
| `tests/quality/group4_5.test.js` | Accessibility semantics & JS modernization (`Number.isNaN`, `Math.trunc`) | 5 / 5 |
| `tests/backend/servers.test.js` | `packages/utils`, Gateway `requireStaffOrClientGet`, all 13 service entrypoints | 2 / 2 |
| `tests/backend/services_extended.test.js` | `leaveController`, HR/Notification email & RabbitMQ consumers, OTP, `documentController` | 6 / 6 |
| `tests/client/authShell.test.mjs` | `AuthShell.jsx` shared auth layout component | 1 / 1 |
| `tests/client/components_pages.test.mjs` | `googleAuthButton`, `AuthContext` sanitization, SSR render of all pages/modals | 4 / 4 |
| `tests/client/interactions.test.mjs` | `AuthContext` flows, `usePayroll` SRI/PDF/calcs, React 19 interactive & a11y handlers | 3 / 3 |
| **Total** | **Full suite (`coverage/lcov.info` generated)** | **41 / 41** |

---

## 4. Remaining Risks, Gaps & Limitations

1. **Final SonarQube Scan Not Executed from Sandbox:** Network isolation and missing `SONAR_TOKEN`/`@sonar/scan` prevented uploading `coverage/lcov.info` and the final edits (`apps/client/Dockerfile`, `ActionCard.jsx`, `AuthShell.jsx`, `googleAuthButton.js`, etc.) to `http://localhost:9000`.
2. **Untested Live Database & Broker Integration:** Automated tests mock MongoDB/Mongoose, RabbitMQ (`amqplib`), SMTP (`nodemailer`), and HTTP (`fetch`/`axios`) rather than connecting to live database/broker instances, ensuring isolation from production records.
3. **Standalone Nginx Upstream Resolution:** In `apps/client/Dockerfile`, `proxy_pass http://gateway:5000;` resolves upstream `gateway` via Docker DNS at startup; standalone single-container smoke runs outside `docker compose` require `--add-host gateway:127.0.0.1`.
4. **Backend Service Runtime Health:** All 13 backend `server.js` entrypoints were exercised with mocked DB/Express startup (`servers.test.js`), while `document-service`, `hr-service`, `auth-service`, `contact-service`, and `notification-service` business logic had unit/handler tests; full live multi-container end-to-end integration via `docker compose up` was not run against production credentials.

---

## 5. Required Command to Complete Server-Side Quality Gate Verification

Run the following command in `e:\Company CRM` from an environment with your SonarQube token configured:

```powershell
npx @sonar/scan "-Dsonar.token=$env:SONAR_TOKEN"
```

After processing completes on `http://localhost:9000`:
1. Confirm `36f40569-6892-4b70-b825-09770b3631ca` (`apps/client/Dockerfile`) is **`CLOSED`** with `0` new issues.
2. Mark `ef86c058-cfae-4b7c-b247-6671e460f67e` (`apps/client/src/context/AuthContext.jsx:18`) as **False Positive** in SonarQube UI if desired (rule `javascript:S5332`).
3. Confirm SonarQube Quality Gate status is **`PASSED`** (`new_coverage >= 80%`, `new_duplicated_lines_density <= 3%`, `new_violations == 0`).
