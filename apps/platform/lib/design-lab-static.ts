import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getDesignLabRegulatoryIntelligenceRoot } from '@/lib/monorepo-paths';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
};

export function resolveDesignLabRelativePath(segments: string[] | undefined): string | null {
  const parts = segments?.filter(Boolean) ?? [];
  let rel = parts.join('/');
  if (!rel) rel = 'index.html';
  else if (rel.endsWith('/')) rel += 'index.html';
  const labRoot = getDesignLabRegulatoryIntelligenceRoot();
  const rootResolved = path.resolve(labRoot);
  const absResolved = path.resolve(labRoot, rel);
  if (absResolved !== rootResolved && !absResolved.startsWith(rootResolved + path.sep)) {
    return null;
  }
  if (!existsSync(absResolved)) return null;
  if (statSync(absResolved).isDirectory()) {
    const index = path.join(absResolved, 'index.html');
    return existsSync(index) ? index : null;
  }
  return absResolved;
}

const PUBLISHABLE_KEY_PATTERN = /^pk_(live|test)_[A-Za-z0-9+/=_-]+$/;

/** Exposes the (public) Clerk publishable key so the bundle can load the Clerk browser SDK. */
export type DesignLabProductShell = 'regulatory_intelligence' | 'risk_controls';

export function readDesignLabProductMode(): DesignLabProductShell {
  return 'regulatory_intelligence';
}

export function injectProductShellMeta(html: string, product: DesignLabProductShell): string {
  if (!html.includes('</head>')) return html;
  let out = html.replace(
    '</head>',
    `  <meta name="forgeniq-product" content="${product}">\n</head>`,
  );
  if (product === 'risk_controls') {
    out = out.replace(
      /<title>[^<]*<\/title>/,
      '<title>FORGENIQ — Risk &amp; Controls</title>',
    );
    out = out.replace(
      /id="ri-environment-banner"[^>]*>[^<]+</,
      'id="ri-environment-banner" class="ri-demo-banner ri-environment-banner--demo">RISK &amp; CONTROLS — Operational GRC (connected staging). Regulatory Intelligence corpus features are on hold.<',
    );
  }
  return out;
}

export function injectClerkPublishableKey(html: string, publishableKey: string | undefined): string {
  const key = publishableKey?.trim();
  if (!key || !PUBLISHABLE_KEY_PATTERN.test(key) || !html.includes('</head>')) return html;
  return html.replace('</head>', `  <meta name="forgeniq-clerk-publishable-key" content="${key}">\n</head>`);
}

function readBuildId(): string {
  try {
    const idPath = path.join(process.cwd(), '.forgeniq-build-id');
    if (existsSync(idPath)) return readFileSync(idPath, 'utf8').trim().slice(0, 12) || 'dev';
  } catch {
    /* ignore */
  }
  return 'dev';
}

/**
 * PERF-002 — cache immutable/versioned static assets; never cache HTML (boot + Clerk key injection).
 * API/auth/tenant data are not served through this helper.
 */
export function cacheControlForDesignLabAsset(filePath: string): string {
  const normalized = filePath.replace(/\\/g, '/');
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.html') return 'no-store';
  // Bundled JS/CSS chunks + content-hashed chunk filenames
  if (normalized.includes('/js/dist/')) {
    return 'public, max-age=31536000, immutable';
  }
  if (ext === '.css' || ext === '.map' || ext === '.woff2' || ext === '.svg' || ext === '.png' || ext === '.webp') {
    // Local dev: always revalidate scoped CSS so visual fixes are not pinned for 24h.
    if (process.env.NODE_ENV === 'development' && ext === '.css') {
      return 'no-store';
    }
    // HTML stamps ?v=buildId on CSS; URL change invalidates.
    return 'public, max-age=86400, must-revalidate';
  }
  // Unbundled source modules (debug fallback) — do not long-cache.
  if (ext === '.js' || ext === '.mjs' || ext === '.json') return 'no-store';
  return 'public, max-age=60';
}

