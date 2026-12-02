# WDG-DEF-010–018 — Dashboard data defects (local corrections)

**Date:** 2026-12-02  
**Deploy:** Candidate tranche after pre-deploy gate (001–018)  
**Candidate baseline:** `dpl_3i5iPZqtkDyqUFeSvaqRx2EtsuxH`  
**Evidence counts:** [`WIDGET-DATA-COUNTS-BY-ORG.json`](WIDGET-DATA-COUNTS-BY-ORG.json) (FORGENIQ AI Development — obligations 0, consultations tracker 3 / closing 0, evidence 10, watchlist matches 3, actionsDueSoon 9)

---

## Summary

| ID | Widget | Classification | Root cause | Local fix |
|----|--------|----------------|------------|-----------|
| WDG-DEF-010 | Regulatory implementation progress | **AGGREGATION_DEFECT** | Zero obls → “unavailable” | **Zero state**; status from `statusCode`/`status` when rows exist |
| WDG-DEF-011 | Regulatory consultations | **FRONTEND_INTEGRATION_DEFECT** | Catalogue `consultationDeadline` only | **Consultation Tracker API**; inventory vs closing dates |
| WDG-DEF-012 | Emerging regulatory themes | **INCORRECT_FILTER_OR_SCOPE** | Topic field = consultation/date copy | **`regulatoryThemes` only (connected)**; expanded consultation/date noise filter |
| WDG-DEF-013 | Regulatory jurisdictions | **INCORRECT_FILTER_OR_SCOPE** | Used `jurisdiction: UK` on all API rows | **Reference regulator map** (`designLabRegulatorId`) |
| WDG-DEF-014 | Obligation status doughnut | **AGGREGATION_DEFECT** | Dashboard summary KPI mix-in | **tenant-work lifecycle only**; zero state |
| WDG-DEF-015 | Regulatory exposure | **AGGREGATION_DEFECT** | “Proposed enhancement” copy | Removed in connected mode; label = register indicators |
| WDG-DEF-016 | Compliance deadlines | **INCORRECT_FILTER_OR_SCOPE** | Register rows missing `dueDate`; summary has 9 actions | **Calendar + register dates**; **Next 7 days** reconciled with `actionsDueSoon` (not footnote-only) |
| WDG-DEF-017 | Watchlist intelligence | **EXISTING_API_DATA_NOT_CONSUMED** | Raw matches without labels | **Enrich** via `publication_id` + `match_reason` |
| WDG-DEF-018 | Regulatory hotspots | **AGGREGATION_DEFECT** | Weight +2 per match looked like “6 matches” | Label **attention weights**; distinct match count in footnote |

---

## WDG-DEF-010 — Regulatory implementation progress

| # | Detail |
|---|--------|
| API | `GET /api/ri-lab/tenant-work` → `obligations[]` |
| Counts | **0** operational obligations |
| Root cause | Empty array rendered as unavailable |
| Fix | `renderConcept1ZeroState`; bars from obligation lifecycle when count > 0 |
| Backend | Already supports — no change |

## WDG-DEF-011 — Regulatory consultations

| # | Detail |
|---|--------|
| API | `GET /api/ri-lab/consultations` (bootstrap) |
| Counts | **3** tracker publications; **0** with `consultationClosingDate` |
| Root cause | Slide used catalogue `consultationDeadline` |
| Fix | `consultationTrackerListRows()`; zero state shows inventory vs closing |
| Note | Aligns with Consultation Deadlines slide (same register) |

## WDG-DEF-012 — Emerging regulatory themes

| # | Detail |
|---|--------|
| Data | `regulatoryThemes` / `topic` on catalogue view |
| Root cause | Consultation open/close phrases in `topic`; not a theme taxonomy |
| Catalogue vs tracker | Catalogue snippets may show dates while tracker has **0** closing fields on consultation rows (authoritative for consultations) |
| Fix | `regulatoryThemeCounts()` + `isThemeNoiseLabel()` |
| Backend | No fabricated themes |

