#!/usr/bin/env node
/**
 * Hosted WDG-013 investigation — measure real sidebar box vs viewport on candidate.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ORIGIN = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `concept1-wdg013-hosted-${new Date().toISOString().slice(0, 10)}`);
mkdirSync(OUT, { recursive: true });

const results = [];
const record = (id, ok, detail = '') => results.push({ id, status: ok ? 'PASS' : 'FAIL', detail });
const UAT_PERSONA = (process.env.FORGENIQ_UAT_PERSONA || 'B').toUpperCase();
await requireUatPersonas([UAT_PERSONA], { label: 'hosted-concept1-sidebar-height' });

await runAs(UAT_PERSONA, async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 90_000 });
  await page.waitForSelector('[data-dash-concept="1"]', { timeout: 90_000 });
  await page.waitForTimeout(1500);
  // Normalise to expanded nav so screenshots and border sampling are comparable.
  if ((await page.evaluate(() => document.documentElement.dataset.riNavMode)) === 'collapsed') {
    await page.locator('.ri-sidebar__rail-toggle:not([data-c1-lib-toggle])').click();
    await page.waitForTimeout(400);
  }

  const measure = async (tag) => {
    const m = await page.evaluate(() => {
      const side = document.querySelector('.ri-sidebar');
      const scroll = document.querySelector('.ri-sidebar__scroll');
      const layout = document.querySelector('.ri-layout');
      const chrome = document.querySelector('.ri-shell-header');
      const main = document.getElementById('ri-main');
      if (!side) return null;
      const cs = getComputedStyle(side);
      const ls = layout ? getComputedStyle(layout) : null;
      const sr = side.getBoundingClientRect();
      const cr = chrome?.getBoundingClientRect();
      const lr = layout?.getBoundingClientRect();
      return {
        viewport: { w: window.innerWidth, h: window.innerHeight, scrollY: window.scrollY },
        chrome: cr ? { top: cr.top, bottom: cr.bottom, height: cr.height } : null,
        layout: lr
          ? {
              top: lr.top,
              bottom: lr.bottom,
              height: lr.height,
              minHeight: ls?.minHeight,
              heightCss: ls?.height,
              alignItems: ls?.alignItems,
            }
          : null,
        sidebar: {
          top: sr.top,
          bottom: sr.bottom,
          height: sr.height,
          gapBottom: window.innerHeight - sr.bottom,
          position: cs.position,
          topCss: cs.top,
          heightCss: cs.height,
          minHeight: cs.minHeight,
          maxHeight: cs.maxHeight,
          alignSelf: cs.alignSelf,
          boxSizing: cs.boxSizing,
          bg: cs.backgroundColor,
          borderRight: cs.borderRight,
          paddingBottom: cs.paddingBottom,
          c1Chrome: document.documentElement.style.getPropertyValue('--ri-c1-chrome-h'),
          chromeVar: getComputedStyle(document.documentElement).getPropertyValue('--ri-chrome-h').trim(),
          hasConcept: Boolean(document.querySelector('[data-dash-concept="1"]')),
          ruleHit: cs.alignSelf === 'stretch' || cs.minHeight === '100%',
        },
        scroll: scroll
          ? {
              height: scroll.getBoundingClientRect().height,
              overflowY: getComputedStyle(scroll).overflowY,
            }
          : null,
        mainHeight: main?.getBoundingClientRect().height,
        navMode: document.documentElement.dataset.riNavMode,
      };
    });
    const shot = join(OUT, `${tag}.png`);
    await page.screenshot({ path: shot, fullPage: false }).catch(() => {});
    let contrast = null;
    try {
      const sharp = (await import('sharp')).default;
      const { data, info } = await sharp(shot).raw().ensureAlpha().toBuffer({ resolveWithObject: true });
      const at = (x, y) => {
        const i = (y * info.width + x) * info.channels;
        return [data[i], data[i + 1], data[i + 2]];
      };
      const y = Math.min(info.height - 8, Math.max(0, Math.round((m?.sidebar?.bottom || info.height) - 12)));
      const width = await page.evaluate(() => Math.round(document.querySelector('.ri-sidebar')?.getBoundingClientRect().width || 0));
      const sideX = Math.min(40, Math.max(8, Math.floor(width / 2)));
      const borderX = Math.max(2, width - 1);
      const mainX = width + 80;
      const s = at(sideX, y);
      const b = at(borderX, y);
      const c = at(mainX, y);
      contrast = {
        y,
        width,
        sideX,
        borderX,
        mainX,
        side: s,
        border: b,
        main: c,
        sideVsMain: Math.abs(s[0] - c[0]) + Math.abs(s[1] - c[1]) + Math.abs(s[2] - c[2]),
        borderVsMain: Math.abs(b[0] - c[0]) + Math.abs(b[1] - c[1]) + Math.abs(b[2] - c[2]),
      };
    } catch (err) {
      contrast = { error: String(err?.message || err) };
    }
    m.contrast = contrast;
    writeFileSync(join(OUT, `${tag}.json`), JSON.stringify(m, null, 2));
    const boxOk = m && Math.abs(m.sidebar.gapBottom) <= 1 && m.sidebar.top >= (m.chrome?.bottom || 0) - 2;
    // Hosted ambient is near-black; fill contrast can be modest. Require a continuous,
    // distinct right-hand border to the viewport bottom (the visible panel edge).
    const visualOk = contrast && !contrast.error && contrast.borderVsMain >= 20;
    record(
      `sidebar-fills-${tag}`,
      Boolean(boxOk && visualOk),
      JSON.stringify({
        gapBottom: m?.sidebar?.gapBottom,
        top: m?.sidebar?.top,
        bottom: m?.sidebar?.bottom,
        heightCss: m?.sidebar?.heightCss,
        bg: m?.sidebar?.bg,
        contrast,
      }),
    );
    return m;
  };

  const atRest = await measure('01-expanded-rest');
  console.log('REST', JSON.stringify(atRest, null, 2));

  await page.evaluate(() => window.scrollTo(0, 900));
  await page.waitForTimeout(400);
  const scrolled = await measure('02-expanded-scrolled');
  console.log('SCROLLED', JSON.stringify(scrolled?.sidebar, null, 2));

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await page.locator('.ri-sidebar__rail-toggle:not([data-c1-lib-toggle])').click();
  await page.waitForTimeout(500);
  await measure('03-collapsed-rest');
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.waitForTimeout(400);
  await measure('04-collapsed-scrolled');
});

const fail = results.filter((r) => r.status === 'FAIL').length;
writeFileSync(join(OUT, 'PROBE-RESULT.json'), JSON.stringify({ capturedAt: new Date().toISOString(), origin: ORIGIN, results }, null, 2));
for (const r of results) console.log(`${r.status} ${r.id} ${r.detail}`);
console.log(`hosted-concept1-sidebar-height: ${fail ? 'FAIL' : 'PASS'} fail=${fail}`);
process.exit(fail ? 1 : 0);
