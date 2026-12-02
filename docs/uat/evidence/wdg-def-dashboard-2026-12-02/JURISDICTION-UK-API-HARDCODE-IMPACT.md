# Jurisdiction hardcode impact (WDG-DEF pre-deploy gate)

## Authoritative regulator → jurisdiction mapping

The dashboard **connected** jurisdiction widget uses `design-lab/regulatory-intelligence/js/data/reference-regulators-snapshot.js` via `publicationJurisdictionLabel()`:

1. `designLabRegulatorId` on the publication → snapshot row `jurisdiction`
2. Else regulator acronym → snapshot `jurisdiction`
3. Else regulator name match
4. Else `Other regulator · {acronym}` or `Jurisdiction unresolved`

This is the intended operational mapping for multi-jurisdiction catalogues (UK, US, GCC, DIFC, ADGM, International, etc.).

## Backend source of truth gap

`apps/platform/lib/ri/lab-api/lab-publication-view.ts` sets **`jurisdiction: 'UK'`** on every `LabPublicationView` returned to the RI lab APIs (~line 374). That value is **not** derived from regulator metadata or publication scope.

## Wider RI surface impact (no backend change in this tranche)

| Surface | Behaviour | Risk |
|--------|-----------|------|
| Concept 1 **Regulatory Jurisdictions** widget (connected) | Uses `publicationJurisdictionLabel()` — **mitigated** | Low on dashboard |
| Concept 1 jurisdictions (demo / disconnected) | `p.jurisdiction \|\| regulator` — shows **UK** from API | Medium in demo mode |
| `operational-views.js` publication detail | `p.jurisdiction \|\| 'UK'` | **High** — non-UK regulators may display as UK |
| `regulatory-calendar-catalogue.js` | `r.jurisdiction \|\| '—'` | Medium — often UK or em dash |
| Other consumers of lab publication JSON | Read `jurisdiction` field directly | Medium |

## Recommendation (future tranche, out of scope here)

Populate `jurisdiction` from the same regulator reference used in Design Lab (or DB regulator jurisdiction column) in `lab-publication-view.ts`. Until then, connected dashboard jurisdiction counts should be treated as **corrected on the widget only**; publication detail and calendar labels may still read UK.

## Verification (this tranche)

- Spot-check: publications with US/Saudi/UAE regulators on connected dashboard map to snapshot jurisdictions, not a flat UK bar.
- Document only — **no** lab-api or migration changes in WDG-DEF 001–018 deploy.