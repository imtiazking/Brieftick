# Design Lab functional parity register

**Baseline backend:** Pre-redesign checkpoints (`9241298`, `314af19`, `dc7833a`, `dpl_6isCeKa…`, Tranche G 27 Nov 2026) — see [`PRE-REDESIGN-FUNCTIONAL-RECONCILIATION-REGISTER.md`](PRE-REDESIGN-FUNCTIONAL-RECONCILIATION-REGISTER.md).  
**Design integration:** Concept 1 + Liquid Glass Design Lab (`design-lab/regulatory-intelligence/`), closeout **`69b773c`**.  
**Excluded from this release:** Manual calendar product **`b68e70d`** (UI gated off; derived calendar only).  
**Machine-readable:** [`evidence/design-lab-parity-2026-12-02/PARITY-MATRIX.json`](evidence/design-lab-parity-2026-12-02/PARITY-MATRIX.json)  
**Captured:** 2026-12-02 — evidence reconciliation only; **no** backend UAT re-run.

### Status legend

| Code | Meaning |
|------|---------|
| **ACCESSIBLE** | Route + connected adapter calls existing API; parity with historical capability |
| **ACCESSIBLE_DATA_GAP** | Wired; empty or limited rows are honest tenant/corpus gaps |
| **PARTIAL_UI** | Read path accessible; some write/admin paths use native selects or hosted-pending verification |
| **NOT_IN_NAV** | API + detail bindings exist; discoverability via deep link / record hop only |
| **EXCLUDED_RELEASE** | Held out of design-only release (not a missing backend) |
| **CORRECTED** | Local fix in design tranche (`69b773c` or integration programme) |

### Release readiness (design-only integration)

| Criterion | Verdict |
|-----------|---------|
| Pre-redesign RI backend reused | **Yes** — no replacement APIs in this programme |
| Applicable capabilities exposed in new chrome | **Yes** — 33/33 operational routes + record detail hops (Dec ops acceptance) |
| Missing frontend connections (P0) | **None identified** — parity gaps are data/corpus or held scope |
| Closeout **`69b773c`** included | **Yes** — CUST-001, DS-002 rAF mount |
| **`b68e70d` excluded** | **Yes** — `isManualCalendarUiEnabled()` default false |
| Hosted verification | **Pending** — one consolidated candidate deploy (policy); not a code blocker |
| **Overall** | **READY** for authorised **design integration** deploy batch (`69b773c` ± prior ops fixes); not ready to ship manual calendar or DB migration |

---

## 1. Platform foundation

| Capability | Original implementation | API | Historical UAT | Original UI | New Design Lab UI | In new design? | Binding gap? |
|------------|-------------------------|-----|----------------|-------------|-------------------|----------------|--------------|
| Authentication | Clerk middleware + session | Clerk / cookies | Auth smoke 19/19+ | `/sign-in`, `/ri/*` | Auto-connect bootstrap `lab-bootstrap-coordinator.js` | **ACCESSIBLE** | None |
| Organisation / tenant | `organisations`, memberships, RLS | `GET /api/ri-lab/bootstrap` | Tranche G smoke | Org picker Next | `#/admin/organisation`, bootstrap banners | **ACCESSIBLE** | None |
| Permissions | `requireRiContext`, role matrix | Per-route caps | Lifecycle + governance CI | Role-gated actions | `connected-route-guard.js`, write gates | **ACCESSIBLE** | None |
| Maker-checker | RPC + `governance/pending` | `GET/POST /api/ri-lab/governance/*` | PS26/1 15/15; assurance 18/18 | Design Lab panels | `#/approval`, `connected-governance-*` | **ACCESSIBLE** | None |
| Audit ledger | `workflow_events` | `GET /api/ri-lab/workflow-events` | Lifecycle browser 25 Nov | Entity audit tabs | `#/audit`, `connected-entity-audit.js`, detail panels | **ACCESSIBLE** | None |

---

## 2. Horizon scanning & catalogue

