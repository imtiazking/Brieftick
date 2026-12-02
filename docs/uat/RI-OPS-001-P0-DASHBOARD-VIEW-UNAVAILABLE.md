# RI-OPS-001 (reopened P0) — Dashboard “View unavailable”

**Status:** Root cause confirmed · local fix applied · **candidate `dpl_69qmx…` still broken** until authorised redeploy  
**User reference:** `RI-ERR-mx64homi-9`  
**Symptom:** Connected catalogue ribbon active · full-page `View unavailable` · `FORGENIQ could not complete this action`  
**Introduced:** `da797bf` (2026-12-02 obligation-trend connected path) on candidate `dpl_69qmxdU9JRQMZZryjNYUAiSRmzFn`  
**Not present on:** prior candidate `dpl_FagucKw5uzgYiayLGoooVK6EHdqr` (pre-obligation-trend wiring)

## Root cause

During synchronous dashboard HTML generation, `buildIntelCarouselSlides()` in connected mode called:

```js
const cat = getConnectedCatalogue();
```

`getConnectedCatalogue(state)` dereferences `state.connectedCatalogue`. With `state === undefined` this throws:

`TypeError: Cannot read properties of undefined (reading 'connectedCatalogue')`

`renderViewSafe()` in `router.js` catches the exception and renders `viewErrorBoundary()` → **View unavailable** + `userMessageForCode(UNKNOWN_ERROR)` (“FORGENIQ could not complete this action”) + client ref `RI-ERR-*`.

### Why intermittent for users and smoke

1. Initial `#/dashboard` render often runs while `m.connected` is still false (catalogue hydrating) — the demo branch runs; no throw.
2. After `connected-catalogue` hydrate + `renderShell()` re-render, `m.connected === true` — the connected obligation-trend branch executes and throws.
3. Smoke/user may pass on timing windows where KPIs appeared before the fatal re-render, or fail when connected render wins the race.

No API schema mismatch, bundle staleness, or Clerk issue — pure client render bug.

## Affected files

| File | Change |
|------|--------|
| `design-lab/regulatory-intelligence/js/dashboard-concepts/concept1-carousel-data.js` | Pass `getState()` into `getConnectedCatalogue` on obligation trend path |
| `apps/platform/design-lab-bundle/…` (synced via `npm run sync:design-lab`) | Same |
| `apps/platform/scripts/acceptance-design-lab-dashboard-phase2.mjs` | Regression guard: forbid bare `getConnectedCatalogue()` |

## Corrective action

```js
const cat = getConnectedCatalogue(getState());
```

Preserves all 35 widgets, eight KPIs, calendar bindings, DS-002, and governance. Does not hide errors or disable widgets.

## Reproduction (pre-fix)

1. Authenticated session on candidate with connected catalogue ready (ribbon: connected catalogue · presentation scenarios not applied).
2. Open `#/dashboard` or refresh after catalogue load.
3. Browser console: `TypeError` on `connectedCatalogue`.
4. DOM: `h1` “View unavailable”, `data-retry-view`, reference `RI-ERR-*`.

## Verification (post-fix, local)

1. `npm run sync:design-lab` from `apps/platform`.
2. `node scripts/acceptance-design-lab-dashboard-phase2.mjs` — includes RI-OPS-001 guard.
3. Local `npm run dev` + repeated authenticated smoke (`staging-design-lab-authenticated-smoke.mjs`) — dashboard KPI row ≥ 8, no `View unavailable`, multiple refreshes / navigate away and back for personas A/B/C.

**Note:** Hosted candidate remains broken until an explicitly authorised deploy promotes the fix.

## Proposed recovery procedure

1. User approves consolidated candidate redeploy (same project `forgeniq-platform-staging`, candidate alias only).
2. `phase85h-deploy-staging-platform.mjs` with RI ops env flags; confirm bundle hash change on `concept1-carousel-data`.
3. Re-alias `candidate-staging.forgeniq.com` to new deployment.
4. Run authenticated smoke **3 consecutive passes** (A/B/C, dashboard refresh loop).
5. Leave official staging `dpl_42muYo7E…` untouched until separate promotion approval.

## Out of scope (per user)

No deploy, push, DB, Clerk, or production changes performed in this correction tranche.