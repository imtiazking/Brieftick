# FORGENIQ shared design system (RI / Risk & Controls)

Premium shared UI for Regulatory Intelligence and later Risk & Controls reuse.

## Scope

- **In scope:** RI Design Lab shared components, local showcases and page templates.
- **Out of scope:** Market Intelligence, public marketing website, approved operational dashboard redesign.

## Approved baseline

- Operational dashboard Concept 1 remains under `../dashboard-concepts/`.
- Do not restyle `#/dashboard` through this package unless separately authorised.
- **Phase A freeze:** `PHASE-A-APPROVED.md` @ git `2d25c70` (DS-001–016).

## Local review URLs

| Gate | URL |
| --- | --- |
| Phase A components | `/design-lab/regulatory-intelligence/design-system/showcase/` |
| Phase B page templates | `/design-lab/regulatory-intelligence/design-system/templates/` |

## Components

| Module | Categories |
| --- | --- |
| `components/select.js` | DS-002 / DS-003 |
| `components/date-picker.js` | DS-005 |
| `showcase-app.js` | Interactive demos for DS-001…DS-016 |
| `templates-app.js` | Phase B page template previews |
| `css/ri-design-system.css` | Scoped `.ri-ds-*` styles |

CSS is prefixed with `.ri-ds` / `.ri-ds-*` so it cannot leak into Market Intelligence or unintentionally restyle the approved dashboard.

## Status

| Surface | Status |
| --- | --- |
| DS-001–016 components | **Approved** (`2d25c70`) |
| Phase B page templates | Local preview — await Gate B approval |
| Operational page migration | Not started — await Gate B / Gate C |
