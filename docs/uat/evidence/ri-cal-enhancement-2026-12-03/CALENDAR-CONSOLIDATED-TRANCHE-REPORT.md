# Calendar consolidated tranche — 2026-12-03

## Scope

Single local tranche addressing manual UAT failure on candidate `dpl_9FAjuxtrAxpzcAqrBrUKF9fwkUEd`: unreliable date selection, dashboard/regulatory calendar Add menu, legend colours, and restoration of operational manual-calendar backend from `b68e70d` (prepared only — **no staging migration or scheduler applied**).

**Out of scope (unchanged):** official staging promotion, production, Clerk, Market Intelligence, paid AI, per-defect deploys.

---

## Root cause (interaction)

| Issue | Finding |
|-------|---------|
| False automated PASS | `browser-calendar-interaction-verify.mjs` used `force: true` / `element.click()` — not representative of real pointer behaviour. |
| Dashboard date clicks | Masonry absolute layout could leave a taller neighbour intercepting hits; detail repaints did not re-pack the grid; hydration could skip re-binding add-menu opts when `c1CalBound` was already set. |
| Dedicated calendar | `is-reg-cal-select-open` could leave `pointer-events: none` on the layout; month grid delegation was host-scoped; `syncMonthYearSelects` could throw when select controllers were absent. |
| Dashboard `+ Add` (residual) | Design Lab bundle splits `calendar-manual-events` into an async chunk not always loaded on `#/dashboard`; global delegation and capture handlers added; **dashboard widget Add menu still does not open in local real-click UAT** (full page `#/calendar` Add menu **does** open). |
| Legend “all green” | Tone classes were scoped to `.ri-dash-c1-cal__cell--event` in `dashboard-concepts.css` only; dedicated page legend had no tone rules. |

---

## Corrections implemented (local)

### Interaction & UI (design-lab → synced bundle)

- **Dashboard calendar:** unified capture-phase click routing; connectivity-driven `paintWorkspace({ force: true })`; masonry `requestConcept1MasonryRelayout` after detail/grid repaint; `z-index` / `isolation` on `.ri-dash-c1-cal`; add-menu capture + global delegation refactors.
- **Regulatory calendar page:** root-level day delegation; pointer-lock reset on bind; safe `syncMonthYearSelects`; legend tone CSS on `.ri-reg-calendar-page`.
- **Tests:** `browser-calendar-real-click-uat.mjs` (genuine Playwright clicks, screenshots, traces); legacy verifier updated to use mouse clicks (no `force` / DOM `.click()` shortcuts).
- **App entry:** eager `calendar-manual-events` import so reminder/add modules initialise with the shell.

### Backend (from `b68e70d`, workspace only)

Restored (not applied to remote DB):

- Migration: `apps/platform/supabase/migrations/20261202160000_ri_manual_calendar_events.sql`
- APIs: `app/api/ri-lab/calendar/events` (+ `[id]`), `internal/ri-calendar/reminder-tick`
- Services/libs: `tenant-calendar-events.ts`, lab calendar manual/write/reminders, scheduler, permissions, calendar route integration
- Acceptance scripts: `acceptance-ri-lab-calendar-manual.mjs`, `acceptance-ri-lab-calendar-assurance.mjs`
- Evidence pack: `docs/uat/evidence/ri-cal-006-010/*` (permissions, migration assurance, scheduler proposal, recurrence notes)

---

## Genuine test results (local)

| Gate | Result | Evidence |
|------|--------|----------|
| `npm run dev:health` | **PASS** | `http://127.0.0.1:3000` |
| `browser-calendar-real-click-uat.mjs` (`FORGENIQ_CAL_LOCAL_REVIEW=1`) | **PASS** (date selection) | `docs/uat/evidence/ri-cal-enhancement-2026-12-03/BROWSER-CALENDAR-REAL-CLICK-UAT.json`, PNGs, `trace-local.zip` |
| Consecutive dashboard date picks | **PASS** | Gold highlight + heading updates for days 3, 7, 15 and Today (see screenshots) |
| Full `#/calendar` | **PASS** | Sync, selection, legend colours (4 distinct), Add menu |
| Dashboard widget `+ Add` | **FAIL** (local) | `dashAddMenu.menuOpen: false` — full-page Add works; tracked for bundle-load tranche |
| Hosted candidate `dpl_9FAj…` | **Not re-deployed** | Awaiting one consolidated deploy after your review |
| Users A/B/C authenticated hosted | **Not run this tranche** | Run after consolidated deploy: `FORGENIQ_UAT_BASE_URL=https://candidate-staging.forgeniq.com node scripts/eval/browser-calendar-real-click-uat.mjs` |
| DB persistence (connected save/refresh) | **Blocked** | Requires approved migration on staging |

**Prior misleading PASS on candidate:** `BROWSER-CALENDAR-INTERACTION-VERIFY.json` (2026-12-02) — do **not** use for sign-off.

---

## Approvals required (explicit — not executed)

### 1. Database migration

- **File:** `20261202160000_ri_manual_calendar_events.sql`
- **Assurance:** `docs/uat/evidence/ri-cal-006-010/MIGRATION-ASSURANCE-REPORT.md`
- **Action when approved:** apply to **staging** only via approved Supabase workflow; then run `acceptance-ri-lab-calendar-manual.mjs` / `acceptance-ri-lab-calendar-assurance.mjs`.

### 2. Reminder scheduler

- **Proposal:** `docs/uat/evidence/ri-cal-006-010/SCHEDULER-PROPOSAL.md`
- **Tick route:** `app/api/internal/ri-calendar/reminder-tick/route.ts`
- **Local runner:** `scripts/local-dev/calendar-reminder-tick.mjs`
- **Action when approved:** configure Vercel cron / external scheduler for staging; no production until programme sign-off.

---

## Deployment discipline

- **No** incremental candidate deploy in this turn.
- **Next step when you authorise:** one consolidated deploy to `forgeniq-platform-staging` (candidate alias) with UAT objective: Users A/B/C real-click script + manual spot-check of dashboard `+ Add` after bundle fix.
- Official staging `dpl_42muYo7EF68TiggQYoX7CQFkd72E` unchanged.

---

## Preserved

Dashboard Concept 1 layout, 35 widgets, 8 KPIs, yellow caption removal, non-calendar dashboard behaviour.