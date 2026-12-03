# Regulatory Calendar — final manual acceptance pack

**Date:** 2026-12-03  
**Candidate URL:** https://candidate-staging.forgeniq.com  
**Deployment ID:** `dpl_6aPPpbSHdE55drZqhRQEarChbqwL`  
**Git:** `34f963484dc03b3cbe0aff0c0c31ed1d34a8b887`  
**Official staging:** unchanged (`dpl_42muYo7EF68TiggQYoX7CQFkd72E`)

## Released changes (`34f9634`)

| Item | Detail |
|------|--------|
| Dashboard refresh (`7d0991e` + sync) | `refreshConnectedDashboardCalendar`, store `subscribe`, dual-surface reload after CRUD |
| Calendar data scope | Calendar-only **90-day lookback** + forward window anchor; `dataScope=operational` strips `uat_authorised` derived rows |
| Reminder verify tooling | `hosted-calendar-reminder-verify.mjs`, `calendar-reminder-tick-once.mjs` |
| Targeted UAT | `hosted-calendar-dashboard-sync-uat.mjs` |

## 1. Dashboard refresh — verified

**Evidence:** `HOSTED-CALENDAR-DASHBOARD-SYNC-UAT.json` — **PASS**  
API create on `#/calendar` → navigate `#/dashboard` → day detail lists new org event **without manual browser refresh**.

**Prior evidence (still valid):** `HOSTED-CALENDAR-OPERATIONAL-ACCEPTANCE.json`, `BROWSER-CALENDAR-REAL-CLICK-UAT.json` (Users A/B/C).

## 2. Regulatory calendar data scope — investigated & corrected

### Cause

| Factor | Effect |
|--------|--------|
| Forward-only window (`from` = today) | Past publication effective / consultation / overdue dates fell outside the window → **zero derived** in some sessions |
| `dataScope=operational` | Correctly excludes **authorised UAT** tenant actions (7 due today on staging); `dataScope=all` included them |
| Catalogue publications | Always **operational** (`dataProvenance: catalogue`); not UAT |

### Fix (calendar API only)

- `resolveCalendarApiRange`: anchor = today, **90-day lookback**, forward end = today + window  
- Explicit filter: `operational` response omits `dataProvenance === 'uat_authorised'` derived events  
- **No change** to global register `dataScope` partitioning used elsewhere on the dashboard

### Post-deploy probe (User A, window 90)

| scope | total | derived (approx.) | from → to |
|-------|-------|-------------------|-----------|
| `operational` | 233 | 232 | `2026-09-04` → `2027-03-03` |
| `all` | 242 | 241 | same range |

Difference ≈ **9** UAT-authorised action rows excluded from operational — expected.

## 3. Reminder delivery — partial verification

| Check | Result |
|-------|--------|
| Cron config | `0 7 * * *` → `/api/internal/ri-calendar/reminder-tick` (unchanged, Hobby plan) |
| Route auth | Previously verified **401** without bearer |
| Authorised tick from automation | **Blocked** — Vercel CLI `env run` cannot inject **production secrets** locally (“Define them in a local .env file”) |
| In-app notifications (User A) | **0** `CALENDAR_REMINDER` at verification time (deploy completed **after** today’s 07:00 UTC cron) |
| Test event created | `[CAL-REM-UAT-…]` personal reminder (may be cleaned manually) |

### Scheduler limitations (for acceptance)

- **Frequency:** one hosted run per day at **07:00 UTC** (not time-of-day precision).  
- **Offsets:** `reminder_offsets_minutes` treated as **whole days** (`offset / 1440`); same-day `[0]` only fires when the tick runs on the event’s calendar day in the event timezone.  
- **Next automated tick:** **07:00 UTC** on the day after deploy (or add `CRON_SECRET` to local `.env.local` once and run `calendar-reminder-tick-once.mjs` via `vercel env run`).

## 4. Evidence index

| File | Status |
|------|--------|
| `CONSOLIDATED-STAGING-RELEASE-REPORT.md` | Prior tranche |
| `HOSTED-CALENDAR-OPERATIONAL-ACCEPTANCE.json` | PASS (reused) |
| `BROWSER-CALENDAR-REAL-CLICK-UAT.json` | PASS (reused) |
| `HOSTED-CALENDAR-DASHBOARD-SYNC-UAT.json` | **PASS** (this tranche) |
| `HOSTED-CALENDAR-REMINDER-VERIFY.json` | FAIL — `CRON_SECRET` not available locally |
| Migration / backend | Prior authorised apply + local acceptance (unchanged) |

## 5. Outstanding for manual sign-off

1. **Reminder end-to-end:** Confirm at **next 07:00 UTC** cron or run authorised tick once with `CRON_SECRET` in `.env.local`.  
2. **Optional:** Delete stray `[CAL-REM-UAT]` / `[CAL-UAT]` titles if visible in your tenant.  
3. Calendar subject to your **final manual acceptance** on candidate only — no official staging promotion.