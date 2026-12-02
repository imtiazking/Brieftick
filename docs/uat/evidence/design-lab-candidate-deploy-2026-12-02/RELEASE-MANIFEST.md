# Design-only candidate release manifest

**Authorised:** 2026-12-02  
**Scope:** Approved Design Lab presentation + **`69b773c`** closeout (CUST-001, DS-002).

## Included

- Git **`69b773c`** — RI ops integration closeout
- Functional parity documentation
- Derived regulatory calendar only (`GET /api/ri-lab/calendar`)
- All pre-redesign `/api/ri-lab` backends (unchanged on staging DB)

## Excluded (verified in tree, not UI-hidden)

- Git **`b68e70d`** reverted by **`b156fcc`**
- No `POST/PATCH/DELETE /api/ri-lab/calendar/events`
- No `/api/internal/ri-calendar/reminder-tick`
- No `20261202160000_ri_manual_calendar_events.sql`
- No `calendar-manual-events.js` in bundle

## Pre-deploy local checks

| Check | Result |
|-------|--------|
| `acceptance-ri-lab-calendar.mjs` | 41/41 PASS |
| `acceptance-phase-8-design-lab-views-imports.mjs` | PASS |
| `acceptance-phase-8-design-lab-adapter-contract.mjs` | PASS |
| `sync:design-lab` | No `calendar/events` in bundle graph |

## Deploy policy

- `FORGENIQ_CANDIDATE_ONLY=1`
- `FORGENIQ_RI_OPS_AUTHORIZED_RELEASE=1`
- Official staging alias **not** promoted
- No database migration apply