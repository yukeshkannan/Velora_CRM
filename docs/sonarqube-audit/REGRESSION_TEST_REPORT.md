# Regression Test Report — Company CRM (`MERN-Project`)

**Report Status:** Automated Tests Passed (`25 / 25`), Client Build Passed, & Post-Scan SonarQube MCP Verification Completed (`305 / 307` Closed, `0` New Issues)  
**Last Updated:** 2026-12-15  

---

## 1. Group-Level Verification Matrix

| Group | Scope | Verification Executed | Test Result | SonarQube Server Result |
|---|---|---|---|---|
| **Group 1** | `leaveController.js` (`S2189`) | `node --test tests/hr-service/leaveController.test.js` | **10 / 10 passed**, `0` failed | **2 / 2 `CLOSED`** |
| **Group 2** | Security (`S5852`, `S2245`, `S5332`, `S5725`, `S5122`, `S5689`, `docker:S6471`) | `node --test tests/security/group2.test.js` + `vite build` | **7 / 7 passed**, `0` failed | **43 / 45 `CLOSED`** (`2` untouched `OPEN` decisions) |
| **Group 3** | Unhandled Promises (`S9383`) | `node --test tests/promises/group3.test.js` + `node --check` + `vite build` | **3 / 3 passed**, `0` failed | **88 / 88 `CLOSED`** |
| **Group 4** | React A11y (`S6853`, `S6848`, `S9379`) | `node --test tests/quality/group4_5.test.js` + `vite build` + `eslint .` | **5 / 5 passed** (combined G4/G5), `vite build` passed | **144 / 144 `CLOSED`** |
| **Group 5** | Code Quality (`S7773`, `S7767`) | `node --test tests/quality/group4_5.test.js` + `vite build` | **5 / 5 passed** (combined G4/G5), `vite build` passed | **28 / 28 `CLOSED`** |
| **Combined** | Full suite (`tests/`) | `node --test` (4 files) | **25 / 25 passed, 0 failed, 0 skipped** | **305 / 307 `CLOSED` (`0` new, `0` reopened)** |

---

## 2. Post-Scan SonarQube Measures (`MERN-Project`)

| Metric | Baseline (2026-12-14) | Post-Scan (2026-12-15) | Delta |
|---|---:|---:|---:|
| Open & Confirmed Issues (`violations`) | 307 | **2** | **-305 (-99.35%)** |
| Security Issues (`software_quality_security_issues`) | 45 | **2** | **-43** |
| Reliability Issues (`software_quality_reliability_issues`) | 262 | **0** | **-262 (-100%)** |
| Maintainability Issues (`software_quality_maintainability_issues`) | 58 | **0** | **-58 (-100%)** |
| Legacy `bugs` | 90 | **0** | **-90 (-100%)** |
| Legacy `vulnerabilities` | 45 | **2** | **-43** |
| Legacy `code_smells` | 172 | **0** | **-172 (-100%)** |
| Security Hotspots (`search_security_hotspots`) | — | **0** | — |
| `new_violations` | — | **0 (`OK`)** | **0** |
| Quality Gate (`alert_status`) | `OK` | `ERROR` (`new_coverage=0.0%`, `new_duplicated_lines_density=4.6589%`) | — |

---

## 3. Final Verification Suite (2026-12-16 — Pre-Scan LCOV, Container, Build & Deduplication)

### Automated Node.js Test & LCOV Run (9 Suites)
Command:
`node --enable-source-maps --import ./tests/helpers/register-jsx.mjs --test --experimental-test-coverage --test-reporter=spec --test-reporter-destination=stdout --test-reporter=lcov --test-reporter-destination=coverage/lcov.info tests/hr-service/leaveController.test.js tests/security/group2.test.js tests/promises/group3.test.js tests/quality/group4_5.test.js tests/backend/servers.test.js tests/backend/services_extended.test.js tests/client/authShell.test.mjs tests/client/components_pages.test.mjs tests/client/interactions.test.mjs`

- **Result:** **41 / 41 tests passed**, **0 failed**, **0 cancelled**, **0 skipped** (`exit 0`).
- **Measured Coverage (`coverage/lcov.info`):**
  - Overall instrumented file coverage: **71.33%** lines, **64.47%** branches, **70.24%** functions.
  - Diff / new-code line coverage across modified & newly extracted source files (`apps/`, `packages/`): **688 / 833 coverable lines (`82.59%`)**.

### Functional Validations Covered (Tasks 1–4)
- **Non-Root Client Container (`apps/client/Dockerfile` & `docker-compose.yml`):** Built `nginxinc/nginx-unprivileged:stable-alpine` image (`exit 0`); runtime verified `uid=101(nginx)`, `nginx -t` success, and HTTP `200` on `/` and `/login` on mapped port `8080` (`docker-compose.yml` maps `3000:8080`). Note: nginx requires `gateway` hostname resolution (`--add-host gateway:127.0.0.1` in isolated standalone runs or Docker Compose service DNS) because `proxy_pass http://gateway:5000;` resolves upstream at startup.
- **Promise Rejection, Validation, CORS, Email/OTP, Payroll, Attendance, Uploads:**
  - `packages/utils` (`formatResponse`, `correlationLogger`, `getCorsOptions` allowlist & no-Origin paths), all `13` backend `server.js` startup/CORS/`x-powered-by`/DB-failure handling (`servers.test.js`: **2 / 2 passed**).
  - `leaveController` attendance/leave day loops, `hr-service` email templates, `notification-service` SMTP TLS port 465 + RabbitMQ ack/nack, `contact`/`hr` queue consumers, `authController.forgotPassword` CSPRNG 6-digit OTPs, and `documentController` upload/download path-traversal defense (`services_extended.test.js`: **6 / 6 passed**).
  - Client `AuthShell`, `googleAuthButton`, `ActionCard`, `AuthContext` (`sanitizeUser`, `login`, `demoLogin`, `logout`, `autoCheckIn`, `autoCheckOut`, `checkAuth`), `usePayroll` (SRI `integrity` + `crossOrigin`, PDF download, preview net), `ApplyLeaveModal` (`Number.isNaN` & Half-Day/Short-Leave validation), and interactive accessibility (`onKeyDown` Enter/Space/Escape, forms, modals) across all modified components and pages (`authShell.test.mjs`, `components_pages.test.mjs`, `interactions.test.mjs`: passed within **41 / 41** total).
- **Production Build & Gateway Check:** `npm run build --prefix apps/client` succeeded (`2596 modules transformed`, built cleanly in `50.89s`).
- **Local New-Code Duplication Check:** Normalized 10-statement block scan over git diff + new files found **2 / 833 lines (`0.24%`)** (`<= 3%` target).

