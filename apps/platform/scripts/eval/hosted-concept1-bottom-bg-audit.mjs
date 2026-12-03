#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ORIGIN = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;

await requireUatPersonas(['A'], { label: 'concept1-bottom-bg' });

const report = await runAs('A', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForSelector('[data-dash-concept="1"]', { timeout: 60_000 });
  return page.evaluate(() => {
    const y = window.innerHeight - 8;
    const x = window.innerWidth / 2;
    const chain = [];
    let el = document.elementFromPoint(x, y);
    while (el && el !== document.documentElement) {
      const cs = getComputedStyle(el);
      chain.push({
        tag: el.tagName.toLowerCase(),
        id: el.id || null,
        className: typeof el.className === 'string' ? el.className : null,
        backgroundColor: cs.backgroundColor,
        backgroundImage: cs.backgroundImage !== 'none' ? cs.backgroundImage.slice(0, 200) : 'none',
      });
      el = el.parentElement;
    }
    const ids = ['ri-app', 'ri-layout', 'ri-main', 'ri-calendar-rail'];
    const shells = Object.fromEntries(
      ids.map((id) => {
        const node = document.getElementById(id);
        if (!node) return [id, null];
        const cs = getComputedStyle(node);
        const r = node.getBoundingClientRect();
        return [
          id,
          {
            hidden: node.hidden,
            rect: { top: r.top, height: r.height, bottom: r.bottom },
            backgroundColor: cs.backgroundColor,
            backgroundImage: cs.backgroundImage.slice(0, 180),
            minHeight: cs.minHeight,
          },
        ];
      }),
    );
    return {
      body: {
        backgroundColor: getComputedStyle(document.body).backgroundColor,
        bgImage: getComputedStyle(document.body).backgroundImage.slice(0, 120),
        scrollH: document.documentElement.scrollHeight,
        clientH: document.documentElement.clientHeight,
      },
      html: { backgroundColor: getComputedStyle(document.documentElement).backgroundColor },
      elementFromBottomCenter: chain,
      shells,
    };
  });
});

const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `concept1-bottom-bg-audit-${new Date().toISOString().slice(0, 10)}.json`);
writeFileSync(OUT, JSON.stringify({ origin: ORIGIN, report }, null, 2));
console.log('bottom-bg-audit:', OUT);
console.log(JSON.stringify(report, null, 2));