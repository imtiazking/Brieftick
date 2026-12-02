# RI operational integration — release readiness (local checkpoint)

**Date:** 2026-12-02  
**Candidate deployed (unchanged):** `d77b2c7` on `candidate-staging.forgeniq.com`  
**Official staging (unchanged):** `dpl_42muYo7EF68TiggQYoX7CQFkd72E`  
**Workspace:** authorised local corrections only — **no Vercel deploy, no GitHub push**

## Executive summary

Local programme work for RI-OPS tranche **2** is **ready for deployment authorisation review**, not marked **fully complete** until **hosted authenticated UAT** confirms counts, dropdown flyouts, and tenant-scoped APIs on candidate.

Locally completed in this checkpoint:

1. **DS-002 form adapter** (`ds-form-select-adapter.js`) — upgrades native selects in forms/dialogs, consultation & watchlist modals, connected panels via `upgradeFormSelects`, regulatory change **publication picker** via `mountCreateChangePublicationDsSelect`.
2. **Obligation trend** — connected monthly aggregation from `tenant-work` obligation `effectiveDate` / `dueDate`; accurate unavailable copy when dates missing (no fabricated series).
3. **RI-OPS-004** — local ignore-command helper + phase85h `FORGENIQ_CANDIDATE_CLI_DEPLOY=1`; dashboard approval still required before `ignoreCommand` on Vercel.
4. **Registers & audits** — evidence under `docs/uat/evidence/ri-ops-integration-audit-2026-12-02/`.

## 1. Dashboard widgets (35)

| Status | Count | Meaning |
| --- | ---: | --- |
| CORRECTED_LOCALLY | 15 | Code fix + local acceptance |
| CONNECTED_UNVERIFIED | 19 | Wired in code; hosted count/visual pending |
| GENUINE_DATA_GAP | 0 | (obligation trend now data-driven or unavailable) |
| LIVE_VERIFIED | 0 | Requires candidate + Clerk session |

Per-widget register: `WIDGET-INTEGRATION-REGISTER.json`, `complete-ri-ops-integration-audit.mjs` output.

**Obligation trend:** `concept1-carousel-data.js` uses `getConnectedCatalogue(getState()).obligations` with `monthBuckets` on `effectiveDate` then `dueDate`. Empty/sparse → `renderConcept1Unavailable` with explicit reason string. (RI-OPS-001: bare `getConnectedCatalogue()` caused connected dashboard `View unavailable`.)

## 2. Eight KPIs (code reconciliation)

Evidence: `concept1-kpi-reconciliation.js` + `apps/platform/lib/ri/services/dashboard.ts` (`changesOpen`, `obligationsActive`, impacts, risks, assurance, etc.).

| KPI | Authoritative backend | Code reconciliation | Hosted count verify |
| --- | --- | --- | --- |
| Publications | Catalogue loader row count | Bar/type sums ≤ catalogue total | **Pending** |
| Changes | `summary.changesOpen` (open change statuses) | Register + `countOpenChanges` | **Pending** |
| Obligations | `summary.obligationsActive` | Matches ACTIVE statuses in service | **Pending** |
| Impacts | `impactsInReview + impactsInProgress` | Dashboard summary fields | **Pending** |
| Risks | `risksOpen` | Dashboard summary | **Pending** |
| Controls | Register + attention scan | `controlsTracked` | **Pending** |
| Assurance | `assuranceOpen` fallback reviews | Dashboard + catalogue | **Pending** |
| Remediation | Open actions register | `countOpenRemediation` | **Pending** |

**Separation:** Code reconciliation ≠ hosted verification. All eight remain **HOSTED_AUTH_PENDING**.

## 3. API routes (66)

Inventory: `API-INTEGRATION-REGISTER.json` (filesystem scan `app/api/ri-lab/**/route.ts`). Consumer scan in design-lab JS completed in audit script; live 401/403 behaviour requires staged session.

## 4. Operational routes (33 documented)

Inventory: `RI-PHASE-C-ROUTE-INVENTORY.md`.  
Functional audit: `OPERATIONAL-ROUTE-AUDIT.json` (structural + link binding counts).

**Locally fixed / verified in code:** consultation & watchlist modals, create-change publication DS-002, register detail links (`#/publication/`, `#/change/`, etc.) present in views.

**Requires hosted auth:** per-route empty/error states with real tenant data, maker-checker actions, triage write paths, Ask RI live backend.

## 5. Dropdown controls (DS-002)

