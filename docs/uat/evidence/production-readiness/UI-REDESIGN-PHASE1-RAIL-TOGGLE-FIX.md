# Phase 1 — rail toggle visibility fix (candidate)

**Date:** 2026-11-28  
**Scope:** Sidebar collapse/expand control only (no other Phase 1 styling changes).

## Root cause

The rail toggle lived inside `.ri-sidebar`, which used `overflow-x: hidden` and `overflow-y: auto`. The scrollbar and overflow clipping cut off the edge-mounted control (`right: -13px`).

## Fix

- Added `.ri-sidebar__scroll` around `.ri-sidebar__nav`; scrolling and dark scrollbar styles apply to the inner shell only.
- `.ri-sidebar` uses `overflow: visible`, flex column layout, and `isolation: isolate`; toggle `z-index: 40`.
- Preserved gold hover, positioning (`right: -13px`), and all other approved sidebar CSS.

## Local verification

- `acceptance-design-lab-sidebar-phase1.mjs` — PASS
- `design-lab-sidebar-phase1-screenshots.mjs` — PASS (`hit`, `straddlesBoundary`, `scrollShell`)

Evidence PNGs: `docs/uat/evidence/sidebar-redesign-phase1-2026-11-28/11–13*.png`

## Staging (candidate only)

| | |
|---|---|
| **Commit** | `3dd5002` |
| **Candidate deployment** | `dpl_42muYo7EF68TiggQYoX7CQFkd72E` |
| **Review URL** | https://candidate-staging.forgeniq.com/design-lab/regulatory-intelligence/index.html#/dashboard |
| **Official staging** | Unchanged (`dpl_2s6PgLJt3qVhGxQ6HbAEw2owMYna` on `staging-app.forgeniq.com`) |

Pre-promote gates: promote QA **63/63**, authenticated smoke **19/19**, browser smoke **13/13** on candidate.

## Official promotion (2026-11-29)

**Approved.** Alias promoted to `staging-app.forgeniq.com` and `candidate-staging.forgeniq.com`. Post-promote verification **19/19** auth, **13/13** browser, **1/1** post-deploy orchestrator.

Detail: [UI-REDESIGN-PHASE1-RAIL-TOGGLE-PROMOTION-REPORT.md](./UI-REDESIGN-PHASE1-RAIL-TOGGLE-PROMOTION-REPORT.md)