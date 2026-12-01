# WDG-016 / WDG-017 — candidate completion

**Date:** 2026-12-01  
**Git revision:** `1de8dc8`  
**Candidate deployment:** `dpl_5wABVaTo5Ezo2LT5FxhEQM1KHaxK`  
**Fallback (approved operational dashboard):** `dpl_ELoDorJZ6CDX2AeXXR4dwxfyqokt`  
**Official staging:** unchanged (`dpl_42muYo7EF68TiggQYoX7CQFkd72E`)  
**Candidate URL:** https://candidate-staging.forgeniq.com/design-lab/regulatory-intelligence/index.html#/dashboard

## WDG-016 — Findings & Triage expandable navigation

Complete. Nested sidebar group under Regulatory Intelligence with seven operational triage routes, parent → All Findings, chevron expand/collapse, auto-expand on child routes, persisted preference, collapsed flyout support, 18px / 1.75 stroke semantic icons.

## WDG-017 — Persistent active filter highlighting

Complete. Reusable `.ri-filter-chip` / `.is-selected` gold active pattern for verification and approval filters; optimistic selection; hash query sync (`vf` / `af`) for refresh and back/forward; regulatory vs UAT verification remain separate.

## Hosted acceptance (User B)

- Nest present, 7 children, active path `triage/ai-findings`, parent `#/triage/all`
- Default filter All selected
- Verified (regulatory) selected with hash `?vf=VERIFIED`
- Verified (UAT) selected with hash `?vf=VERIFIED_UAT`; prior selection cleared
- Operational Concept 1 dashboard preserved (8 KPIs, customise root)

## Screenshots

- `01-triage-nav-expanded.png`
- `02-triage-nav-collapsed-flyout.png`
- `03-filters-default-all.png`
- `04-filters-verified-regulatory.png`
- `05-filters-verified-uat.png`

## Confirmations

- Market Intelligence unmodified
- Official staging and production untouched
- Wider redesign not started
