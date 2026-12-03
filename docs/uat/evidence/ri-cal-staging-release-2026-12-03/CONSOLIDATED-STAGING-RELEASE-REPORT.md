# Regulatory Calendar — consolidated staging operational release

**Date:** 2026-12-03  
**Candidate review:** https://candidate-staging.forgeniq.com  
**Official staging:** unchanged (`staging-app.forgeniq.com` — not promoted)

## Git

| Commit | Purpose |
|--------|---------|
| `dd0d962` | Primary calendar operational release (backend, UI, migration file, cron, UAT scripts, evidence) |
| `8591f0b` | Build fix — `LabCalendarEvent` manual metadata types (unblocked Vercel build) |
| *(pending push)* | Dashboard calendar cache refresh after CRUD; hosted UAT hardening (recurrence API, catalogue race wait) |

Branch: `feature/ri-classification-triage`

## 1. Database migration

- **Project:** `forgeniq-ri-staging` (`lhgzdicffkhaaykzthep`)
- **Migration:** `20261202160000_ri_manual_calendar_events` only (additive)
- **Result:** Applied successfully; tables `tenant_calendar_events`, `tenant_calendar_event_audit` with RLS (`select|insert|update|delete` + audit `select`)
- **Safety:** No destructive steps; no modification of existing regulatory register rows

## 2. Reminder scheduler

- **Cron:** `GET/POST /api/internal/ri-calendar/reminder-tick` — schedule `0 7 * * *` (daily 07:00 UTC) in `apps/platform/vercel.json`
- **Function:** `maxDuration` 120s; reuses existing notification infrastructure
- **Hosted check:** Route returns **401** without `Authorization: Bearer` (route protected)
- **Limitation:** End-to-end reminder **delivery** not invoked from local automation — Vercel does not expose `CRON_SECRET` to `env pull`. Live deduped delivery expected at scheduled cron on candidate (Hobby plan — single daily tick, no extra paid services)

## 3. Consolidated deployment

| Field | Value |
|-------|--------|
| Status | `CANDIDATE_ONLY` (official alias protected) |
| Deployment ID | `dpl_EBiDxXsHp8nA5L4J1a5oDdzQ2SSj` |
| Preview URL | https://forgeniq-platform-staging-p0ub3086o-imis-projects-8e15dca0.vercel.app |
| Candidate alias | https://candidate-staging.forgeniq.com |
| Git at deploy | `8591f0be8813cb43d2340bd2c7fa6c8df9c9f4a4` |
| Protected official | `dpl_42muYo7EF68TiggQYoX7CQFkd72E` |
| Authenticated smoke | PASS on candidate |
| First deploy attempt | **Failed** — TypeScript build (`entryKind` on `LabCalendarEvent`); corrected in `8591f0b` and redeployed |

**Environment confirmed:** `RI_LAB_CONNECTED_WRITES_ENABLED` and `CRON_SECRET` present on `forgeniq-platform-staging` (Production).

## 4. Hosted operational acceptance (Users A/B/C)

**Script:** `apps/platform/scripts/eval/hosted-calendar-operational-acceptance.mjs`  
**Evidence:** `HOSTED-CALENDAR-OPERATIONAL-ACCEPTANCE.json`, `BROWSER-CALENDAR-REAL-CLICK-UAT.json`  
**UAT tag:** `[CAL-UAT-2026-12-03T03-10-12-877Z]` (records cleaned up after run)

| Area | Result |
|------|--------|
| Connected writes | PASS — POST 201 |
| CRUD (note, org event, recurrence, patch) | PASS |
| Persistence after refresh | PASS |
| Dashboard day detail (after catalogue load) | PASS |
| Personal note privacy (B) | PASS — hidden from B |
| Org visibility (B) | PASS |
| Cross-user patch denial (B on A personal) | PASS — 403 |
| Derived regulatory events (C, `dataScope=all`) | PASS — 7 derived |
| Real-mouse browser UAT A/B/C | PASS |
| Reminder tick route | PASS — 401 unauthenticated |

## 5. Preserved scope

- Dashboard Concept 1 layout (35 widgets / 8 KPIs), existing regulatory backend, no Market Intelligence, no Clerk changes, no production or official staging promotion, no paid AI.

## 6. Remaining limitations (for manual acceptance)

1. **Reminder notifications:** Not manually fired in this run; verify after 07:00 UTC cron or with authorised `CRON_SECRET` POST to candidate tick endpoint.
2. **Dashboard widget refresh:** Post-CRUD live refresh committed locally (`refreshConnectedDashboardCalendar`); candidate build `8591f0b` relies on catalogue load race — UAT waits for `/api/ri-lab/calendar` on dashboard navigation. Optional follow-up candidate deploy for the refresh JS.
3. **Operational calendar window:** `dataScope=operational` may show **0** derived deadlines while manual entries appear; derived catalogue items visible under `dataScope=all` (7 events on staging tenant).

## 7. Outcome

**Candidate operational release is ready for your final manual acceptance** on https://candidate-staging.forgeniq.com — automated gates above are green; reminder delivery is the main item to confirm on-host outside this automation run.