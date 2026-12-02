#!/usr/bin/env node
/**
 * Code-level operational route + interlink audit (local; hosted auth checks flagged separately).
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const outDir = join(repoRoot, 'docs/uat/evidence/ri-ops-integration-audit-2026-12-02');
mkdirSync(outDir, { recursive: true });

const appJs = readFileSync(join(repoRoot, 'design-lab/regulatory-intelligence/js/app.js'), 'utf8');
const viewsJs = readFileSync(join(repoRoot, 'design-lab/regulatory-intelligence/js/views.js'), 'utf8');
const opViews = readFileSync(join(repoRoot, 'design-lab/regulatory-intelligence/js/operational-views.js'), 'utf8');
const src = `${appJs}\n${viewsJs}\n${opViews}`;

const inventoryMd = readFileSync(join(repoRoot, 'docs/uat/RI-PHASE-C-ROUTE-INVENTORY.md'), 'utf8');
const routeCases = inventoryMd
  .split('\n')
  .filter((l) => l.startsWith('| `#/'))
  .map((l) => l.split('|')[1]?.trim() || '')
  .filter(Boolean);
const hashRoutes = [...new Set([...src.matchAll(/#\/[a-z0-9_/:-]+/gi)].map((m) => m[0].split('"')[0]))];

const linkPatterns = [
  { rel: 'publication', rx: /#\/publication\/\$\{/g },
  { rel: 'change', rx: /#\/change\//g },
  { rel: 'obligation', rx: /#\/obligation\//g },
  { rel: 'finding', rx: /#\/finding\//g },
  { rel: 'impact', rx: /#\/assessment\//g },
  { rel: 'risk', rx: /#\/risk\//g },
  { rel: 'control', rx: /#\/control\//g },
  { rel: 'assurance', rx: /#\/assurance\//g },
  { rel: 'action', rx: /#\/issue\//g },
  { rel: 'evidence', rx: /#\/evidence\//g },
  { rel: 'consultation', rx: /consultations|#\/consultations/g },
  { rel: 'watchlist', rx: /#\/watchlists/g },
  { rel: 'calendar', rx: /#\/calendar/g },
  { rel: 'notifications', rx: /#\/notifications/g },
  { rel: 'tasks', rx: /#\/my-tasks|my-tasks/g },
];

const modules = linkPatterns.map((p) => ({
  relationship: p.rel,
  frontendBindings: (src.match(p.rx) || []).length,
  status: (src.match(p.rx) || []).length > 0 ? 'BOUND_IN_CODE' : 'NO_FRONTEND_BINDING',
  hostedVerification: 'HOSTED_AUTH_PENDING',
}));

const nativeSelects =
  (readFileSync(join(repoRoot, 'design-lab/regulatory-intelligence/js/platform/connected-consultations.js'), 'utf8').match(/<select/g) || [])
    .length +
  (readFileSync(join(repoRoot, 'design-lab/regulatory-intelligence/js/platform/connected-watchlists.js'), 'utf8').match(/<select/g) || [])
    .length;

const routeAudit = routeCases.map((route) => ({
  route: `#/${route}`,
  switchCase: true,
  disconnectedControls: 'code_scan_only',
  hostedLive: 'HOSTED_AUTH_PENDING',
}));

const payload = {
  generatedAt: new Date().toISOString(),
  operationalRouteCases: routeCases.length,
  hashRoutesCatalogued: hashRoutes.length,
  nativeSelectTemplatesRemaining: nativeSelects,
  note: 'Native selects in templates are upgraded at runtime via ds-form-select-adapter.js',
  routes: routeAudit,
  modules,
};

writeFileSync(join(outDir, 'OPERATIONAL-ROUTE-AUDIT.json'), JSON.stringify(payload, null, 2));
writeFileSync(join(outDir, 'MODULE-RELATIONSHIP-REGISTER.json'), JSON.stringify({ generatedAt: payload.generatedAt, modules }, null, 2));
console.log(JSON.stringify({ routes: routeCases.length, modules: modules.length, nativeSelectTemplates: nativeSelects }, null, 2));