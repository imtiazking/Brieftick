# Migration assurance — `20261202160000_ri_manual_calendar_events.sql`

**Status:** Review complete · **not applied remotely**  
**Additive:** Yes — no `ALTER` on regulatory registers or derived deadline sources.

| Control | Assessment |
|---------|------------|
| **Tenant isolation** | `organisation_id` FK → `organisations`; RLS `is_active_member(organisation_id)` on events + audit. |
| **RLS** | SELECT/ALL for members on `tenant_calendar_events`; audit SELECT only (writes via trigger `SECURITY DEFINER`). |
| **Indexes** | `(organisation_id, event_date) WHERE deleted_at IS NULL`; partial index for rows with reminders. |
| **Foreign keys** | Org cascade delete; **no FK** to obligations/publications (link validated in API to avoid cross-tenant UUID reuse). |
| **Event ownership** | `owner_user_id` + `created_by_user_id` (text Clerk ids); defaults to creator on insert in API. |
| **Record linking** | `linked_record_type` CHECK enum; pair constraint; API `assertLinkedRecord` enforces tenant scope (catalogue exempt org). |
| **Audit history** | `tenant_calendar_event_audit` + trigger on insert/update/soft-delete. |
| **Safe deletion** | Soft `deleted_at`; excluded from list queries; scheduler skips deleted; audit action `delete`. |
| **Reminder dedup** | `reminders_delivered` JSON keys `{occurrenceDate}:{offsetMin}`; cleared on reschedule patch in service layer. |
| **Reversibility** | Documented drop order in migration footer; enum value `CALENDAR_REMINDER` irreversible without PG rebuild (acceptable). |
| **Compatibility** | Derived calendar unchanged; notifications reuse `createTenantNotification` / admin client. |

### Residual risks (pre-apply)

1. **DB write RLS** — VIEWER can insert at DB if RLS-only; **API enforces `calendar:write` ≥ ANALYST** (canonical gate).
2. **Owner validation** — No FK to `tenant_members`; invalid owner fails at reminder delivery (documented).
3. **Link integrity** — Publication links are global catalogue ids (by design).

### Rollback script (manual)

```sql
drop trigger if exists tenant_calendar_events_audit on public.tenant_calendar_events;
drop function if exists public.tenant_calendar_events_audit_trigger();
drop table if exists public.tenant_calendar_event_audit;
drop table if exists public.tenant_calendar_events;
```