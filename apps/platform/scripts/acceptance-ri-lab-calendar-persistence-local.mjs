#!/usr/bin/env node
/**
 * Local embedded PG — tenant_calendar_events visibility + CRUD (no remote staging).
 */
import pg from 'pg';
import {
  ORG_A,
  USER_A,
  USER_B,
  resetAndStartEmbedded,
  stopEmbedded,
  applyAllMigrations,
  ensureAppRole,
  withRlsSession,
} from './local-db/harness.mjs';
import { createPgSupabaseClient } from './local-db/pg-supabase-adapter.mjs';

let pass = 0;
let fail = 0;
const check = (id, ok, detail) => {
  if (ok) pass += 1;
  else {
    fail += 1;
    console.error(`FAIL: ${id}${detail ? ` — ${detail}` : ''}`);
  }
};

const embedded = await resetAndStartEmbedded();
const { adminUrl, port } = embedded;
const admin = new pg.Client({ connectionString: adminUrl });
await admin.connect();
await applyAllMigrations(admin);
await ensureAppRole(admin);
await admin.query(
  `insert into public.organisations (id, name, slug) values ($1, 'Org A', 'org-a')
   on conflict (id) do nothing`,
  [ORG_A],
);
await admin.query(
  `insert into public.organisation_memberships (organisation_id, clerk_user_id, role, status)
   values ($1, $2, 'ADMIN', 'active'), ($1, $3, 'ANALYST', 'active')
   on conflict do nothing`,
  [ORG_A, USER_A, USER_B],
);

const insertPersonalNote = async (userId, title) => {
  const supabase = createPgSupabaseClient(adminUrl, userId, ORG_A);
  const { data, error } = await supabase.from('tenant_calendar_events').insert({
    organisation_id: ORG_A,
    title,
    event_date: '2026-12-12',
    entry_kind: 'note',
    visibility: 'personal',
    created_by_user_id: userId,
    updated_by_user_id: userId,
    owner_user_id: userId,
  }).select().single();
  if (error) throw error;
  return data;
};

const listVisible = async (userId) => {
  const supabase = createPgSupabaseClient(adminUrl, userId, ORG_A);
  const { data, error } = await supabase
    .from('tenant_calendar_events')
    .select('id,title,visibility,created_by_user_id')
    .eq('organisation_id', ORG_A);
  if (error) throw error;
  return (data ?? []).filter((r) => r.deleted_at == null);
};

const rowA = await withRlsSession(adminUrl, USER_A, () => insertPersonalNote(USER_A, 'User A private note'));
const rowOrg = await withRlsSession(adminUrl, USER_A, async () => {
  const supabase = createPgSupabaseClient(adminUrl, USER_A, ORG_A);
  const { data, error } = await supabase.from('tenant_calendar_events').insert({
    organisation_id: ORG_A,
    title: 'Org-visible event',
    event_date: '2026-12-20',
    entry_kind: 'event',
    visibility: 'organisation',
    created_by_user_id: USER_A,
    owner_user_id: USER_A,
    updated_by_user_id: USER_A,
  }).select().single();
  if (error) throw error;
  return data;
});

const listB = await withRlsSession(adminUrl, USER_B, () => listVisible(USER_B));
check('visibility: B sees org event', listB.some((r) => r.title === 'Org-visible event'));
check('visibility: B cannot see A personal note', !listB.some((r) => r.id === rowA.id));

const listA = await withRlsSession(adminUrl, USER_A, () => listVisible(USER_A));
check('visibility: A sees own personal note', listA.some((r) => r.id === rowA.id));

await withRlsSession(adminUrl, USER_A, async () => {
  const supabase = createPgSupabaseClient(adminUrl, USER_A, ORG_A);
  const { error } = await supabase
    .from('tenant_calendar_events')
    .update({ title: 'Updated title', updated_by_user_id: USER_A })
    .eq('id', rowOrg.id);
  check('update: owner can edit org event', !error, error?.message);
});

await withRlsSession(adminUrl, USER_B, async () => {
  const supabase = createPgSupabaseClient(adminUrl, USER_B, ORG_A);
  const { data, error } = await supabase
    .from('tenant_calendar_events')
    .update({ title: 'B hijack', updated_by_user_id: USER_B })
    .eq('id', rowA.id)
    .select();
  check('update: B cannot edit A personal note', !error && (!data || data.length === 0));
});

await admin.end();
await stopEmbedded(embedded, { port });

console.log(`acceptance-ri-lab-calendar-persistence-local: ${fail ? 'FAIL' : 'PASS'} (${pass} checks)`);
process.exit(fail ? 1 : 0);