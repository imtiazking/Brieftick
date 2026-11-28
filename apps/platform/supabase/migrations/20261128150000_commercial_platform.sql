-- Commercial platform: Stripe subscription state, onboarding, webhooks, overrides.
-- Preserves existing organisations.product_entitlements via entitlement_source = legacy_default.

alter table public.organisations
  add column if not exists entitlement_source text not null default 'legacy_default'
    check (entitlement_source in ('legacy_default', 'stripe', 'admin_override', 'trial'));

comment on column public.organisations.entitlement_source is
  'legacy_default = pre-commercial staging orgs (entitlements not downgraded by Stripe); stripe = billing-driven.';

create table if not exists public.organisation_commercial (
  organisation_id uuid primary key references public.organisations (id) on delete cascade,
  stripe_customer_id text unique,
  onboarding_step text not null default 'registered'
    check (onboarding_step in (
      'registered',
      'organisation',
      'products',
      'checkout',
      'complete',
      'interrupted'
    )),
  onboarding_data jsonb not null default '{}'::jsonb,
  seat_limit int not null default 5 check (seat_limit > 0 and seat_limit <= 500),
  subscription_status text not null default 'none'
    check (subscription_status in ('none', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused')),
  billing_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organisation_subscriptions (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  stripe_subscription_id text not null unique,
  status text not null,
  stripe_price_ids text[] not null default '{}',
  current_period_end timestamptz,
  trial_end timestamptz,
  cancel_at_period_end boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index organisation_subscriptions_org_idx on public.organisation_subscriptions (organisation_id);

create table if not exists public.stripe_webhook_events (
  stripe_event_id text primary key,
  event_type text not null,
  livemode boolean not null default false,
  payload jsonb not null,
  processing_status text not null default 'pending'
    check (processing_status in ('pending', 'processed', 'failed', 'duplicate')),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error_message text
);

create index stripe_webhook_events_status_idx on public.stripe_webhook_events (processing_status, received_at desc);

create table if not exists public.commercial_entitlement_overrides (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  products jsonb not null check (jsonb_typeof(products) = 'array'),
  expires_at timestamptz,
  granted_by_clerk_user_id text not null,
  reason text not null check (char_length(trim(reason)) > 0),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index commercial_entitlement_overrides_org_idx on public.commercial_entitlement_overrides (organisation_id)
  where revoked_at is null;

create table if not exists public.commercial_audit_events (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid references public.organisations (id) on delete set null,
  event_type text not null,
  actor_clerk_user_id text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index commercial_audit_events_org_idx on public.commercial_audit_events (organisation_id, created_at desc);

create table if not exists public.organisation_invitations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  email text not null check (email ~* '^[^@]+@[^@]+\.[^@]+$'),
  role public.platform_role not null default 'VIEWER',
  invited_by_clerk_user_id text not null,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint organisation_invitations_org_email_unique unique (organisation_id, email)
);

create trigger organisation_commercial_set_updated_at
before update on public.organisation_commercial
for each row execute function public.set_updated_at();

create trigger organisation_subscriptions_set_updated_at
before update on public.organisation_subscriptions
for each row execute function public.set_updated_at();

create trigger organisation_invitations_set_updated_at
before update on public.organisation_invitations
for each row execute function public.set_updated_at();

alter table public.organisation_commercial enable row level security;
alter table public.organisation_subscriptions enable row level security;
alter table public.stripe_webhook_events enable row level security;
alter table public.commercial_entitlement_overrides enable row level security;
alter table public.commercial_audit_events enable row level security;
alter table public.organisation_invitations enable row level security;

-- Members: read commercial + subscription for own org
create policy organisation_commercial_select_member
  on public.organisation_commercial for select
  using (public.is_active_member(organisation_id));

create policy organisation_subscriptions_select_member
  on public.organisation_subscriptions for select
  using (public.is_active_member(organisation_id));

create policy organisation_invitations_select_member
  on public.organisation_invitations for select
  using (public.is_active_member(organisation_id));

create policy commercial_audit_select_member
  on public.commercial_audit_events for select
  using (organisation_id is not null and public.is_active_member(organisation_id));

-- OWNER/ADMIN manage invitations (insert/update via server APIs with JWT + role check; RLS allows select only)
-- Webhook + onboarding writes: service role only (no insert policies for authenticated)

revoke all on public.stripe_webhook_events from authenticated, anon;
revoke all on public.commercial_entitlement_overrides from authenticated, anon;

grant select on public.organisation_commercial to authenticated;
grant select on public.organisation_subscriptions to authenticated;
grant select on public.organisation_invitations to authenticated;
grant select on public.commercial_audit_events to authenticated;

-- Legacy staging orgs: attach commercial rows without changing entitlements.
insert into public.organisation_commercial (organisation_id, onboarding_step, subscription_status)
select o.id, 'complete', 'active'
from public.organisations o
where o.entitlement_source = 'legacy_default'
  and not exists (
    select 1 from public.organisation_commercial c where c.organisation_id = o.id
  );