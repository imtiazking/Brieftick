# Calendar permissions (`calendar:read` / `calendar:write`)

Uses existing **`assertCanRi` + `MATRIX`** — no parallel mechanism.

| Role | Rank | `calendar:read` | `calendar:write` | Notes |
|------|------|-----------------|------------------|--------|
| VIEWER | 10 | Yes | No | Month/list/detail read only |
| REVIEWER | 20 | Yes | No | Same as other register reads |
| ANALYST | 30 | Yes | Yes* | *Requires `RI_LAB_CONNECTED_WRITES_ENABLED=true` |
| COMPLIANCE_MANAGER | 40 | Yes | Yes* | |
| ADMIN | 50 | Yes | Yes* | Org admin; not OWNER bypass |
| OWNER | 60 | Yes | Yes* | |

Product entitlement: **regulatory_intelligence** only (`RI_ONLY_ACTIONS`).

Writes also use `assertLabCalendarWritesEnabled` → connected-write master gate (same as actions/obligations).