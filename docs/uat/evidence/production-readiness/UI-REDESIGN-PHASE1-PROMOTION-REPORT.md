# UI redesign Phase 1 — official staging promotion

**Approved by product:** 2026-11-28  
**Git:** `afed12c`  
**Deployment:** `dpl_2s6PgLJt3qVhGxQ6HbAEw2owMYna`  
**Official URL:** [staging-app Design Lab dashboard](https://staging-app.forgeniq.com/design-lab/regulatory-intelligence/index.html#/dashboard)

## Promotion

| Host | Deployment |
|---|---|
| `staging-app.forgeniq.com` | `dpl_2s6PgLJt3qVhGxQ6HbAEw2owMYna` |
| `candidate-staging.forgeniq.com` | `dpl_2s6PgLJt3qVhGxQ6HbAEw2owMYna` |

**Rollback reference (prior official):** `dpl_7XdrJeB6vE1bkS4w2xh3KbhvQjTq` @ `b711b7b`

## Verification (post-promote)

| Check | Result |
|---|---|
| Authenticated smoke (A/B/C) | **19/19 PASS** |
| Design Lab browser smoke | **13/13 PASS** |
| Post-deploy QA orchestrator | **1/1 PASS** |

No design or code changes in this promotion step (alias only).

**Phase 2:** on hold pending instructions.