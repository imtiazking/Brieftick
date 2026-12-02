# RI-CAL-006–010 — Regulatory Calendar enhancements (local programme)

**Preserved:** candidate `dpl_HZwxiZGdK4RijVQjgUrc3247mxfo`, closeout `69b773c`, design baselines `5218a08` / `7834995`.  
**This tranche:** local implementation + review only — **no deploy, push, or remote DB apply**.

## Investigation summary (existing stack)

| Layer | Current behaviour |
|-------|-------------------|
| **GET** `/api/ri-lab/calendar` | Derives events from publications, obligations, impacts, actions via `buildLabCalendar` + `calendar-parity.mjs` (IDs `CAL-P-*`, `CAL-O-*`, …). |
| **Design Lab** | `#/calendar` (`regulatory-calendar-page.js`) + dashboard widget (`concept1-calendar.js`, `connected-calendar.js`). |
| **Data** | No persisted calendar table — deadlines are **read-only projections** of tenant registers + catalogue. |
| **Notifications** | `tenant_notifications` + admin insert path; types include `DEADLINE`. |

## Feature mapping

| ID | Capability | Implementation |
|----|------------|----------------|
| **RI-CAL-006** | Manual create | `POST /api/ri-lab/calendar/events` + UI “Add manual event” |
| **RI-CAL-007** | Edit / delete manual | `PATCH` / `DELETE` …/events/:id` (UUID only; `derived_calendar_immutable` for `CAL-*`) |
| **RI-CAL-008** | Reminders | `reminder_offsets_minutes` on row; `processManualCalendarReminders` on GET calendar (best-effort, idempotent) |
| **RI-CAL-009** | Recurrence | `recurrence_rule` JSON; expanded in `expandManualEventsToLabCalendar` |
| **RI-CAL-010** | Ownership + record link | `owner_user_id`, optional `linked_record_type` + `linked_record_id` (validated against tenant tables) |

Manual events: `eventSource: 'manual'`, badge **Manual**, kind `manual`.  
Derived events: `eventSource: 'derived'`, `editable: false`.

## Approvals required (not applied remotely)

1. **Migration:** `apps/platform/supabase/migrations/20261202160000_ri_manual_calendar_events.sql`  
   - Table `tenant_calendar_events`  
   - Optional enum value `CALENDAR_REMINDER` on `tenant_notification_type`  
2. **Permissions:** `calendar:read` (VIEWER), `calendar:write` (ANALYST) — wired in `permissions.ts` and product entitlements.  
3. **Infrastructure:** Reminder fan-out on GET is acceptable for lab; production may want scheduled job / Vercel cron (documented, not built here).

## Local verification

```text
cd apps/platform
node ./scripts/acceptance-ri-lab-calendar.mjs
node ./scripts/acceptance-ri-lab-calendar-manual.mjs
npm run sync:design-lab
npm run dev
```

**Review URL:** http://127.0.0.1:3000/design-lab/regulatory-intelligence#/calendar (signed-in User C or local Clerk session).

Until migration is applied to your local/staging DB, manual CRUD returns `calendar_manual_events_migration_required`; derived calendar continues to work.

## Regression scope

- Existing `acceptance-ri-lab-calendar.mjs` (unchanged derived semantics).  
- New `acceptance-ri-lab-calendar-manual.mjs` (merge, recurrence, immutability).