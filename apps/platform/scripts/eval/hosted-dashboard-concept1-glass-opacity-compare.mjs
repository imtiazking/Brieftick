#!/usr/bin/env node
/**
 * Concept 1 glass — computed-style audit + injected opacity A/B (0%, 6%, 12%).
 * Does not modify shipped CSS; screenshots only for approval.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { requireUatPersonas, runAs } from '../uat/staging-user-sessions.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ORIGIN = (process.env.FORGENIQ_AUTH_BASE || 'https://candidate-staging.forgeniq.com').replace(/\/$/, '');
const LAB = `${ORIGIN}/design-lab/regulatory-intelligence/index.html`;
const DAY = new Date().toISOString().slice(0, 10);
const OUT = join(repoRoot, 'docs', 'uat', 'evidence', `dashboard-phase2-concept1-glass-opacity-${DAY}`);
mkdirSync(OUT, { recursive: true });

const LEVELS = [
  { id: 'opacity-00', alpha: 0, label: '0%' },
  { id: 'opacity-06', alpha: 0.06, label: '6%' },
  { id: 'opacity-12', alpha: 0.12, label: '12% (production)' },
];

function hoverAlpha(base) {
  return Math.min(0.95, base + 0.1);
}

await requireUatPersonas(['A'], { label: 'concept1-glass-opacity-compare' });

const audit = {};
const screenshots = [];

await runAs('A', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${LAB}#/dashboard-concepts/1`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForSelector('[data-dash-concept="1"]', { timeout: 60_000 });
  await page.waitForFunction(() => document.documentElement.dataset.riMounted === '1', null, { timeout: 60_000 });
  await page.waitForSelector('[data-dash-concept="1"] .ri-dash-c1-svg--combo', { timeout: 45_000 });

  audit.computed = await page.evaluate(() => {
    const root = document.querySelector('[data-dash-concept="1"]');
    const kpi = root?.querySelector('.ri-dash-c1-kpi__card');
    const panel = root?.querySelector('.ri-dash-c1-panel--trend');
    const main = document.getElementById('ri-main');
    const before = root && getComputedStyle(root, '::before');

    const pack = (el, name) => {
      if (!el) return { name, missing: true };
      const cs = getComputedStyle(el);
      return {
        name,
        className: el.className,
        background: cs.background,
        backgroundColor: cs.backgroundColor,
        backgroundImage: cs.backgroundImage,
        backdropFilter: cs.backdropFilter || cs.webkitBackdropFilter,
        boxShadow: cs.boxShadow,
        opacity: cs.opacity,
        border: cs.border,
      };
    };

    return {
      deployHead: document.querySelector('link[href*="dashboard-concepts"]')?.href || null,
      cssVars: root
        ? {
            glassBg: getComputedStyle(root).getPropertyValue('--c1-glass-bg').trim(),
            glassBlur: getComputedStyle(root).getPropertyValue('--c1-glass-blur').trim(),
            glassSheen: getComputedStyle(root).getPropertyValue('--c1-glass-sheen').trim(),
          }
        : null,
      conceptBefore: before
        ? {
            content: before.content,
            backgroundImage: before.backgroundImage,
            opacity: before.opacity,
            zIndex: before.zIndex,
          }
        : null,
      main: main ? { background: getComputedStyle(main).background, backgroundImage: getComputedStyle(main).backgroundImage } : null,
      kpi: pack(kpi, 'kpi'),
      panel: pack(panel, 'trend-panel'),
      backdropSupport: CSS.supports('backdrop-filter', 'blur(8px)') || CSS.supports('-webkit-backdrop-filter', 'blur(8px)'),
    };
  });

  audit.overrides = [];
  for (const level of LEVELS) {
    const hoverA = hoverAlpha(level.alpha);
    await page.evaluate(
      ({ alpha, hoverA }) => {
        const id = 'ri-c1-glass-opacity-lab';
        document.getElementById(id)?.remove();
        const tag = document.createElement('style');
        tag.id = id;
        tag.textContent = `
          [data-dash-concept="1"] {
            --c1-glass-bg: rgba(20, 30, 41, ${alpha});
            --c1-glass-bg-hover: rgba(40, 50, 65, ${hoverA});
          }
        `;
        document.head.appendChild(tag);
      },
      { alpha: level.alpha, hoverA },
    );
    await page.waitForTimeout(400);
    const path = join(OUT, `concept1-glass-${level.id}-1920x1080.png`);
    await page.screenshot({ path, fullPage: false });
    const post = await page.evaluate(() => {
      const kpi = document.querySelector('[data-dash-concept="1"] .ri-dash-c1-kpi__card');
      const cs = kpi ? getComputedStyle(kpi) : null;
      return {
        cssVarGlassBg: getComputedStyle(document.querySelector('[data-dash-concept="1"]')).getPropertyValue('--c1-glass-bg').trim(),
        kpiBackgroundImage: cs?.backgroundImage,
        kpiBackdropFilter: cs?.backdropFilter,
      };
    });
    screenshots.push({ ...level, path, hoverAlpha: hoverA, post });
    audit.overrides.push({ level: level.label, alpha: level.alpha, post });
  }

  audit.findings = [
    'Panel fill uses two background layers: top sheen gradient + --c1-glass-bg (see computed backgroundImage).',
    '.ri-dash-concept--1::before paints a full-bleed ambient layer at z-index 0 directly beneath panels (same hue family as glass fill).',
    'Dark drop shadows (0 14px 40px) add perceived solidity; inset highlights add a matte card read.',
    'No separate ri.css rule targets .ri-dash-c1-kpi__card / .ri-dash-c1-panel — tokens come from dashboard-concepts.css.',
    'If 0% vs 12% look similar, backdrop is likely filtering the ::before layer rather than #ri-main gradients alone.',
  ];

  writeFileSync(
    join(OUT, 'GLASS-OPACITY-COMPARE.json'),
    JSON.stringify(
      {
        capturedAt: new Date().toISOString(),
        origin: ORIGIN,
        route: '#/dashboard-concepts/1',
        viewport: '1920x1080',
        audit,
        screenshots,
      },
      null,
      2,
    ),
  );
  writeFileSync(
    join(OUT, 'GLASS-OPACITY-COMPARE.md'),
    `# Concept 1 glass opacity comparison (${DAY})

| Shot | Panel alpha | File |
|---|---|---|
| 0% | \`rgba(20,30,41,0)\` | \`concept1-glass-opacity-00-1920x1080.png\` |
| 6% | \`rgba(20,30,41,0.06)\` | \`concept1-glass-opacity-06-1920x1080.png\` |
| 12% | production token | \`concept1-glass-opacity-12-1920x1080.png\` |

Injected via ephemeral \`#ri-c1-glass-opacity-lab\` style tag only — **no permanent CSS change**.

## Computed-style audit (summary)

See \`GLASS-OPACITY-COMPARE.json\` for full \`background\`, \`backdrop-filter\`, \`box-shadow\`, and \`::before\` data.

## Interpretation notes

${audit.findings.map((f) => `- ${f}`).join('\n')}
`,
  );

  console.log(`hosted-dashboard-concept1-glass-opacity-compare: PASS ${OUT}`);
});