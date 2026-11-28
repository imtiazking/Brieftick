#!/usr/bin/env node
/**
 * Phase 1 sidebar redesign — local Design Lab evidence (file server or FORGENIQ_SMOKE_BASE).
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { mkdirSync, writeFileSync, copyFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { playwrightLaunchOptions } from './playwright-ci-launch.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const labRoot = join(repoRoot, 'design-lab', 'regulatory-intelligence');
const stylesRoot = join(repoRoot, 'styles');
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `sidebar-redesign-phase1-${new Date().toISOString().slice(0, 10)}`);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

function startStatic() {
  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    let rel = decodeURIComponent(url.pathname);
    if (rel.startsWith('/styles/')) {
      const file = join(stylesRoot, rel.slice('/styles/'.length));
      if (!file.startsWith(stylesRoot) || !existsSync(file)) {
        res.writeHead(404);
        res.end('not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/css', 'Cache-Control': 'no-store' });
      res.end(readFileSync(file));
      return;
    }
    const prefix = '/design-lab/regulatory-intelligence';
    if (!rel.startsWith(prefix)) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    rel = rel.slice(prefix.length) || '/index.html';
    if (rel.endsWith('/')) rel += 'index.html';
    const file = join(labRoot, rel);
    if (!file.startsWith(labRoot) || !existsSync(file) || statSync(file).isDirectory()) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, origin: `http://127.0.0.1:${port}` });
    });
  });
}

const { server, origin } = await startStatic();
const BASE = `${origin}/design-lab/regulatory-intelligence/index.html`;

mkdirSync(OUT, { recursive: true });
const prior = join(repoRoot, 'docs', 'uat', 'evidence', 'design-lab-nav-modes-2026-11-27', 'nav-expanded.png');
if (existsSync(prior)) {
  copyFileSync(prior, join(OUT, '01-sidebar-before-reference.png'));
}

const browser = await chromium.launch(playwrightLaunchOptions());
const context = await browser.newContext();
await context.addInitScript(() => localStorage.setItem('forgeniq-ri-presentation-mode', '1'));
const page = await context.newPage({ viewport: { width: 1440, height: 900 } });

await page.goto(`${BASE}#/dashboard`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
await page.waitForSelector('#ri-sidebar .ri-sidebar__nav', { timeout: 60_000 });

await page.evaluate(() => {
  localStorage.setItem('forgeniq-ri-sidebar-mode', 'expanded');
  document.querySelector('[data-nav-section="horizon"] [data-nav-collapse]')?.click();
});
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(600);
await page.screenshot({ path: join(OUT, '02-sidebar-expanded.png') });

const toggle = page.locator('#ri-sidebar-width-toggle');
await toggle.hover();
await page.waitForTimeout(200);
await page.screenshot({ path: join(OUT, '03-collapse-button-hover.png') });

await toggle.click();
await page.waitForTimeout(400);
await page.screenshot({ path: join(OUT, '04-sidebar-collapsed.png') });

await toggle.hover();
await page.waitForTimeout(200);
await page.screenshot({ path: join(OUT, '05-expand-button-hover.png') });

await page.locator('a.ri-sidebar__link[href="#/ask-ri"]').hover();
await page.waitForTimeout(300);
await page.screenshot({ path: join(OUT, '06-collapsed-tooltip-ask-ri.png') });

await page.goto(`${BASE}#/obligations`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(500);
await page.screenshot({ path: join(OUT, '07-sidebar-active-page.png') });

await page.evaluate(() => localStorage.setItem('forgeniq-ri-sidebar-mode', 'expanded'));
await page.reload({ waitUntil: 'domcontentloaded' });
await page.evaluate(() => document.querySelector('[data-nav-section="ri"] .ri-sidebar__group-btn')?.click());
await page.waitForTimeout(400);
await page.screenshot({ path: join(OUT, '08-sidebar-group-expanded.png') });

await page.evaluate(() => localStorage.setItem('forgeniq-ri-sidebar-mode', 'expanded'));
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(400);
await page.screenshot({ path: join(OUT, '09-workspace-sidebar-expanded.png'), fullPage: false });

await page.evaluate(() => localStorage.setItem('forgeniq-ri-sidebar-mode', 'collapsed'));
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(400);
await page.screenshot({ path: join(OUT, '10-workspace-sidebar-collapsed.png'), fullPage: false });

const checks = await page.evaluate(() => ({
  railToggle: Boolean(document.querySelector('.ri-sidebar__rail-toggle')),
  iconStroke: document.querySelector('.ri-sidebar__icon svg')?.getAttribute('stroke') === 'currentColor',
  labelsHiddenCollapsed: document.documentElement.dataset.riNavMode === 'collapsed',
}));
writeFileSync(join(OUT, 'CHECKS.json'), JSON.stringify({ base: BASE, checks, at: new Date().toISOString() }, null, 2));
await browser.close();
server.close();
console.log('sidebar phase1 screenshots:', OUT);
if (!checks.railToggle || !checks.iconStroke) process.exit(1);