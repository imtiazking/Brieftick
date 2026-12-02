# Dashboard visual cleanup — consolidated review (2026-12-02)

**Scope:** Design Lab Concept 1 only — presentation copy and caption styling. **No** backend, database, deployment, or Market Intelligence changes.

## Summary

| Area | Outcome |
|------|---------|
| Yellow footnotes under widgets | Removed for connected (operational) mode; default captions are **muted grey** (`.ri-dash-c1-caption--muted`) |
| Register / data-source boilerplate | Removed from all 35 carousel slides |
| Organisation name repetition | Removed from widget captions (header remains source of truth) |
| Diagnostic copy | Removed (`accurate empty state`, staging/API wording in widget surfaces) |
| Essential warnings | **Amber only** when catalogue rows lack a published date (trend/type) or remediation actions are due within 7 days (compliance deadlines) |
| Empty states | Preserved in widget bodies (titles, messages, zero-count rows) — no redundant footer tag |
| Charts & totals | Unchanged calculation paths; publications type doughnut still reconciles to catalogue KPI total |
| Regulatory exposure slide | Renamed **Regulatory activity indicators** (widget catalog aligned) |
| Watchlist intelligence | Matches grouped by publication with match count; links preserved |
| Notifications (header bell) | Operational filter excludes authorised-UAT / test-pattern items (display only) |

## Widget coverage (35)

All slides are defined across `concept1-carousel-data.js` (intel, GRC, coverage) and `concept1-row4-data.js` (hotspots, risk matrix, emerging). Connected mode uses `connectedWidgetFootnote()` → **no** bottom caption unless demo/disconnected session.

**Caption exceptions (material only):**

1. **Regulatory change trend** — amber line when publications lack `published_date` (bars omitted).
2. **Publications by type** — same amber rule when undated catalogue items exist.
3. **Compliance deadlines** — amber line when `actionsDueSoon > 0` (included in Next 7 days bucket).

## Styling

- `concept1-widget-caption.js` — single renderer for chart footnotes (muted / amber / red / emerald).
- `dashboard-concepts.css` — `.ri-dash-c1-demo-tag` no longer uses amber border/background; amber reserved for `.ri-dash-c1-caption--amber`.

## Local verification

Run from `apps/platform`:

```text
npm run sync:design-lab
node scripts/eval/concept1-widget-footnote-cleanup-regression.mjs
node scripts/eval/concept1-dashboard-business-copy-regression.mjs
node scripts/eval/concept1-publication-type-regression.mjs
node scripts/eval/wdg-def-35-widget-acceptance.mjs
```

Evidence JSON: `WIDGET-FOOTNOTE-CLEANUP-REGRESSION.json` in this folder.

## Manual visual check (recommended)

1. Sign in → `#/dashboard` → step through each carousel panel (35 widgets).
2. Confirm **no** grey/amber bars under charts except the three warning cases above.
3. Confirm KPI strip and chart centres unchanged; Publications by type centre = Publications KPI.
4. Open notification bell — UAT watchlist test alerts should not dominate the list.