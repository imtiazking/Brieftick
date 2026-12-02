# Pre-redesign functional reconciliation register

**Purpose:** Stop duplicate backend work. Reconcile **historical implementation + UAT** with the **post-redesign** codebase without re-running full UAT or a new backend audit.  
**Captured:** 2026-12-02  
**Policy:** No new product implementation until this register is approved. Preserve local commits **`69b773c`** (RI ops closeout), **`b68e70d`** (RI-CAL — hold migration pending duplication review below).

---

## 1. Authoritative checkpoints (investigated, not re-tested)

| Checkpoint | Role | Evidence location |
|------------|------|-------------------|
| **`9241298`** | Assurance stale-cache fix; compliance lifecycle browser close | `docs/uat/evidence/compliance-lifecycle-2026-11-25/BROWSER-FINAL.json`, `EXECUTION-LOG.md` 2026-11-25 |
| **`dpl_6isCeKaCNMuAYR9PvCGfdSSXirPR`** | Official staging at **`9241298`** | `LIVE-AI-READINESS-2026-11-25.md`, qa runs 2026-11-25–26 |
| **`314af19`** | Tranche G code slice (archive deploy fix) | `EXECUTION-LOG.md` 2026-11-27 |
| **`dc7833a`** | Tranche G staging evidence doc tying **`314af19`** → **`dpl_8ndiSkW1EumnZvGGvA4YA1Z6iZnG`** | commit message + `regulatory-knowledge-foundation-2026-11-27/` |
| **PS26/1 E2E — 24 Nov 2026** | **15/15 PASS** | `HOSTED-DESIGN-LAB-E2E-WORKFLOW-2026-11-24.md`, `HOSTED-DESIGN-LAB-E2E-WORKFLOW-2026-11-24.json` |
| **Five-stage lifecycle — 25 Nov 2026** | Stages 1–5 **PASS** on **`dpl_6isCeKa…`** | `compliance-lifecycle-2026-11-25/BROWSER-FINAL.json` |
| **Tranche G — 27 Nov 2026** | Corpus inventory + promote **56/56** | `TRANCHE-G-REGULATORY-KNOWLEDGE-FOUNDATION.md`, `SUMMARY.json`, `CAPABILITY-STATUS-MATRIX.json` |
| **Historical acceptance (do not repeat)** | PS26/1 **15/15** · Tranche G promote **56/56** · Nav **32/32** · Ask RI browser baseline (Tranche F) · Watchlist/consultation **7/7** (post–Tranche F) · FCA AI pilot **11/11** | See §1 table paths; ops **60/60** smoke Dec 2026 on recovery candidate |

**Where development originally paused (programme):** After **Tranche G/G2** regulatory knowledge foundation (**RI + Ask RI on hold** per `ASK-RI-DEVELOPMENT-HANDOVER.md`). Commercial platform tranche separate. **Dec 2026:** operational **Design Lab presentation integration** (reuse APIs, not rebuild registers) — `RI-OPERATIONAL-DESIGN-INTEGRATION-REPORT.md`, closeout `CONSOLIDATED-OPERATIONAL-ACCEPTANCE-REGISTER.md`.

**Redesign intent:** Presentation layer (Liquid Glass, Concept 1 dashboard, Design Lab bundle) on **existing** `/api/ri-lab/*`, Clerk, RLS, and `workflow_events` — not a second RI backend.

---

## 2. Calendar duplication investigation (`b68e70d` preserved)

