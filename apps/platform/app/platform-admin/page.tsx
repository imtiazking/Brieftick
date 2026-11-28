'use client';

import { useEffect, useState } from 'react';

export default function PlatformAdminPage() {
  const [recon, setRecon] = useState<Record<string, unknown> | null>(null);
  const [orgs, setOrgs] = useState<unknown[]>([]);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    void (async () => {
      const [r, o] = await Promise.all([
        fetch('/api/platform/super-admin/reconciliation'),
        fetch('/api/platform/super-admin/organisations?limit=25'),
      ]);
      if (r.status === 403 || o.status === 403) {
        setForbidden(true);
        return;
      }
      if (r.ok) setRecon(await r.json());
      if (o.ok) {
        const body = await o.json();
        setOrgs(body.organisations ?? []);
      }
    })();
  }, []);

  if (forbidden) {
    return (
      <main className="mx-auto max-w-xl px-6 py-12 text-zinc-100">
        <h1 className="text-xl font-semibold">Platform administration</h1>
        <p className="mt-4 text-sm text-zinc-400">Restricted to authorised FORGENIQ platform operators. No customer impersonation.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-12 text-zinc-100">
      <h1 className="mb-4 text-2xl font-semibold">Super Admin (staging)</h1>
      <pre className="mb-6 overflow-auto rounded border border-zinc-800 bg-zinc-950 p-4 text-xs">{JSON.stringify(recon, null, 2)}</pre>
      <pre className="overflow-auto rounded border border-zinc-800 bg-zinc-950 p-4 text-xs">{JSON.stringify(orgs, null, 2)}</pre>
    </main>
  );
}