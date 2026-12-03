# Calendar manual form — connected lifecycle release

| Field | Value |
| --- | --- |
| **Commit** | `2aa325b53774644d21e6269c346bbeb77ab3af35` |
| **Candidate URL** | https://candidate-staging.forgeniq.com |
| **Deployment ID** | `dpl_9EmV4NzkVwLG97niaHXi7uADnTsz` |
| **Official staging** | Unchanged (`dpl_42muYo7EF68TiggQYoX7CQFkd72E` @ staging-app.forgeniq.com) |
| **Harness tag** | `CAL-LIFE-1796309252711` |
| **Verified (connected UAT)** | 2026-12-03T14:53:05Z |

## Pre-deploy (local)

| Gate | Result |
| --- | --- |
| `concept1-calendar-hydration-bootstrap-regression.mjs` (P0) | **PASS** |
| `calendar-manual-form-lifecycle-local.mjs` (presentation smoke) | **PASS** (6 journeys) |

## Post-deploy connected acceptance (User A, authenticated browser + API)

Harness: `apps/platform/scripts/eval/hosted-calendar-connected-form-lifecycle.mjs`

Each journey: **Create (POST 201)** → **refresh (GET operational)** → **Edit (PATCH 200, same `manualEventId`)** → **reschedule date** → **Delete (DELETE 200)** → **gone from API**. Empty-title save stays in modal (HTML5 validation).

| Journey | DB lifecycle | Tenant row IDs (create → same on patch/delete) |
| --- | --- | --- |
| Dashboard note | **PASS** | `a4b777f9-13de-4662-b1e2-4e1b01e0f1f2` |
| Dashboard event | **PASS** | `3e116401-c49e-4682-bcae-a157361d23ad` |
| Dashboard reminder | **PASS** | `28a13685-ecf2-4bb6-93ec-935026455fc6` |
| Dedicated calendar note | **PASS** | `2e85d49d-53f3-48c1-9548-1c8aa16df23f` |
| Dedicated calendar event | **PASS** | `37f6ee90-b1f3-41f4-80a0-aa7d85107bf7` |
| Dedicated calendar reminder | **PASS** | `b196ae87-c91e-42ff-8ce3-0c1e92348b66` |

**Duplicate check:** each create/edit step asserted exactly **one** operational manual row for the title (no duplicate rows on update).

**Unsuccessful save:** empty note title — dialog remained open (`save_validation_blocks_empty` **PASS**).

**Post-deploy smoke:** authenticated smoke **20/20 PASS** on candidate during deploy. Unauthenticated design-lab smoke advisory only (expected without Clerk).

## Evidence files

- `calendar-form-lifecycle-local/RESULT.json` — presentation regression
- `calendar-connected-form-lifecycle/RESULT.json` — latest harness output (authoritative operational run: tag above)
- `CALENDAR-FORM-SAVE-ROOT-CAUSE.md` — save/edit defect analysis
- `docs/eval/STAGING-P3-PROVISION-ENGINE-DEPLOY-2026-11-22.json` — candidate-only deploy record

## Scope preserved

Visual tranche (modals, + Add menu, full calendar nav, categorisation), P0 hydration guard, existing calendar API/backend, KPI widgets, yellow caption removal — no migrations, Clerk, MI, or official staging promotion in this release.