| Control set | Status |
| --- | --- |
| Library / feed / obligations / IA / triage toolbars | CORRECTED (mounted hosts) |
| Consultation modal (3 selects) | CORRECTED (adapter + `setFormSelectValue`) |
| Watchlist modal (scope) | CORRECTED |
| Connected panel `select.ri-select` | CORRECTED (`upgradeFormSelects` on each `bindViewHandlers`) |
| Create change publication | CORRECTED (DS-002 searchable; hidden `data-create-change-publication` preserved) |
| Org picker (`data-ri-select-org`) | CORRECTED (dataset `dsSelectValue`; app apply-org updated) |
| Protected dashboard scenario / calendar flyouts | LIVE_VERIFIED_DESIGN (unchanged) |

Templates may still contain `<select>` markup; runtime replacement is intentional. **Hosted:** verify flyout z-index in modals and scroll/dismiss on candidate.

## 6. Module interlinking

`MODULE-RELATIONSHIP-REGISTER.json` — 15 relationship types with frontend binding counts (publications, changes, obligations, findings, impacts, risks, controls, assurance, remediation, evidence, consultations, watchlists, calendar, notifications, tasks). No new regulatory relationships invented.

## 7. Confirmed defects remediated (this checkpoint)

- DS-002 not applied to form/modal selects → **fixed** (adapter).
- Obligation trend hard unavailable in connected mode → **fixed** (date-driven or honest gap).
- Create-change publication native combobox layering → **migrated to DS-002**.
- RI-OPS-004 duplicate preview risk → **local procedure + env flag** (remote ignoreCommand **approval required**).

## 8. Genuine data gaps

- Obligation trend when **no** `effective_date` / `due_date` on loaded rows (message documents count).
- Evidence coverage widget partially connected (obligation `evidenceIds` completeness tenant-dependent).
- Emerging themes without taxonomy metadata → gap copy (no fabricated themes).

## 9. Local regression tests (executed)

| Test | Result |
| --- | --- |
| `npm run sync:design-lab` | PASS (254 modules) |
| `test:acceptance:design-lab-views-imports` | PASS |
| `test:acceptance:design-lab-adapter-contract` | PASS |
| `build-ri-ops-integration-registers.mjs` | PASS |
| `audit-ri-operational-routes.mjs` | PASS |
| `complete-ri-ops-integration-audit.mjs` | PASS (hostedLiveVerified: 0) |

Not run (hosted): `staging:phase85g-authenticated-design-lab`, per-widget visual UAT, KPI count cross-check against live DB.

## 10. RI-OPS-004 release procedure

See `RI-OPS-004-VERCEL-PREVIEW-PREVENTION.md`.  
**Approval needed:** add `ignoreCommand` to `vercel.json` / Vercel project.

## 11. Release checkpoint files (scoped)

**Design Lab / bundle**

- `design-lab/regulatory-intelligence/js/platform/ds-form-select-adapter.js` (new)
- `design-lab/.../mount-operational-selects.js`
- `design-lab/.../connected-consultations.js`, `connected-watchlists.js`
- `design-lab/.../concept1-carousel-data.js`
- `design-lab/.../app.js`
- `apps/platform/design-lab-bundle/**` (synced)

**Platform / staging**

- `apps/platform/scripts/staging/vercel-ignore-git-deploy.mjs` (new)
- `apps/platform/scripts/staging/phase85h-deploy-staging-platform.mjs` (CLI deploy env)
- `apps/platform/scripts/uat/audit-ri-operational-routes.mjs` (new)
- `apps/platform/scripts/uat/complete-ri-ops-integration-audit.mjs`

**Evidence / docs**

- `docs/uat/evidence/ri-ops-integration-audit-2026-12-02/*`
- `docs/uat/RI-OPS-004-VERCEL-PREVIEW-PREVENTION.md`
- `docs/uat/RI-OPS-RELEASE-READINESS-REPORT.md` (this file)

**Excluded from checkpoint:** credentials, MI, unrelated features, remote Vercel settings.

## 12. Deployment authorisation request

When authorised:

1. Commit checkpoint (user-requested commit only).
2. Single **candidate** deploy via `phase85h` → `forgeniq-platform-staging` with UAT objective: DS-002 modals, obligation trend, KPI counts, 33 routes smoke (Users A/B/C).
3. Enable `ignoreCommand` on staging only if approved (RI-OPS-004).

**Programme status:** **Local tranche complete — hosted verification outstanding.** Do not promote official staging until hosted matrix passes.