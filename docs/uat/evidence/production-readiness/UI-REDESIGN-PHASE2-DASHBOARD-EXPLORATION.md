# Phase 2 — Dashboard design exploration (candidate only)

**Date:** 2026-11-29  
**Sidebar/header baseline:** unchanged (`ri.css`, `app.js`, `shell-navigation.js`, `nav-icons.js`, `shell-nav-preferences.js`)  
**Operational dashboard:** `#/dashboard` unchanged (`viewDashboard`).

## Candidate preview URLs

Base: `https://candidate-staging.forgeniq.com/design-lab/regulatory-intelligence/index.html`

| Concept | URL |
|--------|-----|
| Comparison index | `#/dashboard-concepts` |
| 1 — Premium Command Centre | `#/dashboard-concepts/1` |
| 2 — Enterprise Minimalist | `#/dashboard-concepts/2` |
| 3 — Regulatory Intelligence Terminal | `#/dashboard-concepts/3` |
| 4 — Modern Enterprise GRC | `#/dashboard-concepts/4` |
| 5 — Executive Intelligence | `#/dashboard-concepts/5` |

Not linked from sidebar navigation. Staging authentication applies.

## Design comparison summary

| # | Approach | Advantages | Disadvantages | Proposed widgets (not in live data) |
|---|----------|------------|-------------|-------------------------------------|
| 1 | Navy/gold command centre, serif headline, emerald spark bars | Executive presence; clear KPI strip | Heavier visual weight | Regulatory exposure index; full trend API |
| 2 | Linear-style compact metrics + two-column feed | Daily operational clarity | Less “board-ready” drama | — |
| 3 | Mono terminal grid, dense panels | Fast scanning for analysts | Can feel busy on small viewports | — |
| 4 | Rounded GRC cards, modular grid | Familiar enterprise GRC pattern | Less distinctive brand | — |
| 5 | Spacious Playfair hero + headline metrics | Board / CRO narrative | Lower information density | Connected FORGENIQ Read; exposure index |

Shared data: `buildDashboardExplorationModel()` mirrors operational dashboard sources (catalogue, triage, approvals, obligations, feed, calendar when demo).

## Evidence

Screenshots: `docs/uat/evidence/dashboard-phase2-2026-11-29/` (comparison index, each concept expanded/collapsed, wide + responsive).

## Modified file inventory

| File | Purpose |
|------|---------|
| `js/dashboard-concepts/*.js` | Data model, layouts, comparison index |
| `css/dashboard-concepts.css` | Isolated preview styling (main workspace only) |
| `js/views.js` | Route `dashboard-concepts` only |
| `js/router.js` | Register route for lab router |
| `js/calendar-rail-policy.js` | Calendar rail parity with dashboard on concept routes |
| `index.html` | Link concept stylesheet |
| `apps/platform/scripts/acceptance-design-lab-dashboard-phase2.mjs` | Scope guard |
| `apps/platform/scripts/eval/design-lab-dashboard-phase2-screenshots.mjs` | Evidence capture |

## Tests

| Check | Result |
|-------|--------|
| `acceptance-design-lab-dashboard-phase2.mjs` | PASS (protected sidebar files unchanged) |
| `design-lab-dashboard-phase2-screenshots.mjs` | PASS (rail toggle + concepts 1–5) |

## Candidate deployment (verified 2026-11-29)

| | |
|---|---|
| **Git** | `3866ffe` (includes `933c7a4` concepts + connectivity gate fix) |
| **Candidate deployment** | `dpl_C6R1pMhsNLNfzVjsNHmTSqYJAxtC` |
| **Hosted auth verification** | **6/6 PASS** (`hosted-dashboard-phase2-concepts.mjs`, User A) |
| **Screenshots (hosted)** | `docs/uat/evidence/dashboard-phase2-candidate-2026-11-29/` |

**Root cause fixed:** Phase 2 never reached candidate (`933c7a4`); connectivity gate blocked previews when backend session pending.

## Approval gate

**Candidate staging only** until visual approval. No official promote, no replacement of `#/dashboard`, no production, no Phase 2 implementation beyond previews.