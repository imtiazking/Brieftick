# Phase C — Operational RI route inventory

**Baselines:** Phase A `2d25c70` · Phase B `b53c9d6`  
**Scope:** Design Lab operational RI (`/design-lab/regulatory-intelligence/`)  
**Excluded:** Market Intelligence, marketing site, legacy RI, standalone FC/KYC, approved `#/dashboard`

| Route | Page | Template | Shared DS | Permissions / notes | Status |
| --- | --- | --- | --- | --- | --- |
| `#/dashboard` | Dashboard | Command Centre (protected) | None (frozen) | Concept 1 chrome | **Protected — unchanged** |
| `#/ask-ri` | Ask RI | AI Workspace | Search, chat, links, empty | Ask RI entitlements; no paid AI for design | Migrated |
| `#/horizon` | Horizon Overview | Intelligence / workspaces | Panels, links, filters | Connected catalogue | Migrated |
| `#/feed` | Regulatory Feed | Intelligence Library pattern | Cards, search, badges | Feed API | Migrated |
| `#/calendar` | Regulatory Calendar | Calendar Workspace | Date, filters, list/month | Calendar API; no invented events | Migrated |
| `#/horizon/consultations` | Consultation Tracker | Library / register | Filters, links | Horizon hash route | Migrated |
| `#/horizon/watchlists` | Watchlists | Register | Tables, filters | Horizon hash route | Migrated |
| `#/landscape` | Regulatory Landscape | Library / graph panels | Cards, links | Landscape data | Migrated |
| `#/library` | Publications | Intelligence Library | Search, filters, cards, drawer patterns | Publication tabs preserved | Migrated |
| `#/publication/*` | Publication detail | Library detail | Tabs, links, forms | Full tab set preserved | Migrated |
| `#/changes` / `#/change/*` | Regulatory Changes | Enterprise Register | Table, filters, badges | Change workflow | Migrated |
| `#/triage/all` | All Findings | Review Workspace | Filter chips, table | WDG-016/017 | Migrated |
| `#/triage/ai-findings` | AI Findings | Review Workspace | Filter chips, review | Maker-checker | Migrated |
| `#/triage/verified-obligations` | Verified Obligations | Review Workspace | Filters | Classification preserved | Migrated |
| `#/triage/non-obligations` | Non-Obligations | Review Workspace | Filters | | Migrated |
| `#/triage/rejected` | Rejected Findings | Review Workspace | Filters | | Migrated |
| `#/triage/exceptions` | Exceptions | Review Workspace | Filters | | Migrated |
| `#/triage/not-applicable` | Not Applicable | Review Workspace | Filters | | Migrated |
| `#/obligations` / `#/obligation/*` | Obligations | Enterprise Register | Table, detail | | Migrated |
| `#/assessments` / `#/assessment/*` | Impact Assessments | Workflow Workspace | Stages, forms | Maker-checker | Migrated |
| `#/risks` / `#/risk/*` | Risks | Enterprise Register | Table, badges | R&C within RI | Migrated |
| `#/controls` / `#/control/*` | Controls | Enterprise Register | Table, badges | | Migrated |
| `#/policies` / `#/policy/*` | Policies | Enterprise Register | Table | | Migrated |
| `#/assurance` | Assurance | Workflow / register | Tables, panels | | Migrated |
| `#/issues` | Issues & Remediation | Register / workflow | Tables, actions | | Migrated |
| `#/evidence` / `#/evidence/*` | Evidence | Register / detail | Links, panels | | Migrated |
| `#/my-tasks` / `#/work` | My Tasks | Work | Tables, filters | | Migrated |
| `#/approval/:id` | Reviews & Approvals (step) | Workflow | Forms, actions | Bare `#/approval` is pre-existing detail-without-id | Migrated (step chrome) |
| `#/notifications` | Attention / Notifications | Work | Lists, links | | Migrated |
| `#/reports` (+ board / risk-controls) | Reports | Admin / register | Panels, tables | | Migrated |
| `#/admin/organisation` | Organisation | Administration | Forms, selects | Org permissions | Migrated |
| `#/admin/sources` | Regulatory Sources | Administration | Tables, forms | | Migrated |
| `#/admin/classification-policy` | Classification Policy | Administration | Forms | Policy semantics unchanged | Migrated |
| `#/admin/health` | Health | Administration | Status | | Migrated |
| `#/admin/qa` | Quality Assurance | Administration | Tables | | Migrated |
| `#/admin/readiness` | Readiness | Administration | Status | | Migrated |
| `#/admin` / platform | Platform Overview | Administration | Panels | | Migrated |
| `#/ingestion*` | Ingestion Operations | Administration / ops | Tables, status | Ops tools | Migrated |
| `#/ai-operations*` / AI governance | AI Operations | Administration / AI | Tables, panels | No unpaid AI expansion | Migrated |
| Org selector / lab org context | Organisation selection | Administration | Selectors | Tenant isolation | Migrated |
| `#/intake*` | Intake | Review / library | Tables, actions | Legacy intake still present | Migrated |
| `#/legislation*` `#/tpr*` `#/basel*` | Specialist corpora | Library / detail | Links, panels | Within RI scope | Migrated |
| `#/dashboard-concepts/*` | Concept previews | N/A | Excluded from redesign | Design history only | Unchanged (not operational migration target) |

**Component adoption:** Operational pages receive approved Liquid Glass + DS control/link treatments via `html[data-ri-ops-ds="1"]` scoped CSS and shared `components.js` updates. Dashboard Concept 1 never sets `data-ri-ops-ds`.
