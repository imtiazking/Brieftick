# Browser calendar interaction — investigation report

**Date:** 2026-12-02  
**Candidate deployment:** `dpl_EGuQLvr1W7LcXXZEWeS8FSyYXubH` @ `226f08a` (caption-only tranche)

## Candidate staging — calendar enhancements deployed?

**No.** Hosted bundle does not contain `calendar-intelligence-shared`, `data-c1-cal-today`, or `c1CalBound` hydration markers. Calendar intelligence work exists **only in local working tree** (uncommitted).

## Browser tests (authenticated User C)

Evidence: `BROWSER-CALENDAR-INTERACTION-VERIFY.json`

| Surface | Result | Observed |
|---------|--------|----------|
| **Dashboard calendar widget** | **FAIL** | `data-c1-cal-bound` never set (`bound: false`); date clicks do not change selection or gold highlight; month/today/filter/add controls absent (pre-enhancement build) |
| **Regulatory Calendar `#/calendar`** | **PASS** | Date `2026-12-13` selects with gold highlight; detail panel updates |

## Root cause (dashboard)

`initCustomize()` in `concept1-customize.js` called `hydrateConcept1DashboardCalendar()` only inside `paintWorkspace()`. On the normal operational path the masonry grid is already in the DOM, so init took the `else` branch (masonry only) and **skipped calendar hydration**. Day cells rendered as static HTML with no click handlers.

## Fix applied (local only)

When `[data-c1-grid]` already exists:

- `initConcept1Carousels()`
- `hydrateConcept1DashboardCalendar(root)`

Additional: calendar cell `pointer-events: auto` and `cursor: pointer` on event days.

## Status

| Environment | Dashboard calendar interactive? | Notes |
|-------------|--------------------------------|-------|
| Candidate staging | **No** (verified) | Needs commit + candidate deploy |
| Local 3001 (with fix, synced bundle) | **Expected yes** after connected session loads | Unauthenticated browser hits “Connecting…” — use signed-in session or deploy to candidate for hosted proof |

## Next step for hosted acceptance

One candidate-only deploy bundling: hydration fix + calendar intelligence tranche + `browser-calendar-interaction-verify.mjs` must **PASS** on `https://candidate-staging.forgeniq.com` before reporting dashboard calendar as working.