'use client';

import { useEffect, useState } from 'react';

export default function AccountPage() {
  const [payload, setPayload] = useState<Record<string, unknown> | null>(null);
  const [admin, setAdmin] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void (async () => {
      const [sub, org] = await Promise.all([
        fetch('/api/commercial/subscription'),
        fetch('/api/commercial/admin/organisation'),
      ]);
      const subBody = await sub.json().catch(() => ({}));
      const orgBody = await org.json().catch(() => ({}));
      if (!sub.ok) setError(subBody.error ?? 'subscription_unavailable');
      else setPayload(subBody);
      if (org.ok) setAdmin(orgBody);
    })();
  }, []);

  async function openBillingPortal() {
    const res = await fetch('/api/commercial/billing-portal', { method: 'POST' });
    const body = await res.json().catch(() => ({}));
    if (body.url) window.location.href = body.url;
    else setError(body.error ?? 'billing_portal_unavailable');
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12 text-zinc-100">
      <h1 className="mb-6 text-2xl font-semibold">Organisation account</h1>
      {error ? <p className="mb-4 text-sm text-red-400">{error}</p> : null}
      {payload ? (
        <pre className="mb-6 overflow-auto rounded border border-zinc-800 bg-zinc-950 p-4 text-xs">{JSON.stringify(payload, null, 2)}</pre>
      ) : null}
      {admin ? (
        <pre className="mb-6 overflow-auto rounded border border-zinc-800 bg-zinc-950 p-4 text-xs">{JSON.stringify(admin, null, 2)}</pre>
      ) : null}
      <button type="button" className="rounded bg-amber-600 px-4 py-2 text-sm" onClick={() => void openBillingPortal()}>
        Stripe customer billing portal (test)
      </button>
    </main>
  );
}