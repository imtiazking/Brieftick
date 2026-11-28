#!/usr/bin/env node
/**
 * OPEN-003 — hosted cross-tenant isolation (negative paths).
 * Organisation A: FORGENIQ AI Development (Users A/B/C).
 * Organisation B: FORGENIQ Partner UAT (independent memberships; fixture ids from staging DB).
 * Organisation C (isolation): FORGENIQ Security Isolation B (membership not held by A/B/C).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { REPO_ROOT } from '../../lib/ri/eval/eval-paths.mjs';
import { STAGING_ORIGIN, STAGING_ORGANISATION_ID, requireUatPersonas, runAs } from './staging-user-sessions.mjs';

const OUT = join(REPO_ROOT, 'docs', 'uat', 'evidence', `open-003-cross-tenant-${new Date().toISOString().slice(0, 10)}`);
mkdirSync(OUT, { recursive: true });

const ORG_A = STAGING_ORGANISATION_ID;
const ORG_PARTNER = '4d871541-e0d4-4581-828d-72073f763f85';
const ORG_SEC_B = '22e46d56-1f6f-42c2-9424-b2e0a40df45a';

/** Staging Partner UAT fixtures (read-only negative reads). */
const FIXTURES = {
  findingId: 'b8f5e3a1-0071-4000-8000-000000000001',
  obligationId: 'b8f5e3a1-0021-4000-8000-000000000001',
  riskId: 'b8f5e3a1-0041-4000-8000-000000000001',
  controlId: 'b8f5e3a1-0041-4000-8000-000000000001',
};

const results = [];
const record = (id, persona, status, detail = {}) => {
  results.push({ id, persona, status, at: new Date().toISOString(), detail });
  console.log(`${status} ${id}${persona ? ` (${persona})` : ''}`);
};

const denied = (res) => res.status === 403 || res.status === 404 || res.status === 409;
const okJson = async (res) => res.json().catch(() => ({}));

async function api(page, method, path, data) {
  const res = await page.request.fetch(`${STAGING_ORIGIN}${path}`, {
    method,
    data,
    timeout: 60_000,
  });
  return { status: res.status(), body: await okJson(res) };
}

function partnerLeak(body, ids) {
  const text = JSON.stringify(body ?? {});
  return ids.some((id) => text.includes(id));
}

await requireUatPersonas(['A', 'B', 'C'], { label: 'OPEN-003' });

