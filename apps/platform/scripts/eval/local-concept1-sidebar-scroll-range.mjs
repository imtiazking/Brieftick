#!/usr/bin/env node
import { chromium } from 'playwright';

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
await page.waitForTimeout(1200);

const maxScroll = await page.evaluate(() => Math.max(0, document.documentElement.scrollHeight - window.innerHeight));
let fail = 0;
for (const pct of [0, 25, 50, 75, 100]) {
  const y = Math.round((maxScroll * pct) / 100);
  await page.evaluate((scrollY) => window.scrollTo(0, scrollY), y);
  await page.waitForTimeout(250);
  const m = await page.evaluate(() => {
    const side = document.querySelector('.ri-sidebar');
    const r = side.getBoundingClientRect();
    const cs = getComputedStyle(side);
    return {
      gap: window.innerHeight - r.bottom,
      top: r.top,
      bottom: r.bottom,
      position: cs.position,
      pad: getComputedStyle(document.querySelector('.ri-layout')).paddingLeft,
    };
  });
  const ok = m.gap <= 1 && m.top >= 0 && m.position === 'fixed';
  if (!ok) fail += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} scroll-${pct}`, JSON.stringify(m));
}
await browser.close();
process.exit(fail ? 1 : 0);
