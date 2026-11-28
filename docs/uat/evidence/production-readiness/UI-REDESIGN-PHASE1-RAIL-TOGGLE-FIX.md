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

## Staging

- **Candidate only** — official `staging-app.forgeniq.com` unchanged until approval.