#!/usr/bin/env node
/**
 * WDG-013 — measure sidebar vs viewport at 0/25/50/75/100% document scroll.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ORIGIN = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `concept1-wdg013-scroll-${new Date().toISOString().slice(0, 10)}`);
mkdirSync(OUT, { recursive: true });

const results = [];
const record = (id, ok, detail = '') => results.push({ id, status: ok ? 'PASS' : 'FAIL', detail });
const UAT_PERSONA = (process.env.FORGENIQ_UAT_PERSONA || 'B').toUpperCase();
await requireUatPersonas([UAT_PERSONA], { label: 'hosted-concept1-sidebar-scroll-range' });

await runAs(UAT_PERSONA, async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 90_000 });
  await page.waitForSelector('[data-dash-concept="1"]', { timeout: 90_000 });
  await page.waitForTimeout(1500);
  if ((await page.evaluate(() => document.documentElement.dataset.riNavMode)) === 'collapsed') {
    await page.locator('.ri-sidebar__rail-toggle:not([data-c1-lib-toggle])').click();
    await page.waitForTimeout(400);
  }

  const maxScroll = await page.evaluate(() => Math.max(0, document.documentElement.scrollHeight - window.innerHeight));
  const samples = {};
  for (const pct of [0, 25, 50, 75, 100]) {
    const y = Math.round((maxScroll * pct) / 100);
    await page.evaluate((scrollY) => window.scrollTo(0, scrollY), y);
    await page.waitForTimeout(350);
    const m = await page.evaluate(() => {
      const side = document.querySelector('.ri-sidebar');
      const layout = document.querySelector('.ri-layout');
      const chrome = document.querySelector('.ri-shell-header');
      const body = document.body;
      const html = document.documentElement;
      const sr = side.getBoundingClientRect();
      const lr = layout.getBoundingClientRect();
      const cs = getComputedStyle(side);
      const ls = getComputedStyle(layout);
      const bs = getComputedStyle(body);
      return {
        scrollY: window.scrollY,
        scrollHeight: html.scrollHeight,
        viewport: window.innerHeight,
        chromeBottom: chrome?.getBoundingClientRect().bottom,
        sidebar: { top: sr.top, bottom: sr.bottom, height: sr.height, gapBottom: window.innerHeight - sr.bottom, position: cs.position },
        layout: {
          top: lr.top,
          bottom: lr.bottom,
          height: lr.height,
          paddingBottom: ls.paddingBottom,
          marginBottom: ls.marginBottom,
          overflowX: ls.overflowX,
        },
        body: { paddingBottom: bs.paddingBottom, marginBottom: bs.marginBottom, height: body.getBoundingClientRect().height },
        afterLayout: (() => {
          const kids = [...document.body.querySelectorAll(':scope > *')];
          return kids.map((el) => ({
            tag: el.tagName,
            id: el.id,
            cls: el.className?.toString?.().slice?.(0, 60),
            bottom: el.getBoundingClientRect().bottom,
          }));
        })(),
      };
    });
    samples[`${pct}`] = m;
    await page.screenshot({ path: join(OUT, `scroll-${pct}.png`), fullPage: false }).catch(() => {});
    record(
      `scroll-${pct}`,
      m.sidebar.gapBottom <= 1 && m.sidebar.top >= (m.chromeBottom || 0) - 2,
      JSON.stringify({
        scrollY: m.scrollY,
        gapBottom: m.sidebar.gapBottom,
        sideTop: m.sidebar.top,
        sideBottom: m.sidebar.bottom,
        layoutBottom: m.layout.bottom,
        layoutPad: m.layout.paddingBottom,
        bodyPad: m.body.paddingBottom,
      }),
    );
  }
  writeFileSync(join(OUT, 'SCROLL-RANGE.json'), JSON.stringify({ maxScroll, samples }, null, 2));
  console.log(JSON.stringify({ maxScroll, summary: Object.fromEntries(Object.entries(samples).map(([k, v]) => [k, { gap: v.sidebar.gapBottom, layoutBottom: v.layout.bottom, sideBottom: v.sidebar.bottom }])) }, null, 2));
});

const fail = results.filter((r) => r.status === 'FAIL').length;
writeFileSync(join(OUT, 'PROBE-RESULT.json'), JSON.stringify({ results }, null, 2));
for (const r of results) console.log(`${r.status} ${r.id} ${r.detail}`);
console.log(`hosted-concept1-sidebar-scroll-range: ${fail ? 'FAIL' : 'PASS'} fail=${fail}`);
process.exit(fail ? 1 : 0);
