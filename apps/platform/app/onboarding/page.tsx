'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type Plan = { key: string; label: string; products: string[]; interval: string; trialDays: number };

export default function OnboardingPage() {
  const [step, setStep] = useState<'org' | 'plan' | 'checkout'>('org');
  const [name, setName] = useState('');
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await fetch('/api/commercial/plans');
      if (res.ok) {
        const body = await res.json();
        setPlans(body.plans ?? []);
      }
    })();
  }, []);

  async function createOrg() {
    setLoading(true);
    setMessage('');
    const res = await fetch('/api/commercial/onboarding/organisation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const body = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setMessage(body.error ?? 'Could not create organisation');
      return;
    }
    setStep('plan');
    setMessage(body.idempotent ? 'Resuming your onboarding workspace.' : 'Organisation created.');
  }

  async function startCheckout() {
    if (!selectedPlan) return;
    setLoading(true);
    setMessage('');
    await fetch('/api/commercial/onboarding/progress', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: 'products', data: { planKey: selectedPlan } }),
    });
    const res = await fetch('/api/commercial/checkout/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ planKey: selectedPlan, quantity: 1 }),
    });
    const body = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setMessage(body.error ?? 'Checkout unavailable (Stripe test mode must be configured on staging).');
      return;
    }
    if (body.url) window.location.href = body.url;
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-12 text-zinc-100">
      <h1 className="mb-2 text-2xl font-semibold">FORGENIQ onboarding</h1>
      <p className="mb-8 text-sm text-zinc-400">Test-mode billing only. Existing staging organisations are unchanged.</p>
      {message ? <p className="mb-4 rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm">{message}</p> : null}
      {step === 'org' ? (
        <section>
          <label className="mb-2 block text-sm">Organisation name</label>
          <input
            className="mb-4 w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Acme Compliance Ltd"
          />
          <button
            type="button"
            disabled={loading || !name.trim()}
            className="rounded bg-amber-600 px-4 py-2 text-sm font-medium disabled:opacity-50"
            onClick={() => void createOrg()}
          >
            Continue
          </button>
        </section>
      ) : null}
      {step === 'plan' ? (
        <section>
          <h2 className="mb-4 text-lg">Select products (Stripe test prices)</h2>
          <ul className="mb-6 space-y-2">
            {plans.map((p) => (
              <li key={p.key}>
                <label className="flex cursor-pointer items-start gap-2 rounded border border-zinc-800 p-3">
                  <input
                    type="radio"
                    name="plan"
                    checked={selectedPlan === p.key}
                    onChange={() => setSelectedPlan(p.key)}
                  />
                  <span>
                    <span className="block font-medium">{p.label}</span>
                    <span className="text-xs text-zinc-500">{p.products.join(', ')} · {p.interval}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {plans.length === 0 ? (
            <p className="text-sm text-amber-400">No Stripe test prices configured. Configure STRIPE_TEST_PRICE_* env vars on staging.</p>
          ) : null}
          <button
            type="button"
            disabled={loading || !selectedPlan}
            className="rounded bg-amber-600 px-4 py-2 text-sm font-medium disabled:opacity-50"
            onClick={() => void startCheckout()}
          >
            Continue to test checkout
          </button>
        </section>
      ) : null}
      <p className="mt-10 text-sm">
        Already signed in? <Link className="underline" href="/account">Account</Link>
      </p>
    </main>
  );
}