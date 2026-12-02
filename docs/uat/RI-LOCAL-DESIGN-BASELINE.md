# RI local design baseline — regression guard

**Baseline tag:** `ri-local-design-approved-2026-12-01` @ `5218a08`  
**Supplementary (RI-DS-029 Scenario dropdown):** `ri-scenario-ds029-approved-2026-12-01` — additive only; does not move the 1 Dec baseline tag.  
**Approval register:** [RI-LOCAL-DESIGN-ACCEPTANCE-REGISTER.md](./RI-LOCAL-DESIGN-ACCEPTANCE-REGISTER.md)

## Intent

Protect the formally approved local Design Lab presentation layer (Concept 1 dashboard, Regulatory Calendar, DS-002 toolbar selects, sidebar/customise chrome) from unintended visual or interaction regressions during later backend or migration work.

## Authoritative sources

| Layer | Location |
| --- | --- |
| Design Lab source | `design-lab/regulatory-intelligence/` |
| Served bundle | `apps/platform/design-lab-bundle/regulatory-intelligence/` |
| Calendar page only | `js/regulatory-calendar-page.js`, `css/ri-reg-calendar-page.css`, `js/regulatory-calendar-catalogue.js` |
| DS-002 select (shared; calendar uses `flyout: fixed`) | `js/design-system/components/select.js` |
| Review lifecycle | `apps/platform/scripts/local-dev/stable-review-server.mjs` |

## Required checks before UI-breaking changes

1. `npm run dev:health:review` (≤ 5 s probes on port 3001).  
2. `node apps/platform/scripts/local-dev/review-acceptance-ri-ds.mjs` (bounded HTTP + HTML stamp checks).  
3. Manual smoke on **3001**: `#/dashboard` (customise + KPIs), `#/calendar` (five dropdowns expanded, regulator search, date popover).

## Do not

- Deploy this baseline to Vercel or promote to staging **solely** from this tag without a separate release decision.  
- Treat this baseline as approval of connected tenant APIs or production data integrity.  

## Restore visual baseline locally

```bash
git checkout ri-local-design-approved-2026-12-01 -- design-lab/regulatory-intelligence
cd apps/platform && npm run sync:design-lab
```

Then rebuild review only if hosted bundle must match: `FORGENIQ_REVIEW_FORCE=1 npm run dev:stable`.