export async function designLabFileResponse(
  filePath: string | null,
  options?: { productShell?: DesignLabProductShell },
): Promise<NextResponse> {
  if (!filePath) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const cacheControl = cacheControlForDesignLabAsset(filePath);
  if (ext === '.html' || ext === '.css' || ext === '.js' || ext === '.mjs' || ext === '.json' || ext === '.map') {
    const raw = await readFile(filePath, 'utf8');
    let withVersion = ext === '.html' ? stampDesignLabAssetVersion(raw) : raw;
    if (ext === '.html' && options?.productShell) {
      withVersion = injectProductShellMeta(withVersion, options.productShell);
    }
    const body =
      ext === '.html' ? injectClerkPublishableKey(withVersion, process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) : withVersion;
    return new NextResponse(body, {
      status: 200,
      headers: {
        'Content-Type': type,
        'Cache-Control': cacheControl,
      },
    });
  }
  const stream = createReadStream(filePath);
  return new NextResponse(stream as unknown as BodyInit, {
    status: 200,
    headers: { 'Content-Type': type, 'Cache-Control': cacheControl },
  });
}

/** Bust HTML entry references so a new release cannot reuse a cached app.js from an older deploy. */
function bundledAppEntryExists(): boolean {
  const labRoot = getDesignLabRegulatoryIntelligenceRoot();
  return existsSync(path.join(labRoot, 'js', 'dist', 'app.js'));
}

function cssAssetVersionToken(cssFileName: string, baseVersion: string): string {
  const labRoot = getDesignLabRegulatoryIntelligenceRoot();
  const abs = path.join(labRoot, 'css', cssFileName);
  try {
    const stat = statSync(abs);
    const sig = createHash('sha256')
      .update(`${stat.mtimeMs}:${stat.size}`)
      .digest('hex')
      .slice(0, 10);
    return `${baseVersion}-${sig}`;
  } catch {
    return baseVersion;
  }
}

function bundledJsVersionToken(baseVersion: string): string {
  const labRoot = getDesignLabRegulatoryIntelligenceRoot();
  const abs = path.join(labRoot, 'js', 'dist', 'app.js');
  try {
    const stat = statSync(abs);
    const sig = createHash('sha256')
      .update(`${stat.mtimeMs}:${stat.size}`)
      .digest('hex')
      .slice(0, 10);
    return `${baseVersion}-${sig}`;
  } catch {
    return baseVersion;
  }
}

export function stampDesignLabAssetVersion(html: string): string {
  const version = encodeURIComponent(readBuildId());
  let out = html;
  // PERF-001 / PERF-006 — prefer single bundled entry (avoids hundreds of dev-server round-trips).
  if (bundledAppEntryExists()) {
    out = out.replace(
      /\/design-lab\/regulatory-intelligence\/js\/app\.js/g,
      '/design-lab/regulatory-intelligence/js/dist/app.js',
    );
  }
  const jsVersion = encodeURIComponent(bundledJsVersionToken(decodeURIComponent(version)));
  out = out.replace(
    /\/design-lab\/regulatory-intelligence\/js\/dist\/app\.js(?:\?[^"']*)?"/g,
    `/design-lab/regulatory-intelligence/js/dist/app.js?v=${jsVersion}"`,
  );
  // Legacy unbundled entry (debug only when bundle missing)
  out = out.replace(
    /\/design-lab\/regulatory-intelligence\/js\/app\.js(?:\?[^"']*)?"/g,
    `/design-lab/regulatory-intelligence/js/app.js?v=${version}"`,
  );
  out = out.replace(
    /\/design-lab\/regulatory-intelligence\/css\/([^"'?]+\.css)(?:\?[^"']*)?/g,
  ($full, cssFile) =>
      `/design-lab/regulatory-intelligence/css/${cssFile}?v=${encodeURIComponent(cssAssetVersionToken(cssFile, decodeURIComponent(version)))}`,
  );
  return out;
}

export async function serveDesignLabSegments(segments: string[] | undefined): Promise<NextResponse> {
  return designLabFileResponse(resolveDesignLabRelativePath(segments));
}

export async function serveRiskControlsDesignLabSegments(segments: string[] | undefined): Promise<NextResponse> {
  return designLabFileResponse(resolveDesignLabRelativePath(segments), { productShell: 'risk_controls' });
}