| Capability | Original implementation | API | Historical UAT | Original UI | New Design Lab UI | In new design? | Binding gap? |
|------------|-------------------------|-----|----------------|-------------|-------------------|----------------|--------------|
| Regulatory catalogue | `regulatory_publications` + lab loaders | `GET /api/ri-lab/publications`, `catalogue/summary` | Tranche G 322 count; smoke | Publications register | `#/library`, `connected-catalogue.js` | **ACCESSIBLE** | None |
| Regulatory feed | Publication stream filters | Same catalogue + feed view | Nav 32/32 | Feed page | `#/feed` | **ACCESSIBLE** | None |
| Horizon overview | Connector status + summary | Ingest + catalogue APIs | TRANCHE-G connector matrix | Horizon workspace | `#/horizon` | **ACCESSIBLE** | None |
| Regulatory landscape | Reference regulators + search | `GET /api/ri-lab/landscape/*` | Phase C structural | Landscape map | `#/landscape`, `connected-landscape.js` | **ACCESSIBLE** | Presentation seed vs 36 refs (connected uses API) |
| Ingestion monitor | Internal scheduler ticks | `GET /api/ri-lab/ingestion/*` (ops) | ENG-CRON-001 evidenced | Ops pages | `#/ingestion` | **ACCESSIBLE** | Admin role |
| Regulatory sources admin | Connector config | `GET/PATCH /api/ri-lab/admin/sources` | Connector activation report | Admin | `#/admin/sources` | **ACCESSIBLE** | None |

---

## 3. Publications → applicability → AI triage

| Capability | Original implementation | API | Historical UAT | Original UI | New Design Lab UI | In new design? | Binding gap? |
|------------|-------------------------|-----|----------------|-------------|-------------------|----------------|--------------|
| Publication detail | Lab publication service | `GET /api/ri-lab/publications/:id` | PS26/1 stage 1 | `#/publication/:id` | Same hash + `connected-publication-ai-panels.js` | **ACCESSIBLE** | None |
| Regulatory intake queue | Intake triage | Publications + intake patch | Hosted intake scripts | `#/intake` | `#/intake`, `connected-intake-writes.js` | **NOT_IN_NAV** | Not in sidebar; quick link + publication hop |
| AI analysis runs | Run orchestration | `GET/POST /api/ri-lab/ai-analysis-runs` | FCA pilot 11/11 | `#/ai-analysis/:id` | Same + triage cards | **ACCESSIBLE** | None |
| Findings triage (7 queues) | `lab-triage` | `GET /api/ri-lab/triage` | Nav + triage smoke 7/7 | Triage routes | `#/triage/*`, `connected-triage.js` | **ACCESSIBLE** | None |
| Finding review / reassess | Finding writes | `POST …/findings/:id/reassess` | Governance acceptance | Finding modals | Detail + `connected-finding-writes.js` | **ACCESSIBLE** | None |
| Applicability | Applicability patch | `PATCH /api/ri-lab/applicability/:id` | PS26/1 workflow | Publication applicability tab | `#/publication/:id/applicability` | **ACCESSIBLE** | None |
| Classification policy | Policy admin | `GET/POST …/classification-policy` | Classification safeguards CI | Admin policy | `#/admin/classification-policy` | **ACCESSIBLE** | None |

---

## 4. Five-stage compliance lifecycle

| Stage | Original implementation | API | Historical UAT | Original UI | New Design Lab UI | In new design? | Binding gap? |
|-------|-------------------------|-----|----------------|-------------|-------------------|----------------|--------------|
| **1 — Obligations** | Obligations service + RPC approve | `GET/POST/PATCH /api/ri-lab/obligations` | PS26/1 + lifecycle | Obligations register / detail | `#/obligations`, `#/obligation/:id`, `connected-obligation-panels.js` | **ACCESSIBLE** | **CORRECTED** DS-002 mount (`69b773c`) |
| **2 — Impact** | Impact assessments | `GET/POST/PATCH …/impact-assessments` | Stages 2 hosted | Assessments workspace | `#/assessments`, `#/assessment/:id`, `connected-impact-panels.js` | **ACCESSIBLE** | **CORRECTED** owner DS-002 |
| **3 — Risks** | Risks + SOD | `GET/POST/PATCH /api/ri-lab/risks` | S3 browser UAT | Risk register | `#/risks`, `#/risk/:id`, `connected-risk-control-panels.js` | **ACCESSIBLE** | None |
| **4 — Controls** | Controls service | `GET/POST/PATCH /api/ri-lab/controls` | S4 hosted | Control register | `#/controls`, `#/control/:id` | **ACCESSIBLE** | None |
| **5 — Assurance** | Assurance + evidence bind | `GET/POST/PATCH …/assurance-reviews`, evidence | `9241298` close; 18/18 governance | Assurance workspace | `#/assurance`, `#/assurance/:id`, `connected-assurance-writes.js` | **ACCESSIBLE** | None |
| **Remediation / actions** | Actions register | `GET/POST/PATCH /api/ri-lab/actions` | Lifecycle remediation IDs | Issues register | `#/issues`, `#/action/:id`, `connected-action-panels.js` | **ACCESSIBLE** | None |
| **Evidence** | Evidence upload + bind | `GET/POST …/evidence` | RI-EVIDENCE-UPLOAD-SAFETY 23 | Evidence register | `#/evidence`, `#/evidence/:id`, `connected-evidence-panels.js` | **ACCESSIBLE** | None |
| **Policies** | Policy register | `GET/POST/PATCH /api/ri-lab/policies` | Register UAT | Policies | `#/policies`, `#/policy/:id` | **ACCESSIBLE** | None |
| **Regulatory changes** | Change workflow | `GET/POST/PATCH /api/ri-lab/changes` | PS26/1 stages | Changes register | `#/changes`, `#/change/:id`, `connected-change-workflow.js` | **ACCESSIBLE** | None |
| **Lifecycle panel** | Compliance lifecycle RPC | Commands / lifecycle close | 25 Nov `COMPLIANCE_LIFECYCLE_CLOSED` | Obligation detail panel | `connected-compliance-lifecycle-panel.js` | **ACCESSIBLE** | None |

