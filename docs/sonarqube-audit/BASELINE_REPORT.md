# SonarQube Baseline Audit Report — Company CRM (`MERN-Project`)

**Audit Date:** 2026-12-14  
**Project:** Company CRM (MERN Microservices Monorepo)  
**SonarQube Project Key:** `MERN-Project` (`MERN Project`)  
**Source Scope (`sonar-project.properties`):** `apps,packages,scripts`  

---

## 1. Executive Baseline Summary

| Metric | Value | Source Tool |
|---|---|---|
| Quality Gate Status | **OK** (`conditions: []`) | `get_project_quality_gate_status`, `get_component_measures` (`alert_status`) |
| Total Open & Confirmed Issues | **307** (`OPEN`: 307, `CONFIRMED`: 0) | `search_sonar_issues_in_projects`, `get_component_measures` (`violations`) |
| Security Issues (MQR) | **45** (legacy `vulnerabilities`: 45) | `search_sonar_issues_in_projects`, `get_component_measures` |
| Reliability Issues (MQR) | **262** (legacy `bugs`: 90) | `search_sonar_issues_in_projects`, `get_component_measures` |
| Maintainability Issues (MQR) | **58** (legacy `code_smells`: 172) | `search_sonar_issues_in_projects`, `get_component_measures` |
| Distinct Affected Files | **65** | Paginated issue inventory |
| Distinct Microservices / Apps | **14** | Paginated issue inventory |

> **Note on MQR Software Quality Totals:** Security (`45`) + Reliability (`262`) + Maintainability (`58`) = `365`, which exceeds the `307` unique issue count because individual SonarQube issues can impact multiple software qualities simultaneously.

---

## 2. Inventory Retrieval & Reconciliation

All open and confirmed issues were retrieved via `search_sonar_issues_in_projects` (`projectKeys: ["MERN-Project"]`, `issueStatuses: ["OPEN", "CONFIRMED"]`, `pageSize: 100`).

| Page | `pageIndex` | `pageSize` | Reported `total` | Issues Returned |
|---|---|---|---|---|
| 1 | 1 | 100 | 307 | 100 |
| 2 | 2 | 100 | 307 | 100 |
| 3 | 3 | 100 | 307 | 100 |
| 4 | 4 | 100 | 307 | 7 |
| **Total** | — | — | **307** | **307** |

### Reconciliation Check

| Check | Count | Status |
|---|---|---|
| SonarQube Reported Total (`OPEN` + `CONFIRMED`) | 307 | Verified |
| Raw Retrieved Records | 307 | Verified |
| Deduplicated Unique Issue Keys | 307 | Verified |
| Duplicate Issue Keys | 0 | Clean |
| Missing or Inaccessible Findings | 0 | Clean |
| Issues Assigned to Remediation Batches | 307 | 100% Covered |
| Unaccounted Issues | 0 | Clean |

---

## 3. Severity Breakdown

| Severity | Count | Share | Notes |
|---|---|---|---|
| `BLOCKER` | 2 | 0.65% | Both in `apps/hr-service/controllers/leaveController.js:122` (`javascript:S2189`) |
| `CRITICAL` | 1 | 0.33% | `apps/contact-service/models/Contact.js:16` (`javascript:S5852`) |
| `MAJOR` | 250 | 81.43% | Mostly `S6853` (114), `S9383` (88), `S6848` (29), `S5122` (13), `S7767` (4), `S2245` (1), `S9379` (1) |
| `MINOR` | 54 | 17.59% | `S7773` (24), `docker:S6471` (14), `S5689` (13), `S5332` (2), `S5725` (1) |
| `INFO` | 0 | 0.00% | — |
| **Total** | **307** | **100.00%** | — |

---

## 4. Breakdown by Microservice / App

| Service | Total | `BLOCKER` | `CRITICAL` | `MAJOR` | `MINOR` | Primary Rules |
|---|---:|---:|---:|---:|---:|---|
| `client` | 246 | 0 | 0 | 224 | 22 | `S6853` (114), `S9383` (75), `S6848` (29), `S7773` (20), `S7767` (4), `S5332` (1), `S5725` (1), `S9379` (1), `docker:S6471` (1) |
| `hr-service` | 10 | 2 | 0 | 3 | 5 | `S2189` (2), `S9383` (2), `S5122` (1), `S7773` (3), `S5689` (1), `docker:S6471` (1) |
| `notification-service` | 8 | 0 | 0 | 4 | 4 | `S9383` (3), `S5122` (1), `S7773` (1), `S5332` (1), `S5689` (1), `docker:S6471` (1) |
| `contact-service` | 6 | 0 | 1 | 3 | 2 | `S5852` (1), `S9383` (2), `S5122` (1), `S5689` (1), `docker:S6471` (1) |
| `auth-service` | 5 | 0 | 0 | 3 | 2 | `S2245` (1), `S9383` (1), `S5122` (1), `S5689` (1), `docker:S6471` (1) |
| `invoice-service` | 4 | 0 | 0 | 2 | 2 | `S9383` (1), `S5122` (1), `S5689` (1), `docker:S6471` (1) |
| `opportunity-service` | 4 | 0 | 0 | 2 | 2 | `S9383` (1), `S5122` (1), `S5689` (1), `docker:S6471` (1) |
| `product-service` | 4 | 0 | 0 | 2 | 2 | `S9383` (1), `S5122` (1), `S5689` (1), `docker:S6471` (1) |
| `task-service` | 4 | 0 | 0 | 2 | 2 | `S9383` (1), `S5122` (1), `S5689` (1), `docker:S6471` (1) |
| `ticket-service` | 4 | 0 | 0 | 2 | 2 | `S9383` (1), `S5122` (1), `S5689` (1), `docker:S6471` (1) |
| `analytics-service` | 3 | 0 | 0 | 1 | 2 | `S5122` (1), `S5689` (1), `docker:S6471` (1) |
| `document-service` | 3 | 0 | 0 | 1 | 2 | `S5122` (1), `S5689` (1), `docker:S6471` (1) |
| `gateway` | 3 | 0 | 0 | 1 | 2 | `S5122` (1), `S5689` (1), `docker:S6471` (1) |
| `search-service` | 3 | 0 | 0 | 1 | 2 | `S5122` (1), `S5689` (1), `docker:S6471` (1) |
| **Total** | **307** | **2** | **1** | **250** | **54** | — |

