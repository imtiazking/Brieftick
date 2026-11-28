'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function OnboardingCompletePage() {
  const [detail, setDetail] = useState('Confirming subscription via Stripe webhooks…');
  const [entitled, setEntitled] = useState<string[]>([]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void (async () => {
        const res = await fetch('/api/commercial/subscription');
        if (!res.ok) return;
        const body = await res.json();
        setEntitled(body.entitled ?? []);
        if (body.commercial?.onboarding_step === 'complete' || (body.entitled?.length ?? 0) > 0) {
          setDetail('Subscription state synchronised. Product access is granted only after verified webhooks.');
          window.clearInterval(timer);
        }
      })();
    }, 2000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <main className="mx-auto max-w-xl px-6 py-12 text-zinc-100">
      <h1 className="mb-4 text-2xl font-semibold">Onboarding complete</h1>
      <p className="mb-4 text-sm text-zinc-400">{detail}</p>
      {entitled.length > 0 ? (
        <p className="mb-4 text-sm">Active products: {entitled.join(', ')}</p>
      ) : (
        <p className="mb-4 text-sm text-amber-400">
          If products are empty, wait for Stripe webhook processing or check billing in account settings.
        </p>
      )}
      <Link className="underline" href="/design-lab/regulatory-intelligence/index.html#/dashboard">
        Open Regulatory Intelligence
      </Link>
    </main>
  );
}