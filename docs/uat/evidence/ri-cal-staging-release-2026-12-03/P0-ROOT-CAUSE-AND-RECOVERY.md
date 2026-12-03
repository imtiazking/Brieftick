# P0 candidate availability — root cause and recovery (2026-12-03)

## Symptom

Manual acceptance on deployment `dpl_6aPPpbSHdE55drZqhRQEarChbqwL` (git `34f9634`): application showed only background; dashboard, Regulatory Calendar and navigation unusable. HTTP 200 and auth alone are not sufficient — connected catalogue bootstrap must complete.

## Root cause (confirmed)

Commit `34f9634` extended dashboard calendar surface sync with:

1. **Eager `refreshConnectedDashboardCalendar()` on every Concept 1 calendar widget hydrate** — duplicate `/api/ri-lab/calendar` fetches (`window=365`) while `loadConnectedCatalogue()` already loads calendar (`window=90`) with a **20s** bootstrap budget (`CONNECT_BOOTSTRAP_TIMEOUT_MS`).
2. **Global `subscribe()` on the RI store** from each hydrated calendar root — on every catalogue `notify()` during bootstrap, debounced repaints across all calendar widgets amplified main-thread and network contention.

Observed failure mode: `bootstrap_catalogue_timeout` → connected banner error → `#/calendar` and connected surfaces render without main content (user-perceived “background only”).

Earlier deployment `dpl_EBiDxXsHp8nA5L4J1a5oDdzQ2SSj` (pre-`34f9634` frontend sync) did not include (1)+(2) and passed hosted Concept 1 dashboard probes.

## Correction (deployed to candidate)

| Change | Rationale |
|--------|-----------|
| Remove hydrate-time refresh and per-root `subscribe()` sync | Stop competing with catalogue bootstrap |
| Keep refresh on manual CRUD only (`reloadEvents`, `calendar-manual-events.js`) | Preserves dashboard/calendar cache coherence after writes |
| `refreshConnectedDashboardCalendar`: skip when `cat.status === 'loading'`; use `window=90` | Align with bootstrap fetch; avoid redundant heavy pull |

Backend calendar scope/lookback (`lab-calendar.ts`, migration, reminder cron) unchanged.

## Immediate recovery

Candidate alias `candidate-staging.forgeniq.com` restored to `dpl_EBiDxXsHp8nA5L4J1a5oDdzQ2SSj` — compatible with current staging DB (additive migration).

## Verification evidence

- Rollback probe: `P0-CANDIDATE-PROBE.json` — Users A/B/C on `#/dashboard-concepts/1`, 8 KPIs, calendar root present, no catalogue error; screenshots `p0-candidate-{A,B,C}-dashboard.png`.
- Calendar API/UAT: `hosted-calendar-operational-acceptance` — API/CRUD/privacy PASS; one flaky browser wait (`session_A`) unrelated to bootstrap.

## Fixed candidate deployment

| Field | Value |
|--------|--------|
| Deployment | `dpl_AKF37zGMxb2W88XnuSXkPpsF8yeT` |
| URL | https://candidate-staging.forgeniq.com |
| Git metadata at deploy | `84fafbf` (frontend fix applied from working tree via Vercel archive) |
| Authenticated smoke | PASS (20 checks, User C dashboard lifecycle 8 KPIs / 9 widgets) |

## Verification (post-fix)

- `P0-CANDIDATE-PROBE.json` — A/B/C Concept 1 dashboard, no catalogue error, 8 KPIs, calendar root
- `P0-ROUTE-PROBE.json` — User A: `#/dashboard`, `#/dashboard-concepts/1`, `#/calendar`, `#/library` (no bootstrap error)
- Screenshots: `p0-candidate-{A,B,C}-dashboard.png`, `p0-route-*-A.png`
- `hosted-calendar-dashboard-sync-uat` — PASS (org event visible on dashboard after save)
- `hosted-calendar-operational-acceptance` — API/CRUD/privacy/clicks PASS; `session_A` calendar response wait flaky (90s timeout), non-blocking for availability P0

## Defective deployment (reference)

`dpl_6aPPpbSHdE55drZqhRQEarChbqwL` / `34f9634` — rolled back via alias; behaviour restored on `dpl_EBiDxXsHp8nA5L4J1a5oDdzQ2SSj` pending fix deploy above.