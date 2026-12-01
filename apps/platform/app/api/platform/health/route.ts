/**
 * PERF-006 — lightweight JSON health for local/staging probes (5s client timeout).
 * No Clerk session or datastore access.
 */
export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(
    {
      ok: true,
      service: 'forgeniq-platform',
      build: process.env.FORGENIQ_BUILD_ID ?? 'local-dev',
      ts: new Date().toISOString(),
    },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}