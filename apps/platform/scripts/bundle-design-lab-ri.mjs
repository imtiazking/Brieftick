#!/usr/bin/env node
/**
 * PERF-001 — Bundle Design Lab RI browser entry to cut native ES module waterfall.
 * Source of truth remains design-lab/regulatory-intelligence/js (unbundled).
 * Output: design-lab-bundle/regulatory-intelligence/js/dist/ (and mirrored under source dist for local file:// checks).
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const platformRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const monorepoRoot = join(platformRoot, '..', '..');
const srcEntry = join(monorepoRoot, 'design-lab', 'regulatory-intelligence', 'js', 'app.js');
const outDirs = [
  join(monorepoRoot, 'design-lab', 'regulatory-intelligence', 'js', 'dist'),
  join(platformRoot, 'design-lab-bundle', 'regulatory-intelligence', 'js', 'dist'),
];

if (!existsSync(srcEntry)) {
  console.error('bundle-design-lab-ri: missing entry', srcEntry);
  process.exit(1);
}

const buildIdPath = join(platformRoot, '.forgeniq-build-id');
const buildId = existsSync(buildIdPath)
  ? readFileSync(buildIdPath, 'utf8').trim().slice(0, 12) || 'dev'
  : 'dev';

/** @type {esbuild.BuildOptions} */
const shared = {
  entryPoints: [srcEntry],
  bundle: true,
  format: 'esm',
  splitting: true,
  platform: 'browser',
  target: ['es2022'],
  sourcemap: true,
  logLevel: 'warning',
  // Node-only helpers are dynamically imported behind environment checks; keep them external.
  external: ['node:fs', 'node:path', 'node:url', 'node:crypto'],
  chunkNames: 'chunks/[name]-[hash]',
  entryNames: 'app',
  assetNames: 'assets/[name]-[hash]',
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'production'),
  },
  banner: {
    js: `/* FORGENIQ RI Design Lab bundle ${buildId} */`,
  },
};

for (const outdir of outDirs) {
  rmSync(outdir, { recursive: true, force: true });
  mkdirSync(outdir, { recursive: true });
  const result = await esbuild.build({
    ...shared,
    outdir,
    metafile: true,
  });
  const outputs = Object.keys(result.metafile.outputs || {});
  const entryOut = outputs.find((p) => p.replace(/\\/g, '/').endsWith('/js/dist/app.js'));
  const entryBytes = entryOut ? result.metafile.outputs[entryOut].bytes : 0;
  const chunkCount = outputs.filter((p) => p.includes(`${join('js', 'dist')}`) || p.includes('js/dist')).length;
  const hash = createHash('sha256')
    .update(entryOut ? readFileSync(entryOut) : Buffer.from(buildId))
    .digest('hex')
    .slice(0, 12);
  writeFileSync(
    join(outdir, 'manifest.json'),
    JSON.stringify(
      {
        buildId,
        contentHash: hash,
        entry: 'app.js',
        generatedAt: new Date().toISOString(),
        outputs: outputs.map((p) => p.replace(/\\/g, '/').split('/js/dist/').pop()),
        entryBytes,
        outputCount: chunkCount,
      },
      null,
      2,
    ),
  );
  console.log(
    `bundle-design-lab-ri: ${outdir} — ${chunkCount} outputs, entry≈${Math.round(entryBytes / 1024)}KB, hash=${hash}`,
  );
}
