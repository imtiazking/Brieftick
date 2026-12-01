# Approval Gate C — RI-wide operational design migration

**Date:** 2026-12-01  
**Baselines frozen:** Phase A components `2d25c70` · Phase B templates `b53c9d6`  
**Scope:** Design Lab operational RI visual migration (DS-001–016)  
**Deploy:** None (local only; no Vercel; no GitHub push)

## Working localhost URL

http://localhost:3000/design-lab/regulatory-intelligence/

Presentation mode recommended for local fixture review (`Admin → Platform` or `localStorage forgeniq-ri-presentation-mode=1`). Connected staging mode remains available when signed in against live APIs.

## Implementation summary

| Mechanism | Detail |
| --- | --- |
| Ops bridge | `html[data-ri-ops-ds="1"]` set in `renderShell` when **not** Concept 1 dashboard |
| CSS | `ri-design-system.css` + new `ri-ops-migration.css` (Liquid Glass remap) |
| Shared JS | `linkRecord`, attention titles, cite links → DS-016 classes |
| Registers / feed / library | Title anchors use `ri-link-title` |
| Dashboard | `data-ri-ops-ds` removed on `#/dashboard`; Concept 1 chrome untouched |
| Market Intelligence | No files under `design-lab/market-intel` modified |

## Route inventory

See `docs/uat/RI-PHASE-C-ROUTE-INVENTORY.md` (complete authorised operational set).

## Page-by-page migration status (local)

| Area | Routes | Status |
| --- | --- | --- |
| Dashboard (protected) | `#/dashboard` | **Unchanged** — `data-ri-ops-ds` absent; 8 KPI cards; Concept 1 |
| Horizon Scanning | `#/horizon`, `#/feed`, `#/calendar`, `#/horizon/consultations`, `#/horizon/watchlists`, `#/landscape` | Migrated |
| Regulatory Intelligence | `#/library`, `#/publication/*`, `#/changes`, `#/change/*` | Migrated |
| Findings & Triage | `#/triage/*`, `#/intake*` | Migrated |
| Risk & Controls | `#/risks`, `#/controls`, `#/policies` (+ detail) | Migrated |
| Assurance & Remediation | `#/assurance`, `#/issues`, `#/evidence` | Migrated |
| Work & Notifications | `#/my-tasks`, `#/work`, `#/notifications` | Migrated |
| Reviews & Approvals | `#/approval/:id` (step detail) | Visual shell migrated; bare `#/approval` remains pre-existing detail-without-id behaviour |
| Reports | `#/reports` (+ board / risk-controls) | Migrated |
| Ask RI | `#/ask-ri` | Migrated |
| RI Administration | `#/admin/*`, `#/ingestion*`, `#/ai-operations*` | Migrated |
| Organisation selection | Admin / platform org context controls | Migrated (control chrome) |
| Market Intelligence | `design-lab/market-intel` | **Unchanged** |
| Concept previews | `#/dashboard-concepts/*` | Not redesign targets; ops DS off on Concept 1 preview route |

## Component adoption (DS-001–016)

| Component family | Adoption |
| --- | --- |
| Search / text / date / select | Liquid Glass inputs via ops CSS on `.ri-main` / toolbars / forms |
| Buttons | Primary gold / ghost glass treatments |
| Tables / registers | Glass table wrap, header/row hover, premium title links |
| Filters / chips | Active gold highlight retained (WDG-017 aligned) |
| Tabs | Active gold underline |
| Panels / cards / feed | 28px blur / 150% saturate glass |
| Modals / drawers | Glass dialog / drawer surfaces |
| Empty / loading | Dashed glass empty; skeleton gradient |
| Status / badges | Glass-edge badges; status pills |
| Hyperlinks (DS-016) | `ri-link-title`, `ri-link-inline`, cite links; turquoise defaults suppressed on ops pages |
| Showcase primitives | Phase A `ri-ds-*` remain available; ops pages adopt via token remap + shared link helpers |

## Local acceptance tests

| Check | Result |
| --- | --- |
| Ops CSS linked in `index.html` | PASS |
| `data-ri-ops-ds=1` on operational routes | PASS (sampled ≥30 routes) |
| `data-ri-ops-ds` absent on `#/dashboard` | PASS |
| Concept 1 attribute `data-dash-concept=1` on dashboard | PASS |
| Input glass (not white browser default) | PASS (`rgba(255,255,255,0.06)`, radius 10px) |
| Panel blur 28px / saturate 1.5 | PASS on feed/panels/table wraps |
| Feed / library / changes title links | PASS |
| Publication detail tabs preserved | PASS (7 tabs on sample publication) |
| MI `design-lab/market-intel` load | PASS; zero Phase C references |
| Functionality preserved (routes, filters, actions present) | PASS (visual migration only) |
| No Vercel deploy / no push | PASS (local programme) |

## Outstanding defects / limitations

1. **Connected staging without session:** operational pages show backend-unavailable gates (pre-existing). Design review of connected chrome needs hosted/auth session.
2. **`#/approval` without id:** pre-existing “Record not found” (router maps to approval **step** view). Sidebar still links `#/approval`; not introduced by Phase C.
3. **Hidden boot fatal node** remains in DOM on some loads (`FORGENIQ is temporarily unable to load`) but is not visible (`display` hidden) — pre-existing; not caused by ops CSS.
4. **Dashboard presentation fixtures:** Concept 1 continues to hide demo KPIs without authorised tenant data (by design); visual chrome verified locally without ops DS.
5. **Hosted visual parity** of the full migrated shell requires an authorised consolidated staging release (not requested).

## Confirmations

- Approved Concept 1 dashboard remains visually/functionally out of redesign scope; ops DS does not apply there.
- Market Intelligence remains unchanged.
- No Vercel deployments were created for Phase C.
- No GitHub pushes were performed for Phase C.
- No paid AI calls were made for this migration.

## Local Git

- Phase C: `5ab4954` (`feat(ri): Phase C ops Liquid Glass migration for Gate C review`)
- Frozen baselines: Phase A `2d25c70` · Phase B `b53c9d6`
