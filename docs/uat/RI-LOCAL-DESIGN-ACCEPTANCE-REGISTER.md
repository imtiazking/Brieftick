# RI local design — formal acceptance register

**Status:** Formally approved (local presentation / Design Lab review)  
**Approval date:** 1 December 2026 (dashboard / calendar baseline); **2 December 2026** (RI-DS-029 presentation Scenario dropdown)  
**Approver:** Product owner (manual review on port 3001)

## Approved scope (design & presentation only)

The following were reviewed and **approved** in the stable local review environment (`npm run dev:stable`, port **3001**). This register does **not** approve backend behaviour, authenticated operational data, security testing, staging promotion, or production release readiness.

| Area | Approval |
| --- | --- |
| Premium Liquid Glass design system (DS-001–DS-016; DS-002 calendar selects) | Approved |
| Operational Concept 1 dashboard appearance | Approved |
| Eight fixed KPI cards | Approved |
| Widget Library and dashboard customisation | Approved |
| Masonry layout and widget positioning | Approved |
| Sidebar positioning and bottom-gap correction | Approved |
| Customise Dashboard open/close toggle | Approved |
| Widget Library heading alignment | Approved |
| Regulatory Calendar page appearance | Approved |
| Unrestricted manual date selection | Approved |
| Calendar hover previews and information popovers | Approved |
| Calendar popover readability | Approved |
| Month, Year and List views | Approved |
| Navigation across all 12 months; year navigation | Approved |
| Complete 36-regulator catalogue integration | Approved |
| Jurisdiction filtering | Approved |
| Searchable regulator dropdown | Approved |
| All five premium calendar dropdowns (layering, readability, selection) | Approved |
| Stable local review workflow (PERF-006, port 3001) | Approved |
| **RI-DS-029** — Presentation header Scenario dropdown (DS-002 fixed flyout, 11px compact options, four scenarios; Financial Crime demo track excluded from picker and “All Scenarios”) | **Approved 2 Dec 2026** |

## Baseline (local Git)

| Item | Value |
| --- | --- |
| Tag | `ri-local-design-approved-2026-12-01` |
| Commit | `5218a08` (`Formal local RI design approval baseline (2026-12-01).`) |
| Supplementary checkpoint (RI-DS-029 Scenario only) | Tag `ri-scenario-ds029-approved-2026-12-01` — see table below after commit |
| Prior concept dashboard tag | `ri-concept1-design-approved-2026-12-01` @ `180bcd9` |

### RI-DS-029 — closed

| Item | Detail |
| --- | --- |
| Work item | Presentation chrome Scenario control — native select replaced with DS-002; portaled glass panel; 11px / 26px rows; options: All Scenarios, Consumer Duty, Operational Resilience, Third-Party Risk / Outsourcing |
| Evidence | Browser verification on port **3001** (`mode=presentation`); computed option **11px** / weight **400** |
| Status | **Closed** — product owner approved **2 December 2026** |
| Original dashboard/calendar baseline | **Unchanged** — remains `5218a08` / `ri-local-design-approved-2026-12-01` |

## Preserved evidence (unchanged by this register)

| Evidence | Path |
| --- | --- |
| Dashboard customisation UAT | `docs/uat/evidence/dashboard-phase2-concept1-customize-2026-11-30/` |
| Sidebar phase 1 | `docs/uat/evidence/sidebar-redesign-phase1-2026-11-28/` |
| Nav modes | `docs/uat/evidence/design-lab-nav-modes-2026-11-27/` |
| Operational dashboard capture | `docs/uat/evidence/operational-concept1-dashboard-2026-12-01/` |
| Execution narrative | `docs/uat/EXECUTION-LOG.md` |
| PERF-006 / review workflow | `docs/uat/LOCAL-DEV-STABILITY.md`, `docs/uat/LOCAL-DEV-REVIEW-WORKFLOW.md` |

## Explicitly not approved by this register

- Hosted staging or production behaviour  
- Authenticated tenant operational verification  
- Security or penetration testing sign-off  
- Market Intelligence module changes  
- Release / promotion readiness  

## Regression protection

Before altering approved dashboard or calendar presentation UI, compare against tag **`ri-local-design-approved-2026-12-01`** and re-run bounded review checks on port 3001:

```bash
cd apps/platform
npm run dev:health:review
node ./scripts/local-dev/review-acceptance-ri-ds.mjs
```

Detail: `docs/uat/RI-LOCAL-DESIGN-BASELINE.md`.