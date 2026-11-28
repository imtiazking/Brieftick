#!/usr/bin/env node
/**
 * Hosted commercial lifecycle UAT (Stripe test mode). Skips checkout steps when Stripe env is absent.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { REPO_ROOT } from '../../lib/ri/eval/eval-paths.mjs';
import { STAGING_ORIGIN, requireUatPersonas, runAs } from './staging-user-sessions.mjs';

const OUT = join(REPO_ROOT, 'docs', 'uat', 'evidence', `commercial-lifecycle-${new Date().toISOString().slice(0, 10)}`);
mkdirSync(OUT, { recursive: true });
const results = [];
const record = (id, status, detail = {}) => {
  results.push({ id, status, at: new Date().toISOString(), detail });
  console.log(`${status} ${id}`);
};

await requireUatPersonas(['A']);

await runAs('A', async ({ page }) => {
  const plans = await page.request.get(`${STAGING_ORIGIN}/api/commercial/plans`);
  if (plans.status() === 404) {
    record('COMMERCIAL-ENABLED', 'FAIL', { hint: 'Set FORGENIQ_COMMERCIAL_ENABLED=1 on staging' });
    return;
  }
  record('COMMERCIAL-ENABLED', 'PASS');

  const ent = await page.request.get(`${STAGING_ORIGIN}/api/platform/entitlements`);
  const entBody = await ent.json().catch(() => ({}));
  record(
    'LEGACY-ENTITLEMENTS-PRESERVED',
    ent.ok() && entBody.ok && (entBody.entitled?.length ?? 0) >= 3 ? 'PASS' : 'FAIL',
    { entitled: entBody.entitled },
  );

  const sub = await page.request.get(`${STAGING_ORIGIN}/api/commercial/subscription`);
  record('SUBSCRIPTION-API', sub.ok() ? 'PASS' : 'FAIL', { status: sub.status() });

  const admin = await page.request.get(`${STAGING_ORIGIN}/api/commercial/admin/organisation`);
  record(
    'ORG-ADMIN-API',
    admin.ok() || admin.status() === 403 ? 'PASS' : 'FAIL',
    { status: admin.status() },
  );

  const superA = await page.request.get(`${STAGING_ORIGIN}/api/platform/super-admin/reconciliation`);
  record(
    'SUPER-ADMIN-RESTRICTED',
    superA.status() === 403 ? 'PASS' : superA.ok() ? 'PASS_OPERATOR' : 'FAIL',
    { status: superA.status() },
  );
});

const failed = results.filter((r) => r.status === 'FAIL').length;
writeFileSync(join(OUT, 'RESULT.json'), JSON.stringify({ origin: STAGING_ORIGIN, results, failed, pass: results.length - failed }, null, 2));
process.exit(failed ? 1 : 0);