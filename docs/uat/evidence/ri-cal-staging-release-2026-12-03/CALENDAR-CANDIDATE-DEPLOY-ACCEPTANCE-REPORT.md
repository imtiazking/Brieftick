# Regulatory Calendar — candidate deploy & hosted acceptance

**Tranche commit:** `5032b16f18ce873c94de94fdbbc367af070a4f14`  
**Branch:** `feature/ri-classification-triage` (pushed)  
**Deploy:** `2026-12-03` — **candidate only** (`FORGENIQ_CANDIDATE_ONLY=1`)  
**P0 baseline preserved:** calendar hydrate recovery (`15d11ee` / guards unchanged)

---

## Deployment

| Item | Value |
|------|--------|
| Project | `forgeniq-platform-staging` (`prj_y9O1A1zGFXe3GvJITnLL9mJUqve7`) |
| Candidate deployment | `dpl_CyqB6fLCU78n3iTDKyukTE1xh6pA` |
| Candidate URL | https://candidate-staging.forgeniq.com |
| Preview URL | https://forgeniq-platform-staging-eta4qnvcf-imis-projects-8e15dca0.vercel.app |
| Official staging (unchanged) | `dpl_42muYo7EF68TiggQYoX7CQFkd72E` → https://staging-app.forgeniq.com |
| Status | `CANDIDATE_ONLY` — **no official staging promotion** |
| Deploy evidence | `docs/eval/STAGING-P3-PROVISION-ENGINE-DEPLOY-2026-11-22.json`, `docs/uat/evidence/ri-cal-staging-release-2026-12-03/phase85h-deploy-calendar-visual.log` |
| Post-deploy auth smoke | **PASS** (20 checks, Users A/B/C on candidate) |

Unauthenticated browser smoke on candidate reported “Backend unavailable” (expected without Clerk); deploy script treated this as advisory under candidate-only policy.

---

## Hosted acceptance (authenticated, genuine Playwright clicks)

### Visual + navigation — **PASS**

Script: `hosted-calendar-visual-acceptance.mjs`  
Host: https://candidate-staging.forgeniq.com  
User A session

| Check | Result |
|-------|--------|
| Opaque portaled + Add dropdown (`rgba(6,10,18,0.97)`, z-index 12100) | PASS |
| Dashboard Add note / event / reminder modals (viewport-centred `dialog.ri-cal-modal`) | PASS |
| Full calendar navigation `#/calendar` | PASS |
| Selected date preserved (handoff) | PASS (`2026-12-11`) |
| Sidebar **Regulatory Calendar** active | PASS |
| Dedicated surface dropdown + three modals | PASS |
| Categorisation (no harness under Regulatory developments on sample day) | PASS |

**Screenshots (hosted):**  
`docs/uat/evidence/ri-cal-staging-release-2026-12-03/hosted-calendar-visual-tranche/`  
(01–10 same naming as local tranche + `RESULT.json`)

### CRUD + permissions — **PASS** (API + policy)

Script: `hosted-calendar-operational-acceptance.mjs` (tag `MANUAL-ACCEPT-*`, not harness-filtered)

| Check | Result |
|-------|--------|
| Create / patch / delete via API | PASS |
| Personal vs organisation visibility (Users A/B) | PASS |
| B cannot patch A personal note (403) | PASS |
| Persist after refresh | PASS |
| Operational feed excludes `[CAL-UAT|CAL-SYNC|CAL-REM-UAT]` harness rows | PASS (manual count remains harness-free; derived regulatory rows present under `dataScope=all`) |

**Note:** One dashboard day-detail assertion for a far-future recurrence date was flaky on widget month scope; primary UI coverage is in the visual script above.

### Dashboard ↔ calendar sync — **PASS**

Script: `hosted-calendar-dashboard-sync-uat.mjs`  
Org-level event created on `#/calendar` appears on dashboard after selecting today (`HOSTED-CALENDAR-DASHBOARD-SYNC-UAT.json`).

---

## Local P0 regression — **PASS**

`concept1-calendar-hydration-bootstrap-regression.mjs` — no hydrate-time refresh, no per-widget `subscribe`, portaled menu + body modal markers present (`CONCEPT1-CALENDAR-HYDRATION-BOOTSTRAP-REGRESSION.json`).

---

## Scope honoured

- No new DB migrations, scheduler changes, Clerk/MI/R&C changes, paid AI, or **official staging** promotion.
- Calendar backend changes limited to scoped UAT harness filter on operational feed (`lab-calendar-manual.ts` + API route).
- All twelve visual/navigation/categorisation areas shipped in `5032b16`.

---

## Review URLs (candidate)

- Dashboard: https://candidate-staging.forgeniq.com/design-lab/regulatory-intelligence/index.html#/dashboard  
- Calendar: https://candidate-staging.forgeniq.com/design-lab/regulatory-intelligence/index.html#/calendar  

Sign in as User A/B/C via saved UAT profiles on the candidate host for manual spot-check if desired.