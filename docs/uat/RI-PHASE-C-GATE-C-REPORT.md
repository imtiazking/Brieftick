# Approval Gate C — Phase C structural design migration

**Date:** 2026-12-01  
**Baselines frozen:** Phase A components `2d25c70` · Phase B templates `b53c9d6`  
**Scope:** Structural operational RI page migration to approved Phase B templates (not CSS-only)  
**Deploy:** None (local only; no Vercel; no GitHub push)

## Working local application URL

- Presentation (recommended for structural review):  
  http://localhost:3000/design-lab/regulatory-intelligence/presentation.html
- App root:  
  http://localhost:3000/design-lab/regulatory-intelligence/
- Approved templates (source of truth):  
  http://localhost:3000/design-lab/regulatory-intelligence/design-system/templates/

## Implementation summary

| Mechanism | Detail |
| --- | --- |
| Structural primitives | `js/design-system/ops-layouts.js` — page head, summary cards, search/toolbar, filter chips, pub cards/grid, table shell, dual-pane workspace, stages, settings grid, chat workspace, enterprise/admin/intelligence/workflow/review page shells |
| Template markers | Operational pages set `data-tpl` to the approved template family |
| Ops bridge | `html[data-ri-ops-ds="1"]` on non–Concept 1 routes; Liquid Glass via `ri-ops-migration.css` |
| Presentation | `presentation.html` + `?mode=presentation` preserve labelled demonstration content |
| Dashboard | Concept 1 never receives `data-ri-ops-ds`; header/sidebar/widgets/KPIs untouched |
| Market Intelligence | No Phase C file changes under `design-lab/market-intel` |

## Side-by-side screenshots

Evidence folder: `docs/uat/evidence/phase-c-structural-2026-12-01/`

| Approved template | Operational page |
| --- | --- |
| `tpl-publications.png` | `ops-publications.png` |
| `tpl-obligations.png` | `ops-obligations.png` |

Local probe (Presentation mode) confirmed matching `data-tpl` families for all seven reference templates and extended inventory routes.

## Page-by-page structural migration status

See `docs/uat/RI-PHASE-C-ROUTE-INVENTORY.md`.

| Template family | Representative + extensions | Structural status |
| --- | --- | --- |
| Intelligence Library | Publications, Feed, Horizon, Landscape | PASS — cards/overview shells |
| Enterprise Register | Obligations, Changes, Risks, Controls, Policies, Issues, Evidence, Tasks, Notifications, Consultations, Watchlists, Audit | PASS — summary + dual-pane + table |
| Review Workspace | AI Findings + seven triage views, Intake | PASS — dual-pane review |
| Workflow Workspace | Impact Assessments, Assurance | PASS — stages + dual-pane |
| Calendar Workspace | Regulatory Calendar | PASS |
| AI Workspace | Ask RI | PASS — conversation + evidence (no model/config change) |
| Administration Workspace | Organisation, Admin, Sources, Health, Reports, Ingestion, Classification Policy | PASS — settings panels |
| Command Centre | Dashboard | **Unchanged / protected** |

## Functionality preservation

| Check | Result |
| --- | --- |
| Publication detail tabs / lineage / actions | Preserved (detail routes unchanged in purpose) |
| Triage maker-checker / verification controls | Preserved in `connected-triage.js` review workspace |
| Obligation / register open + quick view | Preserved |
| Ask RI reasoning / retrieval / model config | Not modified |
| Auth / tenant isolation / connected gates | Preserved |
| No demo data injected into connected catalogues | PASS — demo rows only when presentation / non-connected |
| Dashboard 8 KPIs / masonry / widgets / header / sidebar | Unchanged |
| Market Intelligence | Unchanged |

## Local acceptance tests

| Check | Result |
| --- | --- |
| Syntax check on migrated modules | PASS (`node --check`) |
| `data-tpl` present on sampled inventory routes | PASS |
| `#/dashboard` → `ops=null`, `concept=1` | PASS |
| Publications card grid vs template | PASS (structural parity) |
| Obligations dual-pane vs template | PASS (structural parity) |
| Presentation entry loads labelled demo content | PASS |
| No Vercel deploy / no push | PASS |

## Outstanding limitations

1. Connected staging without session still shows backend-unavailable gates (pre-existing).
2. Some connected-only admin/ops shells wrap existing connected tables rather than duplicating every demo interaction control.
3. Detail sub-routes keep entity-hero chrome; list/register shells carry the primary Phase B structural pattern.
4. Hosted visual parity requires a later authorised staging deploy (not requested).
5. `#/approval` without id retains pre-existing detail-without-id behaviour.

## Confirmations

- Approved Concept 1 dashboard remains unchanged.
- Market Intelligence remains unchanged.
- Approved DS-001–016 and Phase B templates were not redesigned.
- No Vercel deployments, alias changes, GitHub pushes, or paid AI calls for this Gate C structural pass.

## Local Git

- Structural Gate C: `22a90e1` (`feat(ri): Phase C structural template migration for Gate C`)
- Prior CSS Gate C: `5ab4954`
- Presentation access restore: `50d527d`
- Frozen baselines: Phase A `2d25c70` · Phase B `b53c9d6`
- **No push**
