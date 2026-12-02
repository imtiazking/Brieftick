# Publication date coverage (dashboard investigation)

**Scope:** Display and charting only — no fabricated `publishedDate` values.

## How counts are produced

`analysePublicationPublishedDates()` runs on the in-memory catalogue loaded for the signed-in organisation (same population as the Publications KPI). For each row:

| Field checked | Use |
|---------------|-----|
| `publishedDate` | Primary — used for KPI trend bars and monthly volume |
| `display.detectedAt` | Ingestion/detected timestamp — reported when published date absent |
| `effectiveDate` | Regulatory effective date — not used as published date |
| `consultationDeadline` / structured consultation | Not used as published date |
| `metadata.provenance.retrievedAt` / `retrievedAt` | Source retrieval — reported only |

## Typical “148 missing” pattern

When the KPI shows the full catalogue (e.g. 212 publications) but the six-month trend sums fewer bars, the gap is usually:

1. **No `publication_date` on the catalogue record** — excluded from monthly publication bars (not backfilled).
2. **Detected-at only** — ingestion knows when the item was seen; product copy describes this for triage teams.
3. **No alternate timestamp in view** — requires source/metadata enrichment in a future backend tranche (out of scope here).

Runtime evidence is attached to `buildKpiReconciliationEvidence().publications.publicationDateInvestigation` when the operational dashboard loads.

## Chart behaviour

- **Publications by type:** Top types plus **Other**; centre total and percentages use the **full catalogue** count (KPI).
- **Regulatory change trend:** Publication bars count **published dates only**; footnote states how many catalogue rows lack a published date.