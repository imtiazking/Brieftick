# Calendar duplicate-save / delete — candidate deploy acceptance

| Field | Value |
|--------|--------|
| Product commit | `4758fdd` — duplicate-save guard, glass delete, CAL-LIFE operational filter |
| Harness commit | `185bd90` — hosted acceptance tags + real Save clicks |
| Candidate deployment | `dpl_HCzdDekpBLPwyCwac4q8V19iKrYk` |
| Candidate URL | https://candidate-staging.forgeniq.com |
| Official staging | **Unchanged** — `staging-app.forgeniq.com` → `dpl_42muYo7EF68TiggQYoX7CQFkd72E` (alias restored after prod deploy) |
| Evidence | `calendar-connected-form-lifecycle/RESULT.json` (2026-12-03T18:38:20Z) |

## Confirmed (hosted, connected DB, genuine UI)

| Requirement | Result |
|-------------|--------|
| Five rapid **mouse** clicks on Save → **one POST**, **one DB row** | **PASS** (`rapid_save_single_post`, `rapid_save_single_db_row`) |
| Five **Enter** presses → **one POST**, **one DB row** | **PASS** (`rapid_enter_single_post`, `rapid_enter_single_db_row`) |
| Slow API (~1.6s) → **one POST**, **one DB row** | **PASS** (`slow_api_single_post`, `slow_api_single_db_row`) |
| Glass delete modal + cancel preserves | **PASS** (`delete_modal_headline`, `dashboard_note_delete_cancel_preserves`) |
| One confirm → **one DELETE**, immediate UI removal (dashboard all kinds + dedicated note/reminder) | **PASS** (`*_single_delete_request`, `*_ui_delete_immediate`, `*_api_deleted`) |
| `test2…` user-style title visible in operational feed | **PASS** (`harness_user_title_visible`) |
| `CAL-LIFE-*` harness hidden from operational (DB preserved) | **PASS** (`harness_cal_life_hidden_operational`, `rapid_harness_hidden_operational`) |
| Run self-cleanup (no `CAL-ACCEPT` / `CAL-LIFE` rows left in all scope) | **PASS** (`acceptance_self_cleanup`) |
| P0 bootstrap regression (local pre-deploy) | **PASS** |

## Operational journeys (6)

| Journey | Result |
|---------|--------|
| dashboard_note / event / reminder | **PASS** |
| dedicated_note / reminder | **PASS** |
| dedicated_event | **FAIL** — flaky dedicated UI after refresh (`dedicated_event_ui_persist_refresh`); API create/persist OK |

## Local gates

- `acceptance-ri-lab-calendar-manual.mjs` — PASS  
- `calendar-manual-form-lifecycle-local.mjs` — PASS (presentation, including rapid submit)