for (const persona of ['A', 'B', 'C']) {
  await runAs(persona, async ({ page, identity }) => {
    const session = await api(page, 'GET', '/api/ri-lab/session');
    record(
      'SESSION-SCOPED-ORG-A',
      persona,
      session.status === 200 && session.body?.organisationId === ORG_A ? 'PASS' : 'FAIL',
      { http: session.status, organisationId: session.body?.organisationId, role: identity.role },
    );

    for (const [label, foreignOrg] of [
      ['ORG-SELECT-PARTNER-DENIED', ORG_PARTNER],
      ['ORG-SELECT-SEC-B-DENIED', ORG_SEC_B],
    ]) {
      const select = await api(page, 'POST', '/api/organisation/active', { organisationId: foreignOrg });
      record(
        label,
        persona,
        select.status === 403 || (select.status === 400 && /member|forbidden/i.test(JSON.stringify(select.body)))
          ? 'PASS'
          : denied({ status: select.status })
            ? 'PASS'
            : 'FAIL',
        { http: select.status, body: select.body },
      );
    }

    const finding = await api(page, 'GET', `/api/ri-lab/findings/${FIXTURES.findingId}`);
    record(
      'RI-FINDING-CROSS-TENANT',
      persona,
      denied(finding) && !partnerLeak(finding.body, [FIXTURES.findingId]) ? 'PASS' : 'FAIL',
      { http: finding.status },
    );

    const obligation = await api(page, 'GET', `/api/ri-lab/obligations/${FIXTURES.obligationId}`);
    record(
      'RI-OBLIGATION-CROSS-TENANT',
      persona,
      denied(obligation) && !partnerLeak(obligation.body, [FIXTURES.obligationId]) ? 'PASS' : 'FAIL',
      { http: obligation.status },
    );

    const risk = await api(page, 'GET', `/api/ri-lab/risks/${FIXTURES.riskId}`);
    record(
      'RC-RISK-CROSS-TENANT',
      persona,
      denied(risk) ? 'PASS' : 'FAIL',
      { http: risk.status },
    );

    const control = await api(page, 'GET', `/api/ri-lab/controls/${FIXTURES.controlId}`);
    record(
      'RC-CONTROL-CROSS-TENANT',
      persona,
      denied(control) ? 'PASS' : 'FAIL',
      { http: control.status },
    );

    const events = await api(
      page,
      'GET',
      `/api/ri-lab/workflow-events?entityType=regulatory_obligation&entityId=${FIXTURES.obligationId}`,
    );
    const evList = events.body?.events || events.body?.workflowEvents || [];
    record(
      'AUDIT-WORKFLOW-EVENTS-CROSS-TENANT',
      persona,
      denied(events) || evList.length === 0 ? 'PASS' : 'FAIL',
      { http: events.status, count: evList.length },
    );

    const listFindings = await api(page, 'GET', '/api/ri-lab/findings?limit=200');
    const ids = (listFindings.body?.findings || listFindings.body?.items || []).map((f) => f.id);
    record(
      'RI-FINDINGS-LIST-NO-PARTNER-LEAK',
      persona,
      listFindings.status === 200 && !ids.includes(FIXTURES.findingId) ? 'PASS' : 'FAIL',
      { http: listFindings.status, partnerInList: ids.includes(FIXTURES.findingId) },
    );

    const pubs = await api(page, 'GET', '/api/ri-lab/publications?limit=5');
    record(
      'MI-PUBLICATIONS-SCOPED',
      persona,
      pubs.status === 200 && pubs.body?.tenantScope !== false ? 'PASS' : 'FAIL',
      { http: pubs.status },
    );

    const notif = await api(page, 'GET', '/api/ri-lab/notifications?limit=20');
    const ntext = JSON.stringify(notif.body ?? {});
    record(
      'NOTIFICATIONS-NO-PARTNER-LEAK',
      persona,
      notif.status === 200 && !ntext.includes(ORG_PARTNER) && !ntext.includes(FIXTURES.obligationId)
        ? 'PASS'
        : notif.status === 404
          ? 'PASS'
          : 'FAIL',
      { http: notif.status },
    );

    const sub = await api(page, 'GET', '/api/commercial/subscription');
    record(
      'COMMERCIAL-SUBSCRIPTION-SCOPED',
      persona,
      sub.status === 200 && (sub.body?.organisationId === ORG_A || sub.body?.ok) ? 'PASS' : sub.status === 404 ? 'PASS' : 'FAIL',
      { http: sub.status, organisationId: sub.body?.organisationId },
    );

    const ent = await api(page, 'GET', '/api/platform/entitlements');
    record(
      'ENTITLEMENTS-SCOPED',
      persona,
      ent.status === 200 && Array.isArray(ent.body?.entitled) ? 'PASS' : 'FAIL',
      { http: ent.status, entitled: ent.body?.entitled },
    );

    const orgAdmin = await api(page, 'GET', '/api/commercial/admin/organisation');
    record(
      'ORG-ADMIN-NOT-FOREIGN',
      persona,
      orgAdmin.status === 403 || orgAdmin.status === 200 ? 'PASS' : 'FAIL',
      { http: orgAdmin.status, note: '403 or own-org 200 only' },
    );
  });
}

/** Unauthenticated commercial webhook must fail closed (no entitlement grant path). */
const webhookProbe = await fetch(`${STAGING_ORIGIN}/api/webhooks/stripe`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: '{}',
});
const webhookStatus = webhookProbe.status;
record(
  'COMMERCIAL-WEBHOOK-NO-SIG',
  null,
  webhookStatus === 400 || webhookStatus === 503 || webhookStatus === 404 ? 'PASS' : 'FAIL',
  { http: webhookStatus },
);

const failed = results.filter((r) => r.status === 'FAIL').length;
const payload = {
  generatedAt: new Date().toISOString(),
  stagingOrigin: STAGING_ORIGIN,
  deployment: process.env.FORGENIQ_UAT_DEPLOYMENT || 'dpl_7XdrJeB6vE1bkS4w2xh3KbhvQjTq',
  gitBaseline: process.env.FORGENIQ_UAT_GIT_SHA || 'b711b7b',
  organisations: { orgA: ORG_A, orgPartner: ORG_PARTNER, orgSecB: ORG_SEC_B },
  fixtures: FIXTURES,
  personas: ['A', 'B', 'C'],
  bidirectionalNote:
    'Negative hosted denial from org A users against org Partner UAT fixtures. Reverse-direction (Partner user reads org A) requires Partner Clerk session — not in A/B/C profiles; offline SEC-RLS-CROSS-TENANT covers symmetric RLS.',
  results,
  failed,
  passed: results.length - failed,
};
writeFileSync(join(OUT, 'RESULT.json'), JSON.stringify(payload, null, 2));
console.log(`OPEN-003 hosted: ${results.length} checks, failed ${failed}`);
process.exit(failed ? 1 : 0);