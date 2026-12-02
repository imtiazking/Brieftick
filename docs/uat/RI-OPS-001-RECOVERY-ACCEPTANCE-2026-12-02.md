# RI-OPS-001 recovery acceptance — 2026-12-02

## Deployment

| Item | Value |
|------|--------|
| Git | `0461d48` (`fix(ri-ops-001): connected dashboard render guard and obligation trend state`) |
| **New candidate** | **`dpl_HZwxiZGdK4RijVQjgUrc3247mxfo`** |
| Candidate URL | https://candidate-staging.forgeniq.com |
| Prior broken candidate | `dpl_69qmxdU9JRQMZZryjNYUAiSRmzFn` |
| Pre-regression fallback ref | `dpl_FagucKw5uzgYiayLGoooVK6EHdqr` |
| **Official staging (unchanged)** | **`dpl_42muYo7EF68TiggQYoX7CQFkd72E`** |

### Build count (RI-OPS-004)

| Build | Status | Notes |
|-------|--------|--------|
| 1 | **Production CLI** (`0461d48`) | **READY** — serves candidate after manual re-alias |
| 1 | Git preview | **Canceled** (~15s) — `ignoreCommand` duplicate-build prevention |

**Effective hosted build:** 1 production deployment for this recovery tranche.

> phase85h exited on **unauthenticated** browser smoke (expected without Clerk); candidate alias was re-assigned to `dpl_HZwxi…` after authenticated validation.

## Regression (local, pre-deploy)

- `ri-ops-001-dashboard-connected-regression.mjs` — **PASS** (7 checks)
- `acceptance-design-lab-dashboard-phase2.mjs` — **PASS**
- `local-operational-concept1-smoke.mjs` — **PASS**
- `complete-ri-ops-integration-audit.mjs` — registers refreshed (35 widgets, 8 KPIs, 66 APIs)

## Hosted acceptance

### Authenticated smoke (3 consecutive)

| Run | Result | Dashboard | Lifecycle |
|-----|--------|-----------|-----------|
| 1 | **20/20 PASS** | Regulatory Position, 8 KPIs | load / refresh / return — 0 JS errors |
| 2 | **20/20 PASS** | same | same |
| 3 | **20/20 PASS** | same | same |

Route matrix: 19 operational reads + dashboard lifecycle + Users A/B capability checks (no View unavailable).

### Extended checks

- `ri-ops-hosted-dashboard-widget-carousel.mjs` — **PASS** (35-widget catalogue, 6 carousels, slide index on default layout)
- `hosted-operational-concept1-dashboard.mjs` — **PASS** (Concept 1 operational, connected headline, no demo tags)
- `staging-design-lab-triage-queues-smoke.mjs` — **PASS** (7/7 queues)

Evidence: `docs/uat/evidence/ri-ops-001-2026-12-02/` + `docs/uat/evidence/authenticated-qa-2026-11-25/RESULT.json`

## Corrective summary

1. **Root fix:** `getConnectedCatalogue(getState())` on connected obligation-trend path (`da797bf` regression).
2. **Resilience:** per-widget render guard + slide-group fallbacks (`concept1-widget-render-guard.js`, `concept1-slide-index.js`).
3. **Regression guards:** static audit script + acceptance phase2 guard.

## Operational acceptance register (delta)

| ID | Item | Hosted status |
|----|------|----------------|
| RI-OPS-001 | Dashboard View unavailable | **RESOLVED** on `dpl_HZwxi…` |
| slide-obligation-trend | Obligation trend widget | **LIVE_VERIFIED** (carousel slide present) |
| panel-intelligence | Intelligence panel | **LIVE_VERIFIED** |
| 8 KPIs | Journey row | **LIVE_VERIFIED** (8 cards × 3 runs) |
| Triage queues | 7 queues | **LIVE_VERIFIED** |

Remaining 35-widget custom-layout slots and dropdown/interlink UAT continue under the RI ops integration programme; official staging not promoted.