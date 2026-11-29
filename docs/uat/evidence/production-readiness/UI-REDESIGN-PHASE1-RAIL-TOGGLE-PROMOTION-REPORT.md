# Sidebar rail toggle fix — official staging promotion

**Approved by product:** 2026-11-29  
**Git:** `3dd5002` (`3dd5002e32d452f75d6fa97e7d96b5317b2ba957`)  
**Deployment:** `dpl_42muYo7EF68TiggQYoX7CQFkd72E`  
**Official URL:** [staging-app Design Lab dashboard](https://staging-app.forgeniq.com/design-lab/regulatory-intelligence/index.html#/dashboard)

## Promotion

| Host | Deployment |
|---|---|
| `staging-app.forgeniq.com` | `dpl_42muYo7EF68TiggQYoX7CQFkd72E` |
| `candidate-staging.forgeniq.com` | `dpl_42muYo7EF68TiggQYoX7CQFkd72E` |

**Mechanism:** Vercel alias only (no code or design changes in this step).

**Rollback reference (prior official):** `dpl_2s6PgLJt3qVhGxQ6HbAEw2owMYna` @ `afed12c` (Phase 1 sidebar without scroll-shell fix).

## Verification (post-promote)

| Check | Result |
|---|---|
| Authenticated smoke (A/B/C) @ official | **19/19 PASS** |
| Design Lab browser smoke @ official | **13/13 PASS** |
| Post-deploy QA orchestrator | **1/1 PASS** (`hosted-shell`) |

## Scope note

Fix: `.ri-sidebar__scroll` isolates nav scrolling so the edge-mounted collapse control is not clipped by sidebar overflow or the scrollbar. All other Phase 1 sidebar styling preserved.

**Phase 2:** not started — await instructions. **Production:** not deployed.