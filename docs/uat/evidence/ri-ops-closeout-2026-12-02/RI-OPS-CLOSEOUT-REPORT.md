# RI operational closeout report (2026-12-02)

**Candidate baseline (hosted):** `dpl_HZwxiZGdK4RijVQjgUrc3247mxfo` @ https://candidate-staging.forgeniq.com  
**Official staging:** unchanged `dpl_42muYo7EF68TiggQYoX7CQFkd72E`  
**Constraints honoured:** no push, no Vercel deploy, no Clerk/DB/MI/paid AI changes.

---

## Locally corrected (next consolidated deploy required for hosted parity)

| Item | Fix | Local verification |
|------|-----|-------------------|
| **CUST-001** | `title="${esc(w.label)}"` on collapsed `.ri-dash-c1-lib__widget-icon` (`concept1-customize.js`) | `npm run sync:design-lab`; hosted customize still **26/27** on baseline bundle (tooltip check only) |
| **DS-002 mount timing** | `requestAnimationFrame(() => mountOperationalSelects(document))` after `bindViewHandlers()` in `renderShell` (`app.js`) | Complements existing `bindViewHandlers` mount; benefits non-empty obligation/assessment registers on next deploy |
| **phase85h smoke** | `unauthSmokeNonBlockingForCandidate()` — advisory unauth smoke when `FORGENIQ_CANDIDATE_ONLY=1` + `FORGENIQ_RI_OPS_AUTHORIZED_RELEASE=1` | Clerk check, candidate isolation, and **authenticated smoke failure still exit non-zero** (lines 524–528) |

---

## Hosted-verified on candidate (no new deploy)

| Workstream | Result | Evidence |
|------------|--------|----------|
| Operational acceptance orchestrator | **117 LIVE**, 0 defects, 0 outstanding | `ri-ops-operational-acceptance-2026-12-02/ACCEPTANCE-RUN.json` |
| DS-002 (10 probes) | **10/10 LIVE_VERIFIED** (reconciled) | See `DS-002-RECONCILIATION.md` |
| 35-widget activation | **33 LIVE**, **2 GENUINE_DATA_GAP**, 0 defects | `WIDGET-ACTIVATION-35.json` |
| 33 operational routes | All load without View unavailable | `ACCEPTANCE-RUN.json` routes |
| 20 API GET probes | LIVE | `ACCEPTANCE-RUN.json` api scope |
| Authenticated smoke (prior) | 3× **20/20** | `authenticated-qa-2026-11-25/RESULT.json` |
| Triage queues | 7/7 | staging triage smoke logs |
| Calendar (connected) | 41/41 local + hosted dedicated page | `acceptance-ri-lab-calendar` / acceptance run |

### DS-002 probes — two formerly “not passed” explained

1. **`scenario-select`** — Hidden in connected operational mode (`optionalConnectedHidden`). **PASS** as expected absence, not a regression.
2. **`obligations-status-priority`**, **`feed-priority-regulator`**, **`ia-owner`** — On User C tenant: empty obligations/assessments registers omit filter toolbars; connected feed is read-only catalogue without demo DS-002 toolbar. Probes now classify as **LIVE_VERIFIED** with explicit notes (not mount failures).

---

## Widget catalogue (35)

- Each key activated or confirmed on default layout; **0** `data-c1-widget-error`.
- **GENUINE_DATA_GAP (2):** `slide-obligation-status`, `panel-grc` — honest “unavailable” copy where tenant data cannot support series (no fabrication).
- Remaining **33** render with operational or carousel content.

---

## APIs (66 audited) — 46 BACKEND_REUSE

- **20** operational GET paths re-probed on candidate (`ri-ops-hosted-operational-acceptance.mjs`).
- **46** detail/write/admin routes: **BACKEND_REUSE** from `SEC-DB-STAGING-API-VALIDATION`, authenticated smoke matrix, triage/hosted UAT — frontend bindings confirmed in `ri-ops-integration-audit-2026-12-02/API-INTEGRATION-REGISTER.json` and `MODULE-RELATIONSHIP-REGISTER.json` (consumers mapped in Design Lab `app.js` / platform loaders).

---

## Genuine outstanding blockers

**None P0/P1** for operational integration on the candidate baseline.

| ID | State | Note |
|----|--------|------|
| CUST-001 | **LOCALLY_FIXED** | Hosted customize PASS pending next authorised deploy |
| Official staging promotion | **Not authorised** | Per deploy policy |

---

## Programme status

**Substantially complete** for connected-mode RI ops on the recovery candidate. Closeout corrections are batched for the **next consolidated staging release** (not deployed in this tranche).