# Operational Concept 1 dashboard — candidate completion

**Date:** 2026-12-01  
**Approved design baseline:** tag `ri-local-design-approved-2026-12-01` @ `5218a08` (supersedes `ri-concept1-design-approved-2026-12-01` @ `180bcd9` for local presentation scope)  
**Approved Concept 1 fallback deployment:** `dpl_DKAybDQrKnfDStzpJ6xQ1aX19cZw`  
**Integration revision:** `52098db`  
**Candidate deployment:** `dpl_ELoDorJZ6CDX2AeXXR4dwxfyqokt`  
**Candidate URL:** https://candidate-staging.forgeniq.com/design-lab/regulatory-intelligence/index.html#/dashboard  
**Official staging:** unchanged (`dpl_42muYo7EF68TiggQYoX7CQFkd72E`)

## Live data

Hosted User B session on candidate:

- Concept 1 operational shell (`data-c1-operational=1`)
- Eight journey KPIs
- Headline: `345 publications in staging catalogue`
- Freshness: connected staging
- No demonstration-scenario tags
- External calendar rail hidden
- Customise workspace present

## Remaining data gaps (honest empty / unavailable, not fabricated)

- Full tenant regulatory calendar API on the dashboard widget (layout + empty reason when unavailable)
- Composite regulatory exposure index (explicitly marked unavailable / proposed)
- Some GRC coverage charts remain count-based when register detail is not on the dashboard summary API

## Market Intelligence

`design-lab/market-intel` unmodified. Concept styling remains in `dashboard-concepts.css` scoped to Concept 1.

## Tests

- `acceptance-design-lab-dashboard-phase2.mjs` PASS
- `local-operational-concept1-smoke.mjs` PASS
- `design-lab-browser-smoke.mjs` PASS
- `acceptance-ri-triage-screens.mjs` PASS (updated for Concept 1)
- Hosted authenticated smoke PASS (post-deploy)
- `hosted-operational-concept1-dashboard.mjs` PASS
