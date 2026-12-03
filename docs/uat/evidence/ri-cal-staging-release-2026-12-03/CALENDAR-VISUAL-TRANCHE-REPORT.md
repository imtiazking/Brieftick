# Regulatory Calendar — consolidated visual tranche report

**Date:** 2026-12-03  
**Scope:** Local only (stable review **port 3001**). **No staging deploy** in this tranche.  
**P0 baseline preserved:** commit `15d11ee628daadbeb3fe7da266bac42489ebd815` (no hydrate-time calendar refresh / catalogue contention).

## Local review URLs

| Surface | URL |
|--------|-----|
| Dashboard Concept 1 | `http://127.0.0.1:3001/design-lab/regulatory-intelligence/index.html?mode=presentation&v=5e8d4f4232d2#/dashboard-concepts/1` |
| Dedicated calendar | `http://127.0.0.1:3001/design-lab/regulatory-intelligence/index.html?mode=presentation&v=5e8d4f4232d2#/calendar` |

Use `?mode=presentation` for unauthenticated visual review; authenticated UAT uses `FORGENIQ_CAL_LOCAL_REVIEW=0` and User A via `staging-user-sessions.mjs`.

---

## Root causes and corrections

| # | Defect | Root cause | Correction |
|---|--------|------------|------------|
| 1 | Transparent **+ Add** menu over events | In-widget menu clipped / low-opacity glass | **Portaled** `ri-cal-add-menu--portaled` on `document.body`; RI-DS opaque panel; right-align under trigger; viewport flip; outside-click / Escape (`calendar-add-menu-delegation.js`, `ri-reg-calendar-page.css`) |
| 2 | Transparent note / reminder / event modals | Modals inside widget stack; nested `<dialog>` for events | **`openBodyCalendarDialog`** (`calendar-modal-shell.js`): viewport-centred `dialog.ri-cal-modal`, dimmed backdrop, scroll lock, focus restore |
| 3 | **Add Event** did nothing (dashboard) | Portaled menu clicks failed `root.contains(item)`; event path used broken nested dialog in `ensureManualCalendarDialog` | Document capture for portaled kind clicks; all three flows use body modal shell; `entry_kind: 'event'` (`calendar-manual-events.js`) |
| 4 | **Full calendar** link inert | Concept 1 workspace repaint dropped widget click listeners; text-node click targets broke `ev.target.closest` | **Document capture** `installCalendarDashNavDelegation()` (`calendar-nav-shared.js`, eager import from `calendar-add-menu-delegation.js`); widget handler normalises click target (`concept1-calendar.js`) |
| 5 | Surface inconsistency | Duplicate menu/modal behaviour | Shared delegation, modal shell, manual-event APIs on **both** `[data-c1-cal-root]` and `[data-ri-reg-calendar]` |
| 6 | CAL-SYNC under Regulatory developments | `groupDayEvents()` treated `manual`/`event` as developments | Manual, note, reminder, event → **Notes and events** (`calendar-intelligence-shared.js`) |
| 7 | UAT harness rows in operational feed | Harness records stored as real manual rows | `isOperationalUatHarnessCalendarRow()` + API filter before expand (`lab-calendar-manual.ts`, `app/api/ri-lab/calendar/route.ts`) — **no deletes** |
| 8 | Navigation state loss | No handoff between surfaces | `sessionStorage` `ri-cal-dash-handoff` (ym, selected, category) (`calendar-nav-shared.js`, `regulatory-calendar-page.js`) |

---

## Design system components reused

- **RI-DS menu:** `ri-ds-menu__panel` / `ri-ds-menu__item` (portaled **+ Add**).
- **RI-DS modal shell:** aligned with publication / obligation terminal patterns (`calendar-modal-shell.js`, `ri-reg-calendar-page.css`).
- **Form primitives:** `tplBtn`, connected manual-event forms (`calendar-manual-events.js`).
- **Shared calendar intelligence:** filters, grouping, day detail (`calendar-intelligence-shared.js`).

No bespoke calendar-only dropdown or modal design was introduced.

---

## Automated verification

| Test | Result | Evidence |
|------|--------|----------|
| `concept1-calendar-hydration-bootstrap-regression.mjs` | **PASS** | `concept1-calendar-hydration-bootstrap-regression.json` |
| `calendar-add-modal-visual-local.mjs` (local presentation, genuine Playwright clicks) | **PASS** | `calendar-visual-tranche/RESULT.json` |

Visual UAT confirms: opaque dropdown (`rgba(6,10,18,0.97)`, `z-index: 12100`); centred modals (≈422×516–776px); `#/calendar` navigation with selected date preserved (`2026-10-11` in this run).

---

## Screenshots (10)

All under `docs/uat/evidence/ri-cal-staging-release-2026-12-03/calendar-visual-tranche/`:

1. `01-dashboard-add-dropdown.png`
2. `02-dashboard-add-note-modal.png`
3. `03-dashboard-add-event-modal.png`
4. `04-dashboard-add-reminder-modal.png`
5. `05-dedicated-add-dropdown.png`
6. `06-dedicated-add-note-modal.png`
7. `07-dedicated-add-event-modal.png`
8. `08-dedicated-add-reminder-modal.png`
9. `09-full-calendar-navigation.png`
10. `10-categorised-day-detail.png`

---

## Remaining limitations (for your manual acceptance)

1. **Presentation vs connected:** Local visual script uses `?mode=presentation`; full operational CRUD/persistence against tenant APIs should be re-checked under **authenticated** review (`FORGENIQ_CAL_LOCAL_REVIEW=0`, User A on port 3001 or staging when you approve deploy).
2. **Event form fields:** This tranche wires **end date**, **all-day**, and **visibility** into the existing manual-event API; explicit **start/end time pickers** and a separate **event category** control are not added where the backend schema has no distinct fields (form still matches current operational API).
3. **Sidebar highlight:** `#/calendar` uses standard `syncNavActive`; not separately re-tested in this script run — confirm in manual pass.
4. **Dedicated page “Add event” primary button:** `data-ri-reg-cal-add-manual` remains a shortcut to the same event dialog in addition to **+ Add** (no duplicate backend).
5. **Browser cache:** After bundle sync, use `?v=5e8d4f4232d2` (current dist hash) or hard-refresh so `js/dist/app.js` is not stale (`immutable` cache in dev).

---

## Files touched (summary)

**Design Lab / bundle mirror:**  
`calendar-add-menu-delegation.js`, `calendar-nav-shared.js`, `calendar-modal-shell.js`, `calendar-manual-events.js`, `calendar-intelligence-shared.js`, `concept1-calendar.js`, `regulatory-calendar-page.js`, `css/ri-reg-calendar-page.css`

**Platform API (no migration):**  
`lib/ri/lab-api/lab-calendar-manual.ts`, `app/api/ri-lab/calendar/route.ts`

**Tooling:**  
`scripts/eval/calendar-add-modal-visual-local.mjs`, `scripts/eval/concept1-calendar-hydration-bootstrap-regression.mjs`, `scripts/sync-design-lab-bundle.mjs`

---

## Deployment

**Not performed** per tranche policy. Ready for your manual acceptance on port 3001; staging promotion only after you sign off dropdown, three modals, Full calendar navigation, and categorisation.