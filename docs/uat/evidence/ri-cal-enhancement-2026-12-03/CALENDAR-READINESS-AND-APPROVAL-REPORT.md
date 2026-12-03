# Regulatory Calendar — consolidated readiness & approval pack

**Date:** 2026-12-03  
**Tranche:** RI calendar completion (dashboard Add menu + operational backend workspace integration)  
**Staging deploy:** **Not performed** — await explicit migration, scheduler, and candidate promotion approvals below.

## Executive summary

| Workstream | Status |
|------------|--------|
| Dashboard `+ Add` (note / event / reminder) + full-page `#/calendar` | **Ready** — `browser-calendar-real-click-uat` **PASS** (genuine pointer clicks only) |
| Operational backend (from `b68e70d` baseline + visibility / `entry_kind`) | **Ready in codebase** — deterministic acceptance **PASS**; embedded PG RLS **PASS** |
| Remote migration | **Pending approval** — `20261202160000_ri_manual_calendar_events.sql` not applied |
| Reminder scheduler activation | **Pending approval** — cron entry not deployed |
| Connected persistence on staging | **Not claimed** until migration + `RI_LAB_CONNECTED_WRITES_ENABLED` hosted proof |
| Official staging / production | **Unchanged** — candidate `dpl_9FAjuxtrAxpzcAqrBrUKF9fwkUEd` not promoted |

## 1. UI acceptance (local presentation)

**Script:** `apps/platform/scripts/eval/browser-calendar-real-click-uat.mjs`  
**Evidence:** `BROWSER-CALENDAR-REAL-CLICK-UAT.json`, PNGs and traces in this folder.

Verified with real mouse / locator clicks (no `force`, no `evaluate(() => click())`):

- Dashboard: consecutive day selection, Today, session sync, `+ Add` menu (all three kinds), **Add note** modal.
- `#/calendar`: day selection, legend tones, selection sync from dashboard, `+ Add` menu, **Add reminder** modal.

**Root cause fixed (dashboard Add):** Concept 1 widget capture-phase routing — document-level bubble delegation was blocked by dashboard event boundaries; add trigger and menu items now handled via `calendar-add-menu-delegation.js` + `concept1-calendar.js` capture handlers. Static dialog imports (no lazy chunk) for menu actions.

## 2. Backend & RLS (local gates)

| Script | Result |
|--------|--------|
| `acceptance-ri-lab-calendar-manual.mjs` | PASS (7) |
| `acceptance-ri-lab-calendar.mjs` | PASS (41) |
| `acceptance-ri-lab-calendar-assurance.mjs` | PASS (78) |
| `acceptance-ri-lab-calendar-persistence-local.mjs` | PASS (5) — embedded PG |

**Embedded PG checks:** User B cannot see User A **personal** notes; can see **organisation** events; B cannot update A's personal row. Uses migration SQL + JWT shim (no remote staging).

**API permission model:** `calendar:read` / `calendar:write` on routes; personal visibility filtered in `listTenantCalendarEvents(..., viewerUserId)`.

## 3. Migration approval request

**File:** `apps/platform/supabase/migrations/20261202160000_ri_manual_calendar_events.sql`

| Topic | Detail |
|-------|--------|
| **Nature** | Additive — new `tenant_calendar_events`, `tenant_calendar_event_audit`, enum value `CALENDAR_REMINDER` |
| **Affected existing objects** | `tenant_notification_type` enum only (new value) |
| **Tenant isolation** | FK `organisation_id`; RLS `is_active_member`; personal vs organisation visibility policies |
| **Rollback** | Drop audit trigger/function, audit table, events table (documented in migration footer and `MIGRATION-ASSURANCE-REPORT.md`) |
| **Safety** | No change to regulatory registers, derived deadline builders, or dashboard widgets |

Full assurance narrative: `docs/uat/evidence/ri-cal-006-010/MIGRATION-ASSURANCE-REPORT.md` (updated for `entry_kind` / `visibility` in assurance script).

**Approver action:** Authorise non-destructive apply to **staging** Supabase only, with pre-apply backup per FORGENIQ policy.

## 4. Scheduler approval request

**Reuse:** Existing internal cron pattern + `createTenantNotification` (no new paid services).

| Item | Proposal |
|------|----------|
| **Route** | `GET|POST /api/internal/ri-calendar/reminder-tick` |
| **Auth** | `Authorization: Bearer ${CRON_SECRET}` |
| **Schedule** | `0 7 * * *` UTC daily (see `SCHEDULER-PROPOSAL.md` for BST note) |
| **Frequency / accuracy** | Daily batch; occurrence keys `{date}:{offsetMin}` dedup in `reminders_delivered` |
| **Infrastructure cost** | One Vercel cron invocation/day + existing notification writes (negligible vs current platform cron) |
| **Protected behaviour** | Derived regulatory events remain read-only; scheduler skips soft-deleted rows |

**Local validation (post-migration):** `node ./scripts/local-dev/calendar-reminder-tick.mjs`

**Approver action:** Authorise `vercel.json` cron entry for **forgeniq-platform-staging** only.

## 5. Candidate deployment approval (after 3 & 4)

Deploy **once** to `forgeniq-platform-staging` when:

1. Migration applied and smoke-verified on staging.
2. Scheduler enabled or consciously deferred with documented risk.
3. Hosted UAT objective: Users A/B/C real-click calendar + connected CRUD smoke (not in this local pack).

**Do not** promote to official customer staging or production without separate approval.

## 6. Explicitly out of scope / unchanged

- Market Intelligence, Clerk config, paid AI extraction
- Dashboard widget set (35), KPIs, styling
- Remote staging DB (no apply in this tranche)
- Historical unrelated platform audits

## 7. Recommended approval sequence

1. Approve migration SQL apply (staging).  
2. Approve scheduler cron (staging).  
3. Single consolidated platform deploy to `forgeniq-platform-staging`.  
4. Hosted real-click UAT + connected write smoke.  
5. Consolidated milestone sign-off before official staging promotion.