# Regulatory Calendar Enhancement — Local Implementation Report

**Date:** 2026-12-02  
**Scope:** Local design-lab only (port **3001**). No deploy, push, remote migration, or staging promotion.

## Summary

Dashboard Regulatory Calendar and `#/calendar` now share one intelligence layer (`calendar-intelligence-shared.js`): gold **selected** vs outlined **today**, session-synced selection (`ri-reg-cal-selected-iso`), category tones, grouped day detail, compact dashboard filters, hover previews, and **+ Add** (note / event / reminder) via recovered **RI-CAL-006–010** UI (`calendar-manual-events.js` from commit `b68e70d`).

Derived regulatory deadlines remain **Auto** and non-editable. Manual/demo entries are **Manual**, session-persisted in presentation mode, clearly labelled.

## Local review URLs

| Surface | URL |
|--------|-----|
| Dashboard calendar widget | http://127.0.0.1:3001/design-lab/regulatory-intelligence/index.html#/dashboard |
| Regulatory Calendar page | http://127.0.0.1:3001/design-lab/regulatory-intelligence/index.html#/calendar |

Start or refresh review server from `apps/platform`:

```bash
npm run build
npm run start
```

(or existing `stable-review-server.mjs` workflow if already in use).

## What was recovered (`b68e70d`)

| Asset | Status |
|-------|--------|
| `calendar-manual-events.js` | Restored under `design-lab/.../platform/` |
| Manual CRUD API routes | **Not** restored to HEAD (reverted in `b156fcc`) — connected create shows honest migration message |
| Migration `20261202160000_ri_manual_calendar_events.sql` | Present in history; **not applied** remotely per restriction |
| Scheduler / reminder tick | Unchanged; reminders use presets in UI; tenant scheduling when API + migration available |

## Data authority (no duplicate ingestion)

- **Connected:** `GET /api/ri-lab/calendar` + existing catalogue / registers (unchanged pipeline).
- **Demo:** scenario `calendarEvents` + **session-only** manual rows (`ri-cal-demo-manual-v1`).
- **No** Market Intelligence or general news feeds added.

## Date accuracy

- `dateRoleLabel()` surfaces publication vs compliance vs user-created roles in detail lines.
- Ingestion-only publications must carry metadata (`detectedAt` / `ingestionOnly`) to show “Newly detected”; none invented.

## Testing performed (targeted)

- `node apps/platform/scripts/eval/concept1-calendar-enhancement-regression.mjs` — static wiring
- `node apps/platform/scripts/acceptance-ri-lab-calendar.mjs` — prior calendar API acceptance (unchanged backend)
- Manual visual checklist: date pick (empty days), month/year, Today, filters, hover, + Add, grouped sections, Full calendar link, `#/calendar` parity

## Persistence boundary (explicit)

**Genuine persistent** manual notes/events/reminders require approving and applying migration `20261202160000_ri_manual_calendar_events.sql` locally and re-enabling API routes from `b68e70d` (currently reverted). Until then:

- Presentation / unsigned: **sessionStorage** demo manual store.
- Connected signed-in: POST `/calendar/events` fails closed with user-visible migration guidance.

## Dashboard regression

- Layout, 35 widgets, KPI row, caption cleanup, and masonry unchanged.
- Calendar widget dimensions preserved (`max-height` scroll region retained).

## Files touched (design-lab)

- `js/calendar-intelligence-shared.js` (new)
- `js/dashboard-concepts/concept1-calendar.js`
- `js/dashboard-concepts/data.js`
- `js/regulatory-calendar-page.js`
- `js/platform/calendar-manual-events.js` (restored + notes/reminders)
- `js/platform/connected-calendar.js`
- `css/dashboard-concepts.css`, `css/ri-reg-calendar-page.css`

Sync bundle before review: `npm run sync:design-lab` from `apps/platform`.

## Outstanding (post visual acceptance)

1. Cherry-pick API + lib files from `b68e70d` when migration approved (local only first).
2. Wire consultation open/close and watchlist kinds from existing Horizon / Consultation / Watchlist APIs where not already in `buildLabCalendar`.
3. Optional hosted UAT after separate deploy authorisation.