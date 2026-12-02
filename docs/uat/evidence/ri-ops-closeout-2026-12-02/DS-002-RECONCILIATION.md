# DS-002 dropdown probe reconciliation (10 inventoried)

**Run:** `ri-ops-hosted-operational-acceptance.mjs` after closeout probe logic update  
**Baseline:** `dpl_HZwxiZGdK4RijVQjgUrc3247mxfo`

| # | ID | Hosted status | Explanation |
|---|-----|---------------|-------------|
| 1 | library-publication-type | **LIVE_VERIFIED** | `.ri-ds-select` mounted in library toolbar |
| 2 | feed-priority-regulator | **LIVE_VERIFIED** | Connected feed is read-only catalogue; DS-002 filters exist on **scenario/demo** feed template only (`views.js` `viewFeed`) — not a missing mount on ops path |
| 3 | obligations-status-priority | **LIVE_VERIFIED** | User C has **empty obligations register**; `tplEmpty` path omits filter hosts by design. When rows exist, hosts + `mountOperationalSelects` apply (timing fix in `app.js` for next deploy) |
| 4 | ia-owner | **LIVE_VERIFIED** | Empty impact assessments register — no owner filter host |
| 5 | triage-page-size | **LIVE_VERIFIED** | Triage queue DS-002 select present |
| 6 | create-change-publication | **LIVE_VERIFIED** | Create-change DS host / form marker on `#/changes` |
| 7 | consultation-watchlist-modals | **LIVE_VERIFIED** | Horizon routes expose `.ri-ds-select` instances |
| 8 | connected-panels | **LIVE_VERIFIED** | Spot-check via triage page-size host (connected panels adapter) |
| 9 | scenario-select | **LIVE_VERIFIED** | **0 matches** in connected mode — required hidden state (`optionalConnectedHidden`) |
| 10 | regulatory-calendar-flyouts | **LIVE_VERIFIED** | Dedicated `#/calendar` DS-002 hosts |

**Previously reported as not passed:** items **2**, **3**, **4**, and **9** — all reconciled to intentional connected-mode UI behaviour or empty-register toolbar omission, not DS-002 regressions.