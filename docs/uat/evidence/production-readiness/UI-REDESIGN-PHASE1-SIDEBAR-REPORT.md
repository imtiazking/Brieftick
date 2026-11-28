# UI redesign Phase 1 — sidebar (pending visual approval)

**Scope:** Sidebar icons, styling, collapse rail toggle, hover/tooltips, collapsed icon rail only.  
**Not deployed** to official staging or production (approval required).  
**No new npm dependency** — Lucide-style outlined SVGs inlined in `nav-icons.js` (ISC-compatible strokes).

## Modified files (sidebar scope only)

| File | Why |
|---|---|
| `design-lab/regulatory-intelligence/js/nav-icons.js` | Professional 18px outlined icon set + chevrons |
| `design-lab/regulatory-intelligence/js/shell-navigation.js` | Per-item icon keys (structure/labels unchanged) |
| `design-lab/regulatory-intelligence/js/shell-nav-preferences.js` | Rail toggle chevrons + tooltip labels |
| `design-lab/regulatory-intelligence/js/app.js` | Edge rail toggle markup (sidebar inner HTML only) |
| `design-lab/regulatory-intelligence/css/ri.css` | Sidebar-scoped Linear-style rows + Regology rail button |
| `apps/platform/design-lab-bundle/...` | Synced via `sync-design-lab-bundle.mjs` (deploy bundle) |
| `apps/platform/scripts/acceptance-design-lab-sidebar-phase1.mjs` | Static sidebar contract tests |
| `apps/platform/scripts/eval/design-lab-sidebar-phase1-screenshots.mjs` | Evidence capture |

No backend, API, routing, header, dashboard, or calendar rail logic changed.

## Regression

| Test | Result |
|---|---|
| `acceptance-design-lab-sidebar-phase1.mjs` | PASS |
| `acceptance-ri-design-lab-terminal.mjs` (scrollbar contract) | 56/56 PASS |
| `design-lab-browser-smoke.mjs` | PASS (14 routes) |

## Visual evidence

Folder: `docs/uat/evidence/sidebar-redesign-phase1-<date>/`  
`01-sidebar-before-reference.png` copied from pre-change nav evidence where available.

## Awaiting approval

Visual review of screenshots vs Linear/Regology references before staging promote.