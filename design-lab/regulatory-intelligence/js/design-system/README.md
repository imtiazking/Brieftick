# FORGENIQ shared design system (RI / Risk & Controls)

Scaffold for the next design rollout. **Do not implement wider page redesigns here until separately approved.**

## Scope

- Regulatory Intelligence and Risk & Controls reuse.
- Market Intelligence and the public marketing website are **out of scope** — do not import MI routes, CSS, or components into this tree, and do not apply RI design tokens globally to MI.

## Approved baseline (Concept 1)

- Tag: `ri-concept1-design-approved-2026-12-01`
- Implementation lives under `../dashboard-concepts/` (Concept 1 modules).
- Operational route: `#/dashboard` via `renderOperationalConcept1Dashboard()`.

## Planned shared surfaces (future phases)

| Surface | Status |
| --- | --- |
| Premium search bars | Not started |
| Premium dropdowns / selection | Not started |
| Filters and date selectors | Not started |
| Data tables and registers | Not started |
| Buttons and form controls | Not started |
| Detail panels and modals | Not started |
| Review and approval workspaces | Not started |
| Loading and empty states | Partial — Concept 1 empty/unavailable patterns only |

## Reuse entry

Import Concept 1 primitives from `../dashboard-concepts/` until extracted. This folder holds contracts and future shared modules only.
