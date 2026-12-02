#!/usr/bin/env node
/**
 * Static inventory for RI operational integration audit (code-derived; not hosted UAT).
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

function walkRouteFiles(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walkRouteFiles(full, acc);
    else if (name === 'route.ts') acc.push(full);
  }
  return acc;
}

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const outDir = join(repoRoot, 'docs/uat/evidence/ri-ops-integration-audit-2026-12-02');
mkdirSync(outDir, { recursive: true });

const catalogPath = join(repoRoot, 'design-lab/regulatory-intelligence/js/dashboard-concepts/concept1-widget-catalog.js');
const catalogSrc = readFileSync(catalogPath, 'utf8');
const widgetMatches = [...catalogSrc.matchAll(/\{\s*key:\s*'([^']+)'/g)];
const widgets = widgetMatches.map((m, i) => ({
  key: m[1],
  index: i + 1,
}));

const apiRoot = join(repoRoot, 'apps/platform/app/api/ri-lab');
const apiRoutes = walkRouteFiles(apiRoot).map((full) => {
  const rel = full.replace(repoRoot + join.sep, '').replace(/\\/g, '/');
  const route = rel
    .replace(/^apps\/platform\/app\/api\/ri-lab/, '/api/ri-lab')
    .replace(/\/route\.ts$/, '')
    .replace(/\[(\w+)\]/g, ':$1');
  return { path: route, file: rel };
});

const routeInventoryPath = join(repoRoot, 'docs/uat/RI-PHASE-C-ROUTE-INVENTORY.md');
let routeInventoryLines = 0;
try {
  routeInventoryLines = readFileSync(routeInventoryPath, 'utf8').split('\n').filter((l) => l.startsWith('| `#/')).length;
} catch {
  routeInventoryLines = 0;
}

const payload = {
  generatedAt: new Date().toISOString(),
  commitNote: 'Local working tree — not deployed',
  metrics: {
    dashboardWidgetsCatalogued: widgets.length,
    riLabApiRoutes: apiRoutes.length,
    operationalRoutesDocumented: routeInventoryLines,
  },
  widgets,
  apis: apiRoutes,
};

writeFileSync(join(outDir, 'widget-api-inventory.json'), JSON.stringify(payload, null, 2));

const widgetRegister = widgets.map((w) => ({
  widgetKey: w.key,
  status: 'AUDIT_REQUIRED',
  verification: 'code_inspection',
  notes: 'See RI-OPS-INTEGRATION-CORRECTION-REPORT.md for per-widget classification after hosted pass.',
}));

writeFileSync(join(outDir, 'WIDGET-INTEGRATION-REGISTER.json'), JSON.stringify(widgetRegister, null, 2));
writeFileSync(
  join(outDir, 'API-INTEGRATION-REGISTER.json'),
  JSON.stringify(
    apiRoutes.map((a) => ({
      endpoint: a.path,
      status: 'INVENTORY_ONLY',
      verifiedOperationalData: false,
      source: a.file,
    })),
    null,
    2,
  ),
);

console.log(JSON.stringify(payload.metrics, null, 2));
console.log(`Wrote registers to ${outDir}`);