---

## 5. Work, governance, notifications

| Capability | Original implementation | API | Historical UAT | Original UI | New Design Lab UI | In new design? | Binding gap? |
|------------|-------------------------|-----|----------------|-------------|-------------------|----------------|--------------|
| My Tasks | Aggregated task inbox | `GET /api/ri-lab/my-tasks` | Smoke my-tasks 200 | Work queue | `#/my-tasks`, `connected-my-tasks.js` | **ACCESSIBLE** | None |
| Reviews & approvals | Pending governance | `GET /api/ri-lab/governance/pending` | Maker-checker UAT | Approvals | `#/approval`, `connected-governance-pending-panels.js` | **ACCESSIBLE** | None |
| Attention Centre | Tenant notifications | `GET /api/ri-lab/notifications` | Notifications acceptance scripts | `#/notifications` | `#/notifications`, `connected-notifications.js` | **ACCESSIBLE** | External delivery still disabled (backend policy) |
| Notifications sub-view | Inbox filter | Same API + hash normalisation | Sidebar 32/32 (post-fix `#/notifications/inbox` → `notifications/inbox` in `app.js`) | `#inbox` hash | Work nav → Notifications | **ACCESSIBLE** | **CORRECTED** hash rewrite in `app.js` |
| Dashboard KPIs | Dashboard summary | `GET /api/ri-lab/dashboard` | 8/8 LIVE Dec 2026 | Dashboard cards | `#/dashboard` Concept 1, `concept1-metrics.js` | **ACCESSIBLE** | None |
| Dashboard widgets (35) | Widget catalogue | Multiple GET + bootstrap | 33 LIVE + 2 data gaps | Widget library | Concept 1 customize | **ACCESSIBLE_DATA_GAP** | `slide-obligation-status`, `panel-grc` — tenant/corpus |
| Workflow commands | Typed commands | `POST /api/ri-lab/commands` | Lifecycle hosted | Panel buttons | Detail / governance buttons in `app.js` | **ACCESSIBLE** | None |

---

## 6. Watchlists, consultations, calendar, Ask RI

| Capability | Original implementation | API | Historical UAT | Original UI | New Design Lab UI | In new design? | Binding gap? |
|------------|-------------------------|-----|----------------|-------------|-------------------|----------------|--------------|
| Watchlists CRUD | Tranche F watchlists | `GET/POST/PATCH …/watchlists` | 7/7 hosted | `#/horizon/watchlists` | `connected-watchlists.js` | **ACCESSIBLE** | None |
| Watchlist evaluate | Match engine | `POST …/watchlists/evaluate` | Tranche G | Evaluate action | Watchlist UI actions | **ACCESSIBLE** | None |
| Consultation tracker | Consultations API | `GET /api/ri-lab/consultations` | Tranche F 7/7 | `#/horizon/consultations` | `connected-consultations.js` | **ACCESSIBLE** | None |
| **Regulatory calendar (derived)** | `calendar-parity.mjs`, `listCalendarEvents` | `GET /api/ri-lab/calendar` | RI-LAB-CALENDAR 41; ops LIVE | `/ri/calendar`, Design Lab calendar | `#/calendar`, `connected-calendar.js`, dashboard `panel-calendar` | **ACCESSIBLE_DATA_GAP** | RI-CAL-005 sparse operational dates on staging |
| Manual calendar CRUD | **`b68e70d` only** | `POST/PATCH/DELETE …/calendar/events` | N/A (new scope) | — | Gated off (`forgeniq-manual-calendar=1`) | **EXCLUDED_RELEASE** | Intentional — not design-only scope |
| Ask RI | Retrieval engine | `POST /api/ri-lab/ask-ri` | Tranche F browser baseline; eval 0/45 corpus | Ask RI page | `#/ask-ri`, `connected-ask-ri.js` | **ACCESSIBLE_DATA_GAP** | Answers limited by searchable corpus (Tranche G) |

