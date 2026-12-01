# Phase C — Operational RI route inventory (structural)

**Baselines:** Phase A `2d25c70` · Phase B `b53c9d6`  
**Scope:** Design Lab operational RI (`/design-lab/regulatory-intelligence/`)  
**Excluded:** Market Intelligence, marketing site, legacy RI, standalone FC/KYC, approved `#/dashboard`  
**Evidence:** `docs/uat/evidence/phase-c-structural-2026-12-01/`

| Route | Page | Approved template (`data-tpl`) | Structural markers | Status |
| --- | --- | --- | --- | --- |
| `#/dashboard` | Dashboard | Command Centre (protected) | `data-dash-concept=1`; no `data-ri-ops-ds` | **Protected — unchanged** |
| `#/library` | Publications | `intelligence-library` | page head, pub grid, filter chips | Structural migrated |
| `#/feed` | Regulatory Feed | `intelligence-library` | page head, pub grid, summary | Structural migrated |
| `#/horizon` | Horizon Overview | `intelligence-library` | page head, summary, workspace | Structural migrated |
| `#/landscape` | Regulatory Landscape | `intelligence-library` | page head, summary, workspace | Structural migrated |
| `#/calendar` | Regulatory Calendar | `calendar-workspace` | page head, segments, event list | Structural migrated |
| `#/horizon/consultations` | Consultation Tracker | `enterprise-register` | summary, dual-pane, table | Structural migrated |
| `#/horizon/watchlists` | Watchlists | `enterprise-register` | summary, dual-pane, table | Structural migrated |
| `#/changes` | Regulatory Changes | `enterprise-register` | summary, dual-pane, table | Structural migrated |
| `#/obligations` | Obligations | `enterprise-register` | summary, dual-pane, table | Structural migrated |
| `#/risks` | Risks | `enterprise-register` | summary, dual-pane, table | Structural migrated |
| `#/controls` | Controls | `enterprise-register` | summary, dual-pane, table | Structural migrated |
| `#/policies` | Policies | `enterprise-register` | summary, dual-pane, table | Structural migrated |
| `#/issues` | Issues & Actions | `enterprise-register` | summary, dual-pane, table | Structural migrated |
| `#/evidence` | Evidence | `enterprise-register` | summary, dual-pane, table | Structural migrated |
| `#/my-tasks` / `#/work` | My Tasks | `enterprise-register` | summary, dual-pane, table | Structural migrated |
| `#/notifications` | Attention Centre | `enterprise-register` | summary, dual-pane, table | Structural migrated |
| `#/audit` | Audit Trail | `enterprise-register` | summary, dual-pane, table | Structural migrated |
| `#/triage/*` (seven views) | Findings & Triage | `review-workspace` | summary, dual-pane, review controls | Structural migrated |
| `#/intake` | Regulatory Intake | `review-workspace` | summary, dual-pane, filters | Structural migrated |
| `#/assessments` | Impact Assessments | `workflow-workspace` | stages, summary, dual-pane | Structural migrated |
| `#/assurance` | Regulatory Assurance | `workflow-workspace` | stages, summary, dual-pane | Structural migrated |
| `#/ask-ri` | Ask RI | `ai-workspace` | chat workspace, evidence panel | Structural migrated |
| `#/admin/organisation` | Organisation Settings | `administration-workspace` | settings grid, selects | Structural migrated |
| `#/admin` | Administration | `administration-workspace` | settings panels | Structural migrated |
| `#/admin/sources` | Regulatory Sources | `administration-workspace` | settings panels, tables | Structural migrated |
| `#/admin/classification-policy` | Classification Policy | `administration-workspace` | settings panels | Structural migrated |
| `#/admin/health` | Platform health | `administration-workspace` | settings panels | Structural migrated |
| `#/admin/readiness` | Readiness | Administration pattern | page chrome | Structural / admin panels |
| `#/reports` | Reports & Audit | `administration-workspace` | settings panels | Structural migrated |
| `#/ingestion` | Ingestion Monitor | `administration-workspace` | settings panels, tables | Structural migrated |
| `#/ai-operations*` | AI Operations | Administration / AI chrome | ops DS on; no model config change | Migrated chrome |
| `#/publication/*` etc. | Record details | Parent template + entity hero | Existing tabs/actions preserved | Functionality preserved |
| Market Intelligence | — | Excluded | No Phase C edits | **Unchanged** |

**Notes**

- Presentation entry: `http://localhost:3000/design-lab/regulatory-intelligence/presentation.html`
- Templates source of truth: `http://localhost:3000/design-lab/regulatory-intelligence/design-system/templates/`
- Shared primitives: `js/design-system/ops-layouts.js`
- Connected operational mode retains tenant isolation, maker-checker and existing APIs; no demonstration rows are injected into connected catalogues.
