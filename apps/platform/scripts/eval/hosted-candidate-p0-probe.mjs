#!/usr/bin/env node
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runAs, loadUatAgentEnv } from '../uat/staging-user-sessions.mjs';

loadUatAgentEnv();
const base = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const outDir = join(dirname(fileURLToPath(import.meta.url)), '../../../../docs/uat/evidence/ri-cal-staging-release-2026-12-03');
mkdirSync(outDir, { recursive: true });

const errors = [];
const result = { base, users: {} };

for (const user of ['A', 'B', 'C']) {
  try {
    await runAs(user, async ({ page }) => {
      page.on('pageerror', (e) => errors.push({ user, kind: 'pageerror', msg: e.message }));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push({ user, kind: 'console', msg: m.text().slice(0, 800) });
      });
      await page.goto(`${base}/design-lab/regulatory-intelligence/index.html#/dashboard-concepts/1`, {
        waitUntil: 'domcontentloaded',
        timeout: 120000,
      });
      await page.waitForTimeout(8000);
      const snap = await page.evaluate(() => {
        const banner = document.querySelector('.ri-connected-banner--error');
        return {
          hash: location.hash,
          appLen: document.querySelector('#ri-app')?.innerHTML?.length || 0,
          mainLen: document.querySelector('#ri-main')?.innerHTML?.length || 0,
          kpiCount: document.querySelectorAll('.ri-dash-c1-kpi__item,.ri-dash-kpi__item,[data-c1-kpi]').length,
          widgetCount: document.querySelectorAll('[data-c1-widget],[data-c1-cal-root]').length,
          calRoot: document.querySelectorAll('[data-c1-cal-root]').length,
          navVisible: Boolean(document.querySelector('.ri-nav, [data-ri-nav-root], #ri-layout nav')),
          catalogueError: banner?.textContent?.trim() || null,
          bodyPreview: document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 280),
        };
      });
      const shot = join(outDir, `p0-candidate-${user}-dashboard.png`);
      await page.screenshot({ path: shot, fullPage: false });
      result.users[user] = { snap, screenshot: shot };
    });
  } catch (e) {
    result.users[user] = { error: String(e.message || e) };
  }
}

result.errors = errors;
result.ok = Object.values(result.users).every(
  (u) =>
    u.snap &&
    !u.snap.catalogueError &&
    u.snap.mainLen > 5000 &&
    u.snap.navVisible &&
    u.snap.calRoot >= 1,
);

writeFileSync(join(outDir, 'P0-CANDIDATE-PROBE.json'), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);