| Capability | Existed pre-redesign? (`9241298` / migrations / APIs) | Finding |
|------------|------------------------------------------------------|---------|
| **Derived regulatory calendar** | **Yes** — `lib/ri/services/calendar.ts`, `buildLabCalendar` / `calendar-parity.mjs`, `GET /api/ri-lab/calendar`, `app/ri/calendar/page.tsx`, Design Lab `connected-calendar.js` | **Reuse.** No second derived pipeline. |
| **Manual event CRUD** | **No** — no `tenant_calendar_events`; git history shows routes/migration **only** in `b68e70d` | **Genuinely new** (was **RI-CAL-006–010**, explicitly **excluded** from Dec ops integration). |
| **Event edit/delete (manual)** | **No** (derived `CAL-*` immutable by design) | New in `b68e70d`. |
| **Recurrence / reminders / ownership / record link** | **No** persisted manual model; deadlines came from registers | New in `b68e70d`; recurrence expansion is **presentation merge** only. |
| **Notifications for reminders** | **Yes** — `tenant_notifications`, `createTenantNotification` (`20261029150000_tenant_notifications.sql`) | **Must reuse** — `b68e70d` adds enum value `CALENDAR_REMINDER` + fan-out (not parallel notification stack). |
| **Scheduling infrastructure** | **Yes** — `vercel.json` → 4× `/api/internal/ri-ingestion/scheduler-tick`; `FORGENIQ_RI_SCHEDULER_CRON_ENABLED` | **Extend pattern** — `reminder-tick` route added in `b68e70d`; **not** yet in `vercel.json` (proposal only). |
| **Audit ledger (product)** | **Yes** — `workflow_events` across obligations, impacts, risks, controls, assurance | Manual events use **dedicated** `tenant_calendar_event_audit` (appropriate minimum extension; does **not** replace workflow ledger for registers). |
| **Historical gap RI-CAL-005** | Empty 12-month **operational** window on staging | **Data / dating**, not missing manual-event API — `RI-OUTSTANDING-FIXES.md` |

**Conclusion:** No duplicate of the **derived** calendar backend. `b68e70d` is **not** a reimplementation of pre-redesign calendar; it adds **optional** manual layer. Before migration approval: confirm product still wants manual CRUD (deferred scope) vs **RI-CAL-005** data seeding only; wire **one** cron entry to existing Vercel scheduler pattern when approved.

---

## 3. Dashboard metrics — coverage vs wiring

| Observation | Classification |
|-------------|----------------|
| **322** catalogue publications on staging smoke | **API LIVE** — corpus exists |
| **15** searchable HTML, **8** provision-grade, **~307** metadata-only | **GENUINE_DATA_GAP** for Ask RI / provision-led widgets — `TRANCHE-G-REGULATORY-KNOWLEDGE-FOUNDATION.md` |
| User C tenant **0** operational obligations/impacts/actions in smoke | **GENUINE_DATA_GAP** / tenant seeding — not missing KPI APIs |
| Widgets `slide-obligation-status`, `panel-grc` unavailable copy | **GENUINE_DATA_GAP** — `CONSOLIDATED-OPERATIONAL-ACCEPTANCE-REGISTER.md` |
| 33/35 widgets **LIVE_VERIFIED** on recovery candidate | **Presentation wired** to existing backends |

**Do not:** Fabricate metrics or rebuild working GET APIs. **Do:** Corpus backfill / tenant operational dates (authorized tranches), not duplicate dashboard services.

---

## 4. Functional reconciliation register

Legend — **Historical status:** COMPLETE · PARTIAL · NOT_BUILT · DATA_GAP · BLOCKED  
**Current status:** RETAINED · MIGRATED_OK · MIGRATION_GAP · REGRESSION · NEW_LOCAL_ONLY  
**Redevelop?** **No** · **No — wire UI** · **Yes — minimum extension** · **Yes — product scope**

| Requirement | Historical status | Historical commit / deploy | Historical UAT evidence | Current status | Redevelop necessary? | Genuine outstanding work |
|-------------|-------------------|----------------------------|---------------------------|----------------|----------------------|---------------------------|
| Authentication (Clerk) | COMPLETE | Pre-`9241298` platform | Auth smoke 19/19+ | RETAINED | No | Localhost Clerk production quirk — documented; no backend redo |
| Database + RLS tenancy | COMPLETE | Migrations through Tranche G | Hosted lifecycle RLS checks | RETAINED | No | SEC-DB-003 local `STAGING_DATABASE_URL` blocker (external) |
| Organisation management | COMPLETE | Commercial + core migrations | Commercial UAT harness | RETAINED | No | Cross-tenant hosted proof OPEN-003 |
| Permissions / roles | COMPLETE | `permissions.ts` matrix | Lifecycle + governance suites | RETAINED | No | `calendar:read/write` in `b68e70d` only — new caps, not parallel RBAC |
| Maker-checker governance | COMPLETE | RPC + services | 15/15 PS26/1 workflow; assurance governance PASS | RETAINED | No | — |
| Audit ledger (`workflow_events`) | COMPLETE | Services layer | Browser audit history UAT | RETAINED | No | — |
| Regulatory ingestion + connectors | PARTIAL | Tranche G/G2 | 39/41 connectors; promote 56/56 | RETAINED | No | Corpus snapshot backfill (G2), CBUAE/OFAC policy |
| Regulatory catalogue | COMPLETE | Catalogue 322 rows | Tranche G SQL inventory | RETAINED | No | Metadata-only majority — not a missing API |
| Publications | COMPLETE | Lab APIs | Design Lab publications UAT | MIGRATED_OK | No — wire UI | Presentation connected adapters (ops closeout) |
| Regulatory changes | COMPLETE | Lab APIs | Tranche G watchlist evaluate | RETAINED | No | — |
| Applicability / findings / classification | PARTIAL | AI + triage | FCA pilot 11/11; accuracy NOT_ASSESSED policy | RETAINED | No | Regulatory expert sign-off; non-FCA policies |
| Obligations | COMPLETE | Full register APIs | PS26/1 E2E; triage | MIGRATED_OK | No — wire UI | PS26/1 grounding RI-GROUND-PS26-001 (data accuracy) |
| Impact assessments | COMPLETE | Stage 2 hosted | Lifecycle stage 2 UAT | RETAINED | No | — |
| Risks | COMPLETE | Stage 3 | RI-GOV-RISK-SOD CI | RETAINED | No | — |
| Controls | COMPLETE | Stage 4 | Hosted S4 | RETAINED | No | — |
| Remediation | COMPLETE | Actions service | Lifecycle remediation IDs | RETAINED | No | — |
| Evidence | COMPLETE | Upload + bind | RI-EVIDENCE-UPLOAD-SAFETY | RETAINED | No | — |
| Assurance | COMPLETE | Stage 5 | `9241298` + `dpl_6isCeKa…` close | RETAINED | No | — |
| Notifications (Attention Centre) | PARTIAL | `tenant_notifications` | Component DISABLED for external delivery | RETAINED | No | External delivery; CALENDAR_REMINDER enum pending migration |
| Reporting | PARTIAL | APIs exist | OPEN-010 partial | RETAINED | No | Export/scheduling verification |
| Regulatory lineage | COMPLETE | Tranche D ENG-LINEAGE-001 | Lineage UAT | RETAINED | No | — |
| Horizon scanning | PARTIAL | Connectors | REGULATOR-CONNECTOR-STATUS | RETAINED | No | Connector gaps only |
| Consultation tracker | COMPLETE (Tranche F) | APIs + migration | 7/7 hosted | MIGRATED_OK | No — wire UI | Was “nav only” pre–Tranche F — **do not rebuild** |
| Watchlists | COMPLETE (Tranche F) | `21594bd` era | 7/7 | MIGRATED_OK | No — wire UI | — |
| **Regulatory calendar (derived)** | COMPLETE | `calendar-parity` + GET calendar | RI-LAB-CALENDAR 41; ops 41/41 | MIGRATED_OK | **No** | RI-CAL-005 operational dated rows (data) |
| **Regulatory calendar (manual)** | NOT_BUILT | — | Excluded from ops integration Dec 2026 | NEW_LOCAL_ONLY (`b68e70d`) | **Product decision** | Migration + cron approval; not duplicate of derived |
| Ask RI | PARTIAL | Retrieval engine | Eval 0/45 frozen; browser baseline Tranche F | RETAINED | No | Corpus coverage; programme on hold |
| Dashboard / Concept 1 widgets | PARTIAL (UI pre-redesign) | Design exploration | Dec 2026 33 LIVE + 2 data gaps | MIGRATED_OK | **No — presentation** | Deploy batched `69b773c`; DS-002 timing fix |
| DS-002 operational selects | PARTIAL | Pre-redesign native selects | Ops closeout reconciliation | LOCALLY_CORRECTED | No | Hosted verify post-deploy |

---

## 5. Category summary — where the redesign stands

| Category | Items |
|----------|--------|
| **Previously completed — retained** | Auth, tenancy, permissions, maker-checker, workflow audit, full compliance lifecycle APIs, ingestion core, catalogue, publications→assurance chain, watchlists/consultations (post–F), derived calendar API, Ask RI engine, notifications schema |
| **Completed but presentation migration** | Design Lab connected routes, 33 widgets, KPIs, calendar panel/route, DS-002 (local fix) — evidence `CONSOLIDATED-OPERATIONAL-ACCEPTANCE-REGISTER.md` |
| **Not migrated correctly (fix = wiring/deploy, not new backend)** | Residual native `<select>` on some empty-register toolbars; collapsed widget library `title` (CUST-001 local) |
| **Previously incomplete (unchanged)** | Corpus searchable coverage, RI-CAL-005 demo dates, Ask RI eval/corpus, external notifications, cross-tenant UAT org, CBUAE connector, regulatory expert accuracy |
| **Genuinely new (post-checkpoint)** | RI-CAL-006–010 manual events (`b68e70d` only); dashboard Liquid Glass / Concept 1 layout; ops integration harnesses |

---

## 6. Consolidated remaining development requirements

**Do not re-implement rows marked RETAINED.** Work only below.

### A. Presentation / integration (no new domain APIs)

1. Batch deploy **`69b773c`** + design baseline when authorised — verify DS-002 + CUST-001 hosted.  
2. Continue **connected adapters** only where `API-INTEGRATION-REGISTER.json` shows BACKEND_REUSE without consumer.  
3. Complete DS-002 on remaining operational toolbars (mount pattern from closeout).

### B. Data & corpus (existing pipelines)

4. **RI-CAL-005** — operational dated calendar rows (seed or near-term publication effective date) — **not** new calendar engine.  
5. Tranche G2 **snapshot / searchable corpus** backfill — authorised hosted ticks only.  
6. Tenant operational seeding for obligation/GRC widgets where demos require series (honest empty state otherwise).

### C. Product scope held before redesign (confirm before build)

7. **RI-CAL-006–010** — `b68e70d` local only: approve migration + extend **existing** Vercel cron (one path) + reuse `tenant_notifications`; else defer and use derived calendar only.  
8. Ask RI — remain **on hold** until corpus + programme approval.  
9. External notification delivery — feature flag / provider (previously DISABLED).

### D. Evidence gaps (not code duplication)

10. Hosted cross-tenant (OPEN-003).  
11. Regulatory expert / classification policies (OPEN-002/005).  
12. PS26/1 publication grounding fix (accuracy, not new API).  
13. Business UAT sign-off, pen-test, DR drill — process blockers.

### E. Explicitly out of scope for “continue from checkpoint”

- Re-running PS26/1 15/15, Tranche G 56/56, nav 32/32, lifecycle browser suites **unless regression triggered**.  
- Second RI backend, duplicate calendar derivation, parallel permission system, Market Intelligence changes, paid AI without approval.

---

## 7. Decision gates (user)

| Gate | Question |
|------|----------|
| **G1** | Accept this register as authoritative stop-line for backend duplication? |
| **G2** | Proceed with **RI-CAL-006–010** (`b68e70d` migration) as **new** scope, or close with **RI-CAL-005** data only? |
| **G3** | Next tranche = **presentation deploy** (`69b773c`) only vs include calendar migration? |

---

*Reconciliation method: git tree at `9241298`, migration grep, `EXECUTION-LOG.md`, `CAPABILITY-STATUS-MATRIX.json`, Tranche G evidence, ops acceptance Dec 2026, calendar git log — no hosted re-test executed in this tranche.*