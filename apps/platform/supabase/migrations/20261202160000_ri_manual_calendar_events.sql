-- RI-CAL-006–010: tenant manual calendar events (approval required before staging apply).
-- Additive only — does not alter regulatory_publications, obligations, or other authoritative registers.

do $$ begin
  alter type public.tenant_notification_type add value if not exists 'CALENDAR_REMINDER';
exception
  when duplicate_object then null;
end $$;

create table public.tenant_calendar_events (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  title text not null,
  description text,
  event_date date not null,
  end_date date,
  timezone text not null default 'Europe/London',
  owner_user_id text,
  entry_kind text not null default 'event'
    check (entry_kind in ('note', 'event', 'reminder')),
  visibility text not null default 'organisation'
    check (visibility in ('personal', 'organisation')),
  linked_record_type text,
  linked_record_id uuid,
  recurrence_rule jsonb,
  reminder_offsets_minutes integer[] not null default '{}',
  reminders_delivered jsonb not null default '{}'::jsonb,
  created_by_user_id text not null,
  updated_by_user_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint tenant_calendar_events_title_len check (char_length(title) between 1 and 500),
  constraint tenant_calendar_events_link_pair check (
    (linked_record_type is null and linked_record_id is null)
    or (linked_record_type is not null and linked_record_id is not null)
  ),
  constraint tenant_calendar_events_link_type check (
    linked_record_type is null
    or linked_record_type = any (
      array[
        'Publication'::text,
        'Obligation'::text,
        'Impact Assessment'::text,
        'Action'::text,
        'Regulatory Change'::text
      ]
    )
  ),
  constraint tenant_calendar_events_end_after_start check (end_date is null or end_date >= event_date)
);

create index tenant_calendar_events_org_date_idx
  on public.tenant_calendar_events (organisation_id, event_date)
  where deleted_at is null;

create index tenant_calendar_events_org_active_reminders_idx
  on public.tenant_calendar_events (organisation_id)
  where deleted_at is null and cardinality(reminder_offsets_minutes) > 0;

create table public.tenant_calendar_event_audit (
  id uuid primary key default gen_random_uuid(),
  calendar_event_id uuid not null,
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  action text not null check (action in ('create', 'update', 'delete')),
  actor_user_id text,
  before_state jsonb,
  after_state jsonb,
  created_at timestamptz not null default now()
);

create index tenant_calendar_event_audit_org_created_idx
  on public.tenant_calendar_event_audit (organisation_id, created_at desc);

alter table public.tenant_calendar_events enable row level security;
alter table public.tenant_calendar_event_audit enable row level security;

create policy tenant_calendar_events_select on public.tenant_calendar_events
for select using (
  public.is_active_member(organisation_id)
  and (
    visibility = 'organisation'
    or created_by_user_id = coalesce(auth.jwt() ->> 'sub', '')
    or owner_user_id = coalesce(auth.jwt() ->> 'sub', '')
  )
);

create policy tenant_calendar_events_insert on public.tenant_calendar_events
for insert with check (public.is_active_member(organisation_id));

create policy tenant_calendar_events_update on public.tenant_calendar_events
for update using (
  public.is_active_member(organisation_id)
  and (
    created_by_user_id = coalesce(auth.jwt() ->> 'sub', '')
    or owner_user_id = coalesce(auth.jwt() ->> 'sub', '')
  )
)
with check (public.is_active_member(organisation_id));

create policy tenant_calendar_events_delete on public.tenant_calendar_events
for delete using (
  public.is_active_member(organisation_id)
  and (
    created_by_user_id = coalesce(auth.jwt() ->> 'sub', '')
    or owner_user_id = coalesce(auth.jwt() ->> 'sub', '')
  )
);

create policy tenant_calendar_event_audit_select on public.tenant_calendar_event_audit
for select using (public.is_active_member(organisation_id));

revoke insert, update, delete on public.tenant_calendar_event_audit from authenticated;
revoke insert, update, delete on public.tenant_calendar_event_audit from anon;

create trigger tenant_calendar_events_set_updated_at
before update on public.tenant_calendar_events
for each row execute function public.set_updated_at();

create or replace function public.tenant_calendar_events_audit_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.tenant_calendar_event_audit (
      calendar_event_id, organisation_id, action, actor_user_id, before_state, after_state
    ) values (
      new.id, new.organisation_id, 'create', new.created_by_user_id, null, to_jsonb(new)
    );
    return new;
  elsif tg_op = 'UPDATE' then
  if new.deleted_at is not null and old.deleted_at is null then
      insert into public.tenant_calendar_event_audit (
        calendar_event_id, organisation_id, action, actor_user_id, before_state, after_state
      ) values (
        new.id, new.organisation_id, 'delete', new.updated_by_user_id, to_jsonb(old), to_jsonb(new)
      );
    else
      insert into public.tenant_calendar_event_audit (
        calendar_event_id, organisation_id, action, actor_user_id, before_state, after_state
      ) values (
        new.id, new.organisation_id, 'update', new.updated_by_user_id, to_jsonb(old), to_jsonb(new)
      );
    end if;
    return new;
  end if;
  return new;
end;
$$;

create trigger tenant_calendar_events_audit
after insert or update on public.tenant_calendar_events
for each row execute function public.tenant_calendar_events_audit_trigger();

comment on table public.tenant_calendar_events is
  'User-created calendar entries. Derived regulatory deadlines are computed from registers, not stored here.';
comment on table public.tenant_calendar_event_audit is
  'Append-only audit trail for manual calendar event mutations (read via RLS).';

-- Reversibility (manual, after data export): drop trigger/function; drop policies; drop tables in order audit, events; enum value CALENDAR_REMINDER cannot be removed in-place on PG.