## WDG-DEF-013 — Regulatory jurisdictions

| # | Detail |
|---|--------|
| API | Publications + `reference-regulators-snapshot.js` |
| Root cause | `LabPublicationView` sets `jurisdiction: 'UK'` for all rows (frontend must not trust for mixed regulators) |
| Fix | `publicationJurisdictionLabel()` / `jurisdictionPublicationCounts()` |
| Expected | UK + Saudi/DIFC/US rows split by regulator id, not 373× UK |

## WDG-DEF-014 — Obligation status (GRC doughnut)

| # | Detail |
|---|--------|
| Prior bug | `buildConcept1ObligationSegments` used findings, impacts, approvals |
| Fix | `buildConnectedObligationStatusModel()` — doughnut or zero state |
| GRC panel | Risk/controls slides unchanged (still register-backed) |

## WDG-DEF-015 — Regulatory exposure

| # | Detail |
|---|--------|
| API | No composite exposure index on dashboard summary |
| Fix | Hide `proposedWidgetNote` when connected; subtitle clarifies register indicators |

## WDG-DEF-016 — Compliance deadlines vs Priority Actions

| # | Detail |
|---|--------|
| Priority Actions | Dashboard summary `actionsDueSoon` = **9** (7-day horizon) |
| Compliance (prior) | Only register `dueDate` on hydrated rows → all buckets **0** |
| Fix | Merge calendar + register due dates; **Next 7 days** bucket adds `actionsDueSoon` when undercounted |
| Jurisdiction impact | [`JURISDICTION-UK-API-HARDCODE-IMPACT.md`](JURISDICTION-UK-API-HARDCODE-IMPACT.md) — dashboard mitigated; publication detail still shows API `UK` |

## WDG-DEF-017 — Watchlist intelligence

| # | Detail |
|---|--------|
| API | `GET /api/ri-lab/watchlists/matches` |
| Counts | **3** distinct matches |
| Fix | `enrichWatchlistMatches()` → regulator · title · link |

## WDG-DEF-018 — Regulatory hotspots

| # | Detail |
|---|--------|
| Counts | **3** watchlist matches; weights may sum > 3 |
| Fix | `connectedAttentionHotspotsWeighted()`; sub/footnote: **attention weights** |

---

## Dashboard consistency check (targeted)

| Pattern | Status |
|---------|--------|
| “Data not available” on genuine zero | **Addressed** on 010, 011, 012, 014, 017 (zero states) |
| Wrong entity in obligation doughnut | **Fixed** (014) |
| UK-only jurisdiction | **Mitigated** via regulator reference map (013) — API hardcode remains backend debt |
| Duplicate consultation paths | **Aligned** tracker vs catalogue in 011 + existing deadlines slide |
| Hotspots vs watchlist totals | **Labelled** (018 vs 017) |
| Developer “Proposed enhancement” | **Suppressed** connected (015, partials) |
| Generic “Match” labels | **Fixed** (017) |
| Misleading obligation % / 0% | Prior tranche (003) unchanged |
| Demo footnotes in connected | Retained only where `demoFoot(m)` explicitly for disconnected mode |

**Residual (documented, not fixed — frontend-only scope):** API `jurisdiction: 'UK'` on all publications; obligation–evidence links not on list view (004 uses inventory + obligation `evidenceIds` when present).

---

## Files touched

- `concept1-connected-widgets.js` (helpers)
- `concept1-row4-data.js` (010–013, 016–018)
- `concept1-carousel-data.js` (014–015)
- `partials.js` (015)
- Synced `apps/platform/design-lab-bundle/…`

## Local gates

- `npm run sync:design-lab` — OK  
- `ri-ops-001-dashboard-connected-regression` — PASS (7)

**Next step when authorised:** single candidate redeploy; manual acceptance on `https://candidate-staging.forgeniq.com`.