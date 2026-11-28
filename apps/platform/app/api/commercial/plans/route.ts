import { NextResponse } from 'next/server';
import { plansWithConfiguredPrices } from '@/lib/commercial/stripe-catalogue';
import { isCommercialPlatformEnabled } from '@/lib/commercial/config';

export async function GET() {
  if (!isCommercialPlatformEnabled()) {
    return NextResponse.json({ ok: false, error: 'commercial_disabled' }, { status: 404 });
  }
  const plans = plansWithConfiguredPrices().map((p) => ({
    key: p.key,
    label: p.label,
    products: p.products,
    interval: p.interval,
    trialDays: p.trialDays ?? 0,
    seatBased: p.seatBased,
  }));
  return NextResponse.json({ ok: true, testModeOnly: true, plans });
}