---

## 5. Breakdown by Rule & Shared Root Cause

| Rule ID | Count | Severity | Shared Root Cause Category | Scope |
|---|---:|---|---|---|
| `javascript:S6853` | 114 | `MAJOR` | React `<label>` elements lacking explicit `htmlFor`/`id` association or nesting | Client JSX forms & modals |
| `javascript:S9383` | 88 | `MAJOR` | Unhandled / floating Promises (e.g., `useEffect` async calls, event handlers, AMQP/DB init calls) | Client (75) & Backend services (13) |
| `javascript:S6848` | 29 | `MAJOR` | Non-native interactive elements (`<div>`/`<span>` with `onClick` instead of `<button>` or ARIA/keyboard role) | Client UI components & pages |
| `javascript:S7773` | 24 | `MINOR` | Global `parseInt(...)` used instead of ES6 `Number.parseInt(...)` | Client (20), `hr-service` (3), `notification-service` (1) |
| `docker:S6471` | 14 | `MINOR` | `Dockerfile` uses default `root` user in `node` base image without switching to non-root `USER` | All 14 service Dockerfiles |
| `javascript:S5689` | 13 | `MINOR` | Express exposes `X-Powered-By` version header by default | All 13 backend `server.js` files |
| `javascript:S5122` | 13 | `MAJOR` | Permissive CORS configuration (`cors()` without restricted origins) | All 13 backend `server.js` files |
| `javascript:S7767` | 4 | `MAJOR` | Bitwise `| 0` used for integer truncation instead of `Math.trunc(...)` | `apps/client/src/pages/Tasks.jsx` |
| `javascript:S2189` | 2 | `BLOCKER` | In-place `Date.setDate()` mutation on `const curr` not recognized in `while (curr <= end)` | `apps/hr-service/controllers/leaveController.js:122` |
| `javascript:S5332` | 2 | `MINOR` | Cleartext `http://` URL literal in code | `AuthContext.jsx:18`, `emailProvider.js:98` |
| `javascript:S5852` | 1 | `CRITICAL` | Regular expression vulnerable to exponential backtracking (ReDoS) | `apps/contact-service/models/Contact.js:16` |
| `javascript:S2245` | 1 | `MAJOR` | Non-cryptographic `Math.random()` used in auth controller | `apps/auth-service/controllers/authController.js:253` |
| `javascript:S5725` | 1 | `MINOR` | External script/link element missing `integrity` & `crossOrigin="anonymous"` | `apps/client/src/hooks/usePayroll.js:263` |
| `javascript:S9379` | 1 | `MAJOR` | `autoFocus` JSX attribute reducing accessibility | `apps/client/src/pages/Calendar.jsx:569` |
| **Total** | **307** | — | — | **65 distinct files** |

---

## 6. Top Files by Issue Volume

| File | Issues | Dominant Rules |
|---|---:|---|
| `apps/client/src/pages/Calendar.jsx` | 35 | `S6853` (27), `S9383` (5), `S7773` (2), `S9379` (1) |
| `apps/client/src/pages/Invoices.jsx` | 24 | `S7773` (12), `S6853` (6), `S9383` (5), `S6848` (1) |
| `apps/client/src/pages/Tasks.jsx` | 19 | `S6853` (10), `S7767` (4), `S9383` (3), `S6848` (2) |
| `apps/client/src/pages/Attendance.jsx` | 17 | `S9383` (13), `S7773` (3), `S6853` (1) |
| `apps/client/src/pages/Tickets.jsx` | 11 | `S6853` (6), `S9383` (3), `S6848` (2) |
| `apps/client/src/pages/Settings.jsx` | 10 | `S6853` (6), `S6848` (4) |
| `apps/client/src/components/ApplyLeaveModal.jsx` | 10 | `S6853` (9), `S7773` (1) |
| `apps/client/src/context/AuthContext.jsx` | 9 | `S9383` (8), `S5332` (1) |
| `apps/client/src/pages/Opportunities.jsx` | 9 | `S9383` (4), `S6853` (4), `S6848` (1) |
| Remaining 56 files | 163 | See `ISSUE_TRACKER.csv` |

---

## 7. Current Test Infrastructure Observation

Inspection of all `package.json` manifests across `apps/*` and `packages/*` shows **no existing automated unit or integration test suites** in the repository (`client` has `eslint` and `vite build` scripts; backend services have `start` and `dev` scripts). Regression verification for each batch will therefore combine:
1. Targeted runtime/unit verification scripts or test cases created/executed per batch without altering API contracts or schemas.
2. Client `npm run build` / `npm run lint` (for frontend batches).
3. SonarQube re-scan verification via SonarQube MCP after batch implementation.
