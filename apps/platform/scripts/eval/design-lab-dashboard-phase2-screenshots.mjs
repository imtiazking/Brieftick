#!/usr/bin/env node
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { mkdirSync, writeFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { playwrightLaunchOptions } from './playwright-ci-launch.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const labRoot = join(repoRoot, 'design-lab', 'regulatory-intelligence');
const stylesRoot = join(repoRoot, 'styles');
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `dashboard-phase2-2026-11-29`);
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

const browser = await chromium.launch(playwrightLaunchOptions());

async function capture(label, hash, viewport, sidebarMode) {
  const context = await browser.newContext({ viewport });
  await context.addInitScript(() => {
    localStorage.setItem('forgeniq-ri-presentation-mode', '1');
    localStorage.setItem('forgeniq-ri-sidebar-mode', sidebarMode);
  });
  const page = await context.newPage();
  await page.goto(`${BASE}${hash.startsWith('/') ? `#${hash}` : hash}`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForSelector('#ri-sidebar .ri-sidebar__nav', { timeout: 60_000 });
  await page.waitForSelector('#ri-main .ri-dash-compare, #ri-main [data-dash-concept]', { timeout: 60_000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(OUT, `${label}.png`), fullPage: false });
  const rail = await page.evaluate(() => ({
    toggle: Boolean(document.querySelector('#ri-sidebar-width-toggle')),
    concept: document.querySelector('[data-dash-concept]')?.dataset.dashConcept,
  }));
  await context.close();
  return rail;
}

const checks = {};
await capture('00-comparison-index', '/dashboard-concepts', { width: 1440, height: 900 }, 'expanded');
for (let i = 1; i <= 5; i++) {
  checks[`c${i}Expanded`] = await capture(`c${i}-desktop-expanded`, `/dashboard-concepts/${i}`, { width: 1440, height: 900 }, 'expanded');
  checks[`c${i}Collapsed`] = await capture(`c${i}-desktop-collapsed`, `/dashboard-concepts/${i}`, { width: 1440, height: 900 }, 'collapsed');
  await capture(`c${i}-desktop-wide`, `/dashboard-concepts/${i}`, { width: 1680, height: 1000 }, 'expanded');
  await capture(`c${i}-responsive`, `/dashboard-concepts/${i}`, { width: 720, height: 900 }, 'expanded');
}

writeFileSync(join(OUT, 'CHECKS.json'), JSON.stringify({ base: BASE, checks, at: new Date().toISOString() }, null, 2));
await browser.close();
server.close();
console.log('dashboard phase2 screenshots:', OUT);
const ok = Object.values(checks).every((c) => c.toggle && c.concept);
process.exit(ok ? 0 : 1);