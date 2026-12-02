# WDG-DEF widget correction checkpoint (local — pending authorised deploy)

**Tranche:** Remaining five corrections after WDG-DEF-001–009 investigation  
**Deploy:** None (local bundle sync only)  
**Backend:** Reuses existing APIs only — no migrations, no new routes  

## Code touchpoints

| Area | Files |
|------|--------|
| Consultation Tracker binding | `connected-catalogue.js` (`GET /consultations` on bootstrap), `concept1-connected-widgets.js` (`consultationDeadlineBucketsFromTracker`), `concept1-carousel-data.js` (`consultation-deadlines` slide) |
| Obligation–control zero / % | `concept1-connected-widgets.js` (`noObligationsToAssess`, coverage % only if denominator > 0), `concept1-carousel-data.js` |
| Evidence inventory vs linkage | `concept1-connected-widgets.js` (`evidenceCoverageRows`), `concept1-carousel-data.js` |
| Risk severity fallback label | `concept1-charts.js` (`renderConcept1RiskSeverityDistribution`), `concept1-row4-data.js` (slide title/sub) |
| Organisation scope | `dashboardOrganisationScope`, `organisationScopeFootnote`; probe `WIDGET-DATA-COUNTS-BY-ORG.json` |

## Behavioural acceptance (connected mode)

1. **Consultation deadlines** — Buckets from **`GET /api/ri-lab/consultations`**; dedupe by `publicationId`; footnote cites Consultation Tracker (not catalogue `consultation_deadline` alone).
2. **Obligation-to-control** — **0 obligations → message “No obligations to assess.”** No 0% coverage bar. Percent row only when obligation count > 0.
3. **Evidence coverage** — Shows **register inventory** count separately; with 0 obligations, explains inventory ≠ obligation coverage (e.g. 10 artefacts, 0 obligations).
4. **Risk panel** — If no numeric matrix: slide title **“Risk severity distribution”**; wrapper explicitly **not** a 5×5 heatmap.
5. **Org scope** — Widget footnotes include **selected organisation name/id** from session; hosted counts probed per **A/B/C** (not User-C-only).

## Pre-deploy gates (local)

```text
npm run sync:design-lab
node apps/platform/scripts/eval/ri-ops-001-dashboard-connected-regression.mjs
node apps/platform/scripts/eval/probe-dashboard-widget-counts.mjs   # optional hosted read-only
```

## Hosted verification (after next candidate deploy)

- Sign in as each test org; confirm footnotes match active organisation.
- Consultation slide: compare bucket totals to Consultation Tracker list (`#/horizon/consultations`).
- Evidence slide with 10 governance artefacts + 0 obligations: inventory message, no false “100% coverage”.
- Risk panel: severity fallback labelled; matrix only when likelihood×impact present.

## Evidence artefacts

- [`WIDGET-DATA-COUNTS-BY-ORG.json`](WIDGET-DATA-COUNTS-BY-ORG.json) — per-persona organisation-scoped counts (run probe when candidate reachable).
- [`WDG-DEF-CONSOLIDATED-REPORT.md`](WDG-DEF-CONSOLIDATED-REPORT.md) — original nine-widget investigation.