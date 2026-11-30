#!/usr/bin/env node
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `concept1-wdg013-hosted-${new Date().toISOString().slice(0, 10)}`);
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto('http://localhost:3100/design-lab/regulatory-intelligence/index.html#/dashboard-concepts/1', {
  waitUntil: 'domcontentloaded',
  timeout: 60_000,
});
await page.evaluate(() => {
  localStorage.clear();
  sessionStorage.clear();
});
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForSelector('[data-dash-concept="1"]', { timeout: 60_000 });
await page.waitForTimeout(1500);

async function sample(tag) {
  const m = await page.evaluate(() => {
    const side = document.querySelector('.ri-sidebar');
    const cs = getComputedStyle(side);
    const r = side.getBoundingClientRect();
    return {
      top: r.top,
      bottom: r.bottom,
      gap: window.innerHeight - r.bottom,
      height: cs.height,
      bgImage: cs.backgroundImage.slice(0, 160),
      c1: document.documentElement.style.getPropertyValue('--ri-c1-chrome-h'),
    };
  });
  const shot = join(OUT, `local-${tag}.png`);
  await page.screenshot({ path: shot });
  const { data, info } = await sharp(shot).raw().ensureAlpha().toBuffer({ resolveWithObject: true });
  const at = (x, y) => {
    const i = (y * info.width + x) * info.channels;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const y = info.height - 12;
  const s = at(40, y);
  const c = at(400, y);
  const b = at(248, y);
  const contrast = {
    y,
    s,
    c,
    b,
    sideVsMain: Math.abs(s[0] - c[0]) + Math.abs(s[1] - c[1]) + Math.abs(s[2] - c[2]),
    borderVsMain: Math.abs(b[0] - c[0]) + Math.abs(b[1] - c[1]) + Math.abs(b[2] - c[2]),
  };
  const ok = m.gap <= 1 && contrast.sideVsMain >= 20 && contrast.borderVsMain >= 8;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${tag}`, JSON.stringify({ m, contrast }));
  return ok;
}

let pass = await sample('rest');
await page.evaluate(() => window.scrollTo(0, 900));
await page.waitForTimeout(400);
pass = (await sample('scrolled')) && pass;
await browser.close();
process.exit(pass ? 0 : 1);