---

## 7. Reporting, audit, AI ops, admin

| Capability | Original implementation | API | Historical UAT | Original UI | New Design Lab UI | In new design? | Binding gap? |
|------------|-------------------------|-----|----------------|-------------|-------------------|----------------|--------------|
| Reports / board export | Reporting service | `GET /api/ri-lab/reports/*` | OPEN-010 partial | Reports page | `#/reports`, `connected-reporting.js` | **PARTIAL_UI** | Scheduling/export hosted verify outstanding |
| Platform audit trail | Workflow + entity audit | `workflow-events`, entity audit | Audit scripts | `#/audit` | `connected-audit.js` | **ACCESSIBLE** | None |
| AI operations | Run monitor | `GET /api/ri-lab/ai-analysis-runs` | AI governance scripts | `#/ai-operations` | AI ops routes | **ACCESSIBLE** | Ops role |
| Organisation admin | Member APIs | `GET/POST …/admin/*` | Commercial harness | Admin | `#/admin/*` | **ACCESSIBLE** | None |
| Health / readiness / QA | Ops probes | Health routes | Readiness reports | Admin | `#/admin/health`, readiness, qa | **ACCESSIBLE** | None |

---

## 8. Summary tables

### Existing backend capabilities (applicable to RI design)

**Count:** 66 `/api/ri-lab` routes audited — **all pre-exist** post-redesign; **0** replacement backends in design programme.

### Available through new design

| Area | Routes / controls |
|------|-------------------|
| Navigation | `shell-navigation.js` — dashboard, horizon, RI registers, R&C, work, reports, admin |
| Record hops | `app.js` lifecycle writers → `#/obligation`, `#/assessment`, `#/risk`, `#/control`, `#/assurance`, `#/evidence`, `#/action`, `#/change`, `#/finding`, `#/ai-analysis` |
| Connected loaders | `connected-catalogue.js` bootstrap loads registers for all major entities |

### Missing frontend connections (P0)

**None.** Prior gaps addressed in RI-OPS integration programme:

- Calendar panel + `#/calendar` → `GET /api/ri-lab/calendar`
- Watchlists / consultations → dedicated horizon routes
- KPI reconciliation footers → authoritative GET sources
- `#/notifications/inbox` → hash normalisation in `app.js`

**Non-P0 / not wiring defects:**

- `#/intake` not in sidebar (intentional ops entry; publication-first flow remains primary)
- Some modal form `<select>` elements remain native `ri-select` (DS-002 deferred where form binding risk — document only)
- Legacy `/ri/*` Next pages coexist for deep links; Design Lab is the authorised operational shell

### Corrections completed (design integration release scope)

| ID | Correction | Commit / source |
|----|------------|-----------------|
| CUST-001 | Widget library icon `title` when collapsed | **`69b773c`** |
| DS-002-ops | rAF `mountOperationalSelects` after shell render | **`69b773c`** |
| Widget bindings | 14 widget API corrections | RI-OPS integration tranche (bundle synced) |
| CAL-EXCLUDE | Manual calendar UI default off | This tranche — `isManualCalendarUiEnabled()` |

### Remaining design migration defects (not backend)

| Defect | Severity | Notes |
|--------|----------|-------|
| Hosted DS-002 on populated registers | Low | Awaiting deploy of **`69b773c`** |
| Widget GRC / obligation-status unavailable | Info | **GENUINE_DATA_GAP** |
| Calendar empty operational window | Info | **RI-CAL-005** data |
| Reports OPEN-010 | Low | Export/scheduling verify |
| Local Clerk review auth | Env | Documented; does not block hosted |

---

## 9. Corrections applied this tranche (frontend only)

- **Manual calendar (`b68e70d`) excluded** from design-only UX: no Add Event, no manual chip, no demo manual rows unless `<meta name="forgeniq-manual-calendar" content="1">`.
- Bundle synced: `npm run sync:design-lab`.

**No** API, migration, permission, or workflow changes.

---

*Authoritative inputs: `PRE-REDESIGN-FUNCTIONAL-RECONCILIATION-REGISTER.md`, `CONSOLIDATED-OPERATIONAL-ACCEPTANCE-REGISTER.md`, `API-INTEGRATION-REGISTER.json`, `WIDGET-INTEGRATION-REGISTER.json`, `RI-PHASE-C-ROUTE-INVENTORY.md`, historical evidence paths cited above.*