# Consolidated operational acceptance register

**Baseline:** `dpl_HZwxiZGdK4RijVQjgUrc3247mxfo` @ https://candidate-staging.forgeniq.com  
**Git (recovery):** `0461d48` / evidence `a9cb631` · **Closeout commit:** local only (2026-12-02)  
**Official staging:** unchanged `dpl_42muYo7EF68TiggQYoX7CQFkd72E`  
**Captured:** 2026-12-02 (RI-OPS-001 recovery + closeout)

Status legend: **LIVE_VERIFIED** · **GENUINE_DATA_GAP** · **CONFIRMED_DEFECT** · **OUTSTANDING_VERIFICATION** · **BACKEND_REUSE** · **LOCALLY_CORRECTED** (hosted pending deploy)

---

## Executive summary

| Area | Result |
|------|--------|
| Authenticated smoke (3×) | **60/60 LIVE_VERIFIED** |
| Operational routes (33) | **33/33 LIVE_VERIFIED** |
| Dashboard widgets (35) | **33 LIVE** + **2 GENUINE_DATA_GAP** (hosted activation run) |
| KPIs (8) | **8/8 LIVE_VERIFIED** |
| Calendar | Dashboard panel + dedicated `#/calendar` **LIVE_VERIFIED** |
| DS-002 dropdowns (10) | **10/10 LIVE_VERIFIED** (reconciled — see closeout DS-002 doc) |
| API GET (hosted sample) | **20/20 LIVE_VERIFIED**; **46** detail/write routes **BACKEND_REUSE** |
| Customize / layout | **26/27** on baseline bundle; CUST-001 **LOCALLY_CORRECTED** |

Primary evidence: `docs/uat/evidence/ri-ops-operational-acceptance-2026-12-02/ACCEPTANCE-RUN.json`, `docs/uat/evidence/ri-ops-closeout-2026-12-02/`, `docs/uat/evidence/ri-ops-integration-audit-2026-12-02/`.

---

## 1. Dashboard widgets (35)

| Status | Detail |
|--------|--------|
| **LIVE_VERIFIED** | `ri-ops-hosted-widget-activation-35.mjs`: all keys in catalogue; **0** render errors; activation/add/remove cycle for off-layout widgets. |
| **GENUINE_DATA_GAP** | `slide-obligation-status`, `panel-grc` — honest unavailable copy (tenant obligation/GRC data limits). |
| **LOCALLY_CORRECTED** | Widget render guards (`concept1-widget-render-guard.js`); obligation-trend connected catalogue fix (RI-OPS-001). |

---

## 2. Eight KPIs vs registers

All **8/8 LIVE_VERIFIED** on candidate (counts match API summary; zero counts shown honestly). See prior reconciliation in `KPI-RECONCILIATION-REGISTER.json`.

---

## 3. Calendar

**LIVE_VERIFIED** — dashboard Concept 1 panel, dedicated regulatory calendar route, month navigation, `/api/ri-lab/calendar` (41/41 local acceptance).

---

## 4. DS-002 dropdowns (10 inventoried)

**10/10 LIVE_VERIFIED** on candidate with reconciled probe rules (`docs/uat/evidence/ri-ops-closeout-2026-12-02/DS-002-RECONCILIATION.md`):

- **scenario-select:** hidden in connected mode (expected).
- **feed-priority-regulator:** scenario/demo feed template only in connected ops.
- **obligations-status-priority** / **ia-owner:** filter hosts omitted on **empty registers** (User C tenant).

**LOCALLY_CORRECTED:** post-`renderShell` rAF `mountOperationalSelects` for populated registers on next deploy.

---

## 5. APIs (66 audited)

| Scope | Status |
|-------|--------|
| 20 operational GET probes on candidate | **LIVE_VERIFIED** |
| Remaining **46** routes | **BACKEND_REUSE** — `SEC-DB-STAGING-API-VALIDATION`, authenticated smoke, triage UAT; consumer bindings in `API-INTEGRATION-REGISTER.json` |

---

## 6. Operational routes (33)

All **LIVE_VERIFIED** — no View unavailable on User C candidate.

---

## 7. Module relationships (15 types)

Code-audited + hosted KPI navigation spot-checks **LIVE_VERIFIED**; write/lifecycle hops **BACKEND_REUSE** per Dec assurance UAT logs.

---

## 8. Defect register

**Open defects:** none P0/P1.

| ID | Status |
|----|--------|
| CUST-001 | **LOCALLY_CORRECTED** — `title` on collapsed library icon; hosted 27/27 after next deploy |
| DS002-obligations-mount | **CLOSED** (probe + timing; see DEFECT-REGISTER.json) |

---

## 9. Deploy orchestration

`phase85h-deploy-staging-platform.mjs`: unauthenticated browser smoke on **candidate-only RI ops releases** is **non-blocking** when `FORGENIQ_CANDIDATE_ONLY=1` and `FORGENIQ_RI_OPS_AUTHORIZED_RELEASE=1`. **Clerk host check, candidate isolation, and authenticated smoke failure remain mandatory** (rollback on auth smoke fail).

---

## 10. Programme status

**Operational integration acceptance substantially complete** on the recovery candidate. Closeout code/docs batched for the **next authorised consolidated deploy** — no deploy in this tranche.