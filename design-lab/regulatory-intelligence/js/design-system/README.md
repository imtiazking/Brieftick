# FORGENIQ shared design system (RI / Risk & Controls)

Premium shared UI for Regulatory Intelligence and later Risk & Controls reuse.

## Scope

- **In scope:** RI Design Lab shared components and local showcase.
- **Out of scope:** Market Intelligence, public marketing website, approved operational dashboard redesign.

## Approved baseline

- Operational dashboard Concept 1 remains under `../dashboard-concepts/`.
- Do not restyle `#/dashboard` through this package unless separately authorised.

## Phase A — component showcase (local only)

URL (with repo-root static server):

`http://localhost:3000/design-lab/regulatory-intelligence/design-system/showcase/`

Covers DS-001 through DS-015. Demonstration content only. Not linked from operational navigation.

## Components

| Module | Categories |
| --- | --- |
| `components/select.js` | DS-002 / DS-003 |
| `components/date-picker.js` | DS-005 |
| `showcase-app.js` | Interactive demos for DS-001…DS-015 |
| `css/ri-design-system.css` | Scoped `.ri-ds-*` styles |

CSS is prefixed with `.ri-ds` / `.ri-ds-*` so it cannot leak into Market Intelligence or unintentionally restyle the approved dashboard.

Liquid Glass tokens are mirrored from approved Concept 1 (`dashboard-concepts.css`: `--c1-glass-*`, widget panels, Widget Library search). Showcase ambient matches the operational dashboard canvas; operational pages are unchanged.

## Status

| Surface | Status |
| --- | --- |
| Premium search bars | Showcase ready |
| Selection / multi-select | Showcase ready |
| Filters / segmented controls | Showcase ready (WDG-017 gold pattern) |
| Date controls | Showcase ready |
| Buttons / forms / badges | Showcase ready |
| Tables / pagination | Showcase ready |
| Tabs / modals / drawers | Showcase ready |
| Loading / empty / error | Showcase ready |
| Premium hyperlinks / record titles (DS-016) | Showcase ready |
| Operational page migration | Not started — await Gate A approval |
