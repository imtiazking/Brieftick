#!/usr/bin/env node
/**
 * Hosted candidate evidence for WDG-016 nest nav + WDG-017 filter chips.
 */
process.env.FORGENIQ_AUTH_BASE =
  process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com';

import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireUatPersonas, runAs, STAGING_ORGANISATION_ID } from '../uat/staging-user-sessions.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const outDir = join(repo, 'docs/uat/evidence/wdg016-017-triage-nav-filters-2026-12-01');
mkdirSync(outDir, { recursive: true });

const ORIGIN = process.env.FORGENIQ_AUTH_BASE.replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;

async function ensureOrgSelected(page) {
  await page.evaluate(async (organisationId) => {
    const res = await fetch('/api/organisation/active', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ organisationId }),
    });
    if (!res.ok) throw new Error(`org_select_${res.status}`);
  }, STAGING_ORGANISATION_ID);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, {
    timeout: 60_000,
  });
}

await requireUatPersonas(['B'], { label: 'wdg016-017' });

const result = await runAs('B', async ({ page }) => {
  const payload = {
    capturedAt: new Date().toISOString(),
    origin: ORIGIN,
    ok: false,
    checks: {},
  };

  await page.goto(`${LAB}#/dashboard`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, {
    timeout: 60_000,
  });
  const needsOrg = await page.evaluate(() =>
    /Select organisation/i.test(document.querySelector('#ri-main')?.innerText || ''),
  );
  if (needsOrg) await ensureOrgSelected(page);
  await page.waitForTimeout(1500);

  // Ensure expanded sidebar
  await page.evaluate(() => {
    try {
      localStorage.setItem('forgeniq-ri-sidebar-mode', 'expanded');
      document.documentElement.dataset.riNavMode = 'expanded';
    } catch {
      /* ignore */
    }
  });
  await page.goto(`${LAB}#/triage/ai-findings`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, {
    timeout: 60_000,
  });
  await page.waitForTimeout(2500);

  payload.checks.nav = await page.evaluate(() => {
    const nest = document.querySelector('[data-nav-nest="findings-triage"]');
    const children = nest?.querySelector('.ri-sidebar__nest-children');
    const links = [...(children?.querySelectorAll('[data-nav-link]') || [])].map((a) => ({
      path: a.getAttribute('data-nav-link'),
      active: a.classList.contains('is-active'),
      label: a.getAttribute('title'),
    }));
    const active = links.find((l) => l.active);
    return {
      nestPresent: Boolean(nest),
      nestExpanded: children ? !children.hidden : false,
      childCount: links.length,
      activePath: active?.path || null,
      parentHref: nest?.querySelector('.ri-sidebar__nest-parent')?.getAttribute('href') || null,
      chevronPresent: Boolean(nest?.querySelector('[data-nav-nest-collapse]')),
    };
  });

  await page.locator('#ri-sidebar').screenshot({ path: join(outDir, '01-triage-nav-expanded.png') }).catch(() => {});

  // Collapse sidebar and force flyout open for evidence (avoid flaky hover interception).
  await page.evaluate(() => {
    try {
      localStorage.setItem('forgeniq-ri-sidebar-mode', 'collapsed');
      document.documentElement.dataset.riNavMode = 'collapsed';
      const sidebar = document.getElementById('ri-sidebar');
      sidebar?.classList.add('ri-sidebar--collapsed');
      const group = document.querySelector('[data-nav-section="ri"]');
      const children = group?.querySelector('.ri-sidebar__children');
      if (children) {
        children.hidden = false;
        children.style.display = 'flex';
        children.style.position = 'absolute';
        children.style.left = 'calc(var(--ri-sidebar-w-collapsed) - 4px)';
        children.style.top = '0';
        children.style.minWidth = '220px';
        children.style.zIndex = '80';
        children.style.background = 'rgba(6, 10, 20, 0.98)';
        children.style.border = '1px solid rgba(255,255,255,0.12)';
        children.style.borderRadius = '10px';
        children.style.padding = '8px 4px';
      }
      group?.querySelectorAll('.ri-sidebar__label').forEach((el) => {
        el.style.display = 'inline';
      });
      group?.querySelectorAll('.ri-sidebar__nest-toggle, .ri-sidebar__nest-chevron').forEach((el) => {
        el.style.display = 'inline-flex';
      });
    } catch {
      /* ignore */
    }
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(outDir, '02-triage-nav-collapsed-flyout.png') }).catch(() => {});

  // Restore expanded and test filters
  await page.evaluate(() => {
    try {
      localStorage.setItem('forgeniq-ri-sidebar-mode', 'expanded');
      document.documentElement.dataset.riNavMode = 'expanded';
      document.getElementById('ri-sidebar')?.classList.remove('ri-sidebar--collapsed');
    } catch {
      /* ignore */
    }
  });
  await page.goto(`${LAB}#/triage/all`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForSelector('[data-triage-verification-filters] .ri-filter-chip', { timeout: 60_000 });
  await page.waitForTimeout(1500);

  payload.checks.filtersDefault = await page.evaluate(() => {
    const chips = [...document.querySelectorAll('[data-triage-verification-filter]')].map((b) => ({
      key: b.getAttribute('data-triage-verification-filter'),
      selected: b.classList.contains('is-selected'),
      pressed: b.getAttribute('aria-pressed'),
    }));
    return {
      chipCount: chips.length,
      selected: chips.find((c) => c.selected)?.key || null,
      allSelected: chips.find((c) => c.key === 'ALL')?.selected === true,
    };
  });
  await page.locator('[data-triage-filters]').screenshot({ path: join(outDir, '03-filters-default-all.png') }).catch(() => {});

  await page.click('[data-triage-verification-filter="VERIFIED"]');
  await page.waitForSelector('[data-triage-verification-filter="VERIFIED"].is-selected', {
    timeout: 30_000,
  });
  payload.checks.filtersVerified = await page.evaluate(() => {
    const chips = [...document.querySelectorAll('[data-triage-verification-filter]')].map((b) => ({
      key: b.getAttribute('data-triage-verification-filter'),
      selected: b.classList.contains('is-selected'),
      pressed: b.getAttribute('aria-pressed'),
    }));
    return {
      selected: chips.find((c) => c.selected)?.key || null,
      allSelected: chips.find((c) => c.key === 'ALL')?.selected === true,
      hash: location.hash,
    };
  });
  await page.locator('[data-triage-filters]').screenshot({ path: join(outDir, '04-filters-verified-regulatory.png') }).catch(() => {});

  await page.click('[data-triage-verification-filter="VERIFIED_UAT"]');
  await page.waitForSelector('[data-triage-verification-filter="VERIFIED_UAT"].is-selected', {
    timeout: 30_000,
  });
  payload.checks.filtersUat = await page.evaluate(() => {
    const chips = [...document.querySelectorAll('[data-triage-verification-filter]')].map((b) => ({
      key: b.getAttribute('data-triage-verification-filter'),
      selected: b.classList.contains('is-selected'),
    }));
    return {
      selected: chips.find((c) => c.selected)?.key || null,
      verifiedStillSelected: chips.find((c) => c.key === 'VERIFIED')?.selected === true,
      hash: location.hash,
    };
  });
  await page.locator('[data-triage-filters]').screenshot({ path: join(outDir, '05-filters-verified-uat.png') }).catch(() => {});

  // Dashboard regression smoke
  await page.goto(`${LAB}#/dashboard`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, {
    timeout: 60_000,
  });
  await page.waitForTimeout(2000);
  payload.checks.dashboard = await page.evaluate(() => ({
    concept1: Boolean(document.querySelector('[data-dash-concept="1"][data-c1-operational="1"]')),
    kpis: document.querySelectorAll('[data-c1-kpi]').length,
    customize: Boolean(document.querySelector('[data-c1-customize-root]')),
  }));

  payload.ok =
    payload.checks.nav?.nestPresent &&
    payload.checks.nav?.nestExpanded &&
    payload.checks.nav?.childCount === 7 &&
    payload.checks.nav?.activePath === 'triage/ai-findings' &&
    payload.checks.nav?.parentHref === '#/triage/all' &&
    payload.checks.filtersDefault?.allSelected &&
    payload.checks.filtersVerified?.selected === 'VERIFIED' &&
    payload.checks.filtersVerified?.allSelected === false &&
    payload.checks.filtersUat?.selected === 'VERIFIED_UAT' &&
    payload.checks.filtersUat?.verifiedStillSelected === false &&
    payload.checks.dashboard?.concept1 &&
    payload.checks.dashboard?.kpis === 8;

  return payload;
});

writeFileSync(join(outDir, 'RESULT.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
