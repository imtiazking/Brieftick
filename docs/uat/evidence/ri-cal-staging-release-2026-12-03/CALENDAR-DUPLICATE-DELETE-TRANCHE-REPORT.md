# Regulatory Calendar — duplicate save / delete / confirm tranche (local)

**Date:** 2026-12-03  
**Scope:** Local corrections only — no staging deploy in this tranche.

## Root causes

| Defect | Root cause |
|--------|------------|
| Duplicate creates (Save / Enter) | Note, event, and reminder forms used async `submit` handlers with **no in-flight guard**; rapid clicks and repeated Enter issued parallel `POST /api/ri-lab/calendar/events` (or parallel demo writes). |
| Delete appears to need two attempts | After successful `DELETE`, **`reload` was not awaited**, so the dashboard and dedicated calendar could repaint from stale connected cache/embed until a second interaction forced refresh. Contributed to by **duplicate DB rows** from the save defect (one delete removed one row; a sibling duplicate remained). |
| Native `window.confirm` | Delete path in `bindManualCalendarActions` used **`window.confirm`** instead of the approved RI glass modal pattern. |
| CAL-LIFE rows in operational feed | `isOperationalUatHarnessCalendarRow` matched `CAL-UAT` / `CAL-SYNC` / `CAL-REM-UAT` but **not `CAL-LIFE-*`** from connected lifecycle acceptance (`hosted-calendar-connected-form-lifecycle.mjs`). |

No duplicate capture-phase delete listeners were found; both surfaces share `bindManualCalendarActions` on one root per surface.

## Corrections

- **`calendar-manual-events.js`:** Shared `bindCalendarFormSubmitGuard` (disable submit, label **Saving…**, single flight, restore on failure) on add/edit for note, event, reminder. Delete uses **`openCalendarDeleteConfirm`** (glass modal, entry title, kind-specific copy, **Deleting…**, inline errors). `afterManualChange` **awaits `reload()`**. Module-level `calendarDeletesInFlight` prevents parallel deletes.
- **`lab-calendar-manual.ts`:** Extend harness filter for `CAL-LIFE`, `Connected lifecycle`, `MANUAL-ACCEPT` (presentation filter only — DB unchanged).
- **Eval scripts:** Delete flows use glass confirm; rapid-save checks (presentation + connected); harness inventory script.

## Acceptance results (2026-12-03)

| Gate | Result |
|------|--------|
| `acceptance-ri-lab-calendar-manual.mjs` | **PASS** (10 checks, incl. `CAL-LIFE` exclusion) |
| `sync-design-lab-bundle.mjs` + `concept1-calendar-hydration-bootstrap-regression.mjs` | **PASS** |
| `calendar-manual-form-lifecycle-local.mjs` @ `127.0.0.1:3001` | **PASS** — rapid `requestSubmit` ×5 → 1 session row per kind; glass delete once; dashboard + dedicated |
| `list-calendar-uat-harness-inventory.mjs` @ candidate | **7** harness rows inventoried (not deleted) → `calendar-harness-inventory/HARNESS-INVENTORY.json` |
| `hosted-calendar-connected-form-lifecycle.mjs` @ candidate **before deploy** | **Expected FAIL** — rapid save **2 POSTs**; native confirm still on host; delete modal selectors timeout. Re-run after next **candidate** deploy bundles this tranche. |

### Commands (reference)

```text
node apps/platform/scripts/sync-design-lab-bundle.mjs
node apps/platform/scripts/acceptance-ri-lab-calendar-manual.mjs
node apps/platform/scripts/eval/concept1-calendar-hydration-bootstrap-regression.mjs
node apps/platform/scripts/eval/calendar-manual-form-lifecycle-local.mjs
node apps/platform/scripts/eval/list-calendar-uat-harness-inventory.mjs
node apps/platform/scripts/eval/hosted-calendar-connected-form-lifecycle.mjs
```

Evidence: `calendar-form-lifecycle-local/RESULT.json`, `calendar-harness-inventory/HARNESS-INVENTORY.json`.

## Preserved

Create/save/edit/reschedule, tenant APIs, P0 `15d11ee` hydration path, dashboard KPIs, modal styling, permissions — unchanged outside this tranche.