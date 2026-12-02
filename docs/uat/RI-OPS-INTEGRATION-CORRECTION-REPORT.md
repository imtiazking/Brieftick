# RI operational integration — consolidated correction report (complete local programme)

**Date:** 2026-12-02  
**Hosted candidate (unchanged by this work):** commit `d77b2c7` · deployment `dpl_FagucKw5uzgYiayLGoooVK6EHdqr` · https://candidate-staging.forgeniq.com  
**Official staging (unchanged):** `dpl_42muYo7EF68TiggQYoX7CQFkd72E`

## Status discipline

| Layer | Meaning in this report |
|--------|-------------------------|
| **Audited** | Code/data path traced; register entry exists |
| **Corrected locally** | Fix in `design-lab` + bundle sync; not on candidate until deploy |
| **Local tests passed** | Automated gates green (see below) |
| **Hosted verification pending** | Requires one consolidated candidate deploy + Users A/B/C smoke |
| **Live verified** | **0** — no hosted re-validation in this programme |
| **Genuine data gap** | Underlying capability absent; UI documents honestly |

## Completion metrics

| Metric | Result |
|--------|--------|
| Dashboard widgets audited | **35 / 35** |
| Widgets corrected locally (this programme) | **14** |
| Widgets genuine data gap | **1** (`slide-obligation-trend` — no connected monthly obligation series) |
| Fixed KPI cards reconciled (evidence) | **8 / 8** |
| `/api/ri-lab` routes audited | **66 / 66** |
| Operational routes reviewed (phase-C inventory + app router) | **33+** (inventory); full per-control pass **hosted pending** |
| Dropdowns inventoried | **9** priority surfaces (+ connected form `ri-select` inventory noted) |
| Dropdowns corrected (DS-002 / layering) | **6** |
| Module relationships verified in code | Journey + primary links **documented** |
| Defects resolved locally | RI-OPS-001, 003 (partial), 006–016 tranche, KPI mapping, DS-002 core ops toolbars |
| Hosted live verified | **0** |

Evidence registers: [`docs/uat/evidence/ri-ops-integration-audit-2026-12-02/`](docs/uat/evidence/ri-ops-integration-audit-2026-12-02/)

Regenerator: `apps/platform/scripts/uat/complete-ri-ops-integration-audit.mjs`

## 1. Dashboard widgets (35/35)

Per-widget classification, API, and data source: **`WIDGET-INTEGRATION-REGISTER.json`**.

**Local corrections (connected mode):**

- **Calendar panel** — `GET /api/ri-lab/calendar`; interactive month/date selection; aligns with `#/calendar`.
- **Emerging themes** — publication types excluded; theme metadata or explicit gap.
- **Watchlist intelligence** — `GET /api/ri-lab/watchlists/matches` on catalogue bootstrap.
- **Compliance deadlines / obligation implementation (hotspots carousel)** — tenant `obligations`, `actions`, `impactAssessments` from catalogue loader.
- **Remediation slides (GRC / risk matrix)** — `cat.actions` instead of empty scenario filter.
- **Obligation–control coverage** — uses loaded `cat.obligations`.
- **Priority actions** — dashboard summary overdue obligations/actions + existing pending approvals.
- **Regulatory Intelligence carousel** — KPI/publication reconciliation evidence in footers.

**Genuine gap (1):** `slide-obligation-trend` in connected mode — dashboard API exposes counts only, not a monthly obligation time series (no fabrication).

**Hosted pending:** All widgets remain **CONNECTED_UNVERIFIED** or **CORRECTED_LOCALLY** until candidate authenticated UAT.

## 2. Eight KPI reconciliations (8/8)

| KPI | Authoritative source | Register / link |
|-----|----------------------|-----------------|
| Publications | `publicationTotal` / in-memory catalogue count | `#/library` |
| Regulatory changes | `dashboard.summary.changesOpen` | `#/changes` |
| Obligations | `dashboard.summary.obligationsActive` | `#/obligations` |
| Impact assessments | `impactsInReview + impactsInProgress` | `#/assessments` |
| Open risks | `dashboard.summary.risksOpen` | `#/risks` |
| Controls | Attention scan on `cat.controls` (fail/ineffective/overdue) | `#/controls` |
| Assurance | Reviews register or `assuranceOpen` | `#/assurance` |
| Open remediation | Open `cat.actions` else API overdue/findings | `#/issues` |

**Publication vs chart discrepancy:** `buildKpiReconciliationEvidence()` and embedded `data-kpi-reconciliation` JSON on the dashboard compute:

- KPI = full catalogue total
- Six-month bar sum = publications with `publication_date` in window only
- Doughnut = top-6 `publication_type` slice (not full catalogue)

Register: **`KPI-RECONCILIATION-REGISTER.json`**

## 3. API audit (66/66)

**`API-INTEGRATION-REGISTER.json`** lists each route, HTTP methods (from `route.ts`), `requireRiContext` permission, and **frontend consumer paths** (static scan of `design-lab/regulatory-intelligence/js`).

No new write/admin endpoints exposed to the operational UI.

## 4. Dropdowns (DS-002)

| Surface | Status |
|---------|--------|
| Publications type (`#/library`) | **CORRECTED_LOCALLY** — DS-002 |
| Regulatory feed priority/regulator | **CORRECTED_LOCALLY** |
| Obligations status/priority | **CORRECTED_LOCALLY** (hosts) |
| Impact assessments owner | **CORRECTED_LOCALLY** (host) |
| Triage page size | **CORRECTED_LOCALLY** |
| Create-change publication picker | **CORRECTED_LOCALLY** — menu `z-index: 9200` |
| Scenario + Regulatory Calendar flyouts | **Protected** (approved) |
| Consultations / Watchlists / connected form modals | **AUDITED** — native `ri-select` in modal forms; DS-002 mount deferred to avoid breaking form `elements.*` bindings without paired refactor |

Shared helper: `mount-operational-selects.js` (invoked from `bindViewHandlers` + triage hydrate).

Register: **`DROPDOWN-REGISTER.json`**

## 5. Operational routes

Inventory baseline: `docs/uat/RI-PHASE-C-ROUTE-INVENTORY.md` (33 hash routes). Full per-control verification (every button/filter/drawer) is **hosted pending**; connected loaders and hydrators audited for triage, work, calendar, watchlists, consultations, registers.

## 6. Module interlinking

**`MODULE-RELATIONSHIP-REGISTER.json`** — Sources → Publications → Changes → Findings → Obligations → Impacts → Risks → Controls → Assurance → Remediation → Evidence; calendar and watchlist match links verified in code.

## 7. Deployment safeguards (RI-OPS-002–005)

| ID | Local change |
|----|----------------|
| RI-OPS-001 | Boot dismiss on view-ready; dashboard smoke waits for KPI row / no boot fallback |
| RI-OPS-002 | Browser smoke waits for Concept 1 dashboard shell |
| RI-OPS-003 | `phase85h` candidate rollback default **`dpl_5wABVaTo5Ezo2LT5FxhEQM1KHaxK`** (not official staging) |
| RI-OPS-004 | Documented: Git push may still spawn Vercel Preview; only `phase85h` aliases candidate — no automatic suppression without Vercel project setting change |
| RI-OPS-005 | Authenticated smoke: dashboard requires 8 KPI cards + no boot fallback |

User C dashboard: **hosted verification pending** on corrected build.

## 8. Local test gates (passed)

- `npm run sync:design-lab`
- `acceptance-design-lab-dashboard-phase2.mjs`
- `acceptance-ri-triage-screens.mjs`
- `local-operational-concept1-smoke.mjs`

## 9. Remaining blockers (require one consolidated deploy)

1. **Hosted authenticated UAT** — Users A/B/C; 35 widgets + 8 KPIs with traceability screenshots.
2. **Consultations / watchlist / connected modal selects** — DS-002 with form field adapter (optional tranche).
3. **RI-OPS-004** — optional Vercel “ignored build step” for feature-branch previews (ops config, not done locally).
4. **Obligation trend widget** — product decision: add read-only time-series API or keep documented gap.

## 10. Proposed consolidated release commit (not created/pushed/deployed)

Bundle includes: dashboard calendar/watchlist wiring, KPI reconciliation, widget connectivity fixes, DS-002 operational toolbars, smoke/deploy safeguards, audit registers.

**Suggested commit message:** `fix(ri-ops): complete operational integration audit — dashboard, KPI, DS-002, registers`

**Deploy (when authorised):** single `FORGENIQ_CANDIDATE_ONLY=1` deploy → `staging-design-lab-authenticated-smoke.mjs` (19/19 including User C dashboard).

## Excluded (unchanged)

No new calendar CRUD, horizon enhancements, paid AI, MI, Clerk, DB migrations, or production promotion.