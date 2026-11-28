import 'server-only';

import type Stripe from 'stripe';
import type { SupabaseClient } from '@supabase/supabase-js';
import { syncOrganisationEntitlementsFromSubscription } from '@/lib/commercial/entitlement-sync';
import { logCommercialAudit } from '@/lib/commercial/audit';

export type WebhookProcessResult = {
  status: 'processed' | 'duplicate' | 'ignored' | 'failed';
  detail?: string;
};

function organisationIdFromCustomer(
  customer: Stripe.Customer | Stripe.DeletedCustomer | string,
): string | null {
  if (typeof customer === 'string') return null;
  if ('deleted' in customer && customer.deleted) return null;
  const meta = customer.metadata?.forgeniq_organisation_id?.trim();
  return meta && /^[0-9a-f-]{36}$/i.test(meta) ? meta : null;
}

async function upsertSubscriptionRow(
  admin: SupabaseClient,
  organisationId: string,
  sub: Stripe.Subscription,
): Promise<void> {
  const priceIds = sub.items.data.map((item) => item.price.id);
  const row = {
    organisation_id: organisationId,
    stripe_subscription_id: sub.id,
    status: sub.status,
    stripe_price_ids: priceIds,
    current_period_end: sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null,
    trial_end: sub.trial_end ? new Date(sub.trial_end * 1000).toISOString() : null,
    cancel_at_period_end: sub.cancel_at_period_end,
    metadata: sub.metadata ?? {},
  };
  const { data: existing } = await admin
    .from('organisation_subscriptions')
    .select('id')
    .eq('stripe_subscription_id', sub.id)
    .maybeSingle();
  const { error } = existing?.id
    ? await admin.from('organisation_subscriptions').update(row).eq('stripe_subscription_id', sub.id)
    : await admin.from('organisation_subscriptions').insert(row);
  if (error) throw new Error(error.message);
}

async function setCommercialStatus(
  admin: SupabaseClient,
  organisationId: string,
  status: string,
  billingSuspended: boolean,
): Promise<void> {
  const { error } = await admin
    .from('organisation_commercial')
    .update({ subscription_status: status, billing_suspended: billingSuspended })
    .eq('organisation_id', organisationId);
  if (error) throw new Error(error.message);
}

export async function processStripeWebhookEvent(
  admin: SupabaseClient,
  event: Stripe.Event,
): Promise<WebhookProcessResult> {
  const { data: existing, error: dupErr } = await admin
    .from('stripe_webhook_events')
    .select('stripe_event_id, processing_status')
    .eq('stripe_event_id', event.id)
    .maybeSingle();
  if (dupErr) throw new Error(dupErr.message);
  if (existing?.processing_status === 'processed') {
    return { status: 'duplicate' };
  }

  const { error: insErr } = await admin.from('stripe_webhook_events').insert({
    stripe_event_id: event.id,
    event_type: event.type,
    livemode: event.livemode,
    payload: { id: event.id, type: event.type, created: event.created },
    processing_status: 'pending',
    received_at: new Date().toISOString(),
  });
  if (insErr && !/duplicate|unique/i.test(insErr.message)) throw new Error(insErr.message);

  try {
    let organisationId: string | null = null;

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      organisationId = session.metadata?.forgeniq_organisation_id?.trim() || null;
      if (organisationId && session.customer) {
        const customerId = typeof session.customer === 'string' ? session.customer : session.customer.id;
        await admin
          .from('organisation_commercial')
          .update({
            stripe_customer_id: customerId,
            onboarding_step: 'complete',
            subscription_status: 'active',
          })
          .eq('organisation_id', organisationId);
        await admin
          .from('organisations')
          .update({ entitlement_source: 'stripe' })
          .eq('id', organisationId)
          .neq('entitlement_source', 'legacy_default');
        await logCommercialAudit(admin, {
          organisationId,
          eventType: 'checkout_completed',
          payload: { sessionId: session.id },
        });
      }
    }

    const subscriptionEvents = new Set([
      'customer.subscription.created',
      'customer.subscription.updated',
      'customer.subscription.deleted',
    ]);

    if (subscriptionEvents.has(event.type)) {
      const sub = event.data.object as Stripe.Subscription;
      organisationId =
        sub.metadata?.forgeniq_organisation_id?.trim() ||
        organisationIdFromCustomer(sub.customer) ||
        null;
      if (!organisationId && sub.customer) {
        const { data: commercial } = await admin
          .from('organisation_commercial')
          .select('organisation_id')
          .eq(
            'stripe_customer_id',
            typeof sub.customer === 'string' ? sub.customer : sub.customer.id,
          )
          .maybeSingle();
        organisationId = commercial?.organisation_id ?? null;
      }
      if (organisationId) {
        if (event.type === 'customer.subscription.deleted') {
          await upsertSubscriptionRow(admin, organisationId, { ...sub, status: 'canceled' });
          await setCommercialStatus(admin, organisationId, 'canceled', true);
          await syncOrganisationEntitlementsFromSubscription(admin, {
            organisationId,
            stripePriceIds: [],
            subscriptionStatus: 'canceled',
            billingSuspended: true,
          });
        } else {
          await upsertSubscriptionRow(admin, organisationId, sub);
          const suspended = ['past_due', 'unpaid', 'canceled', 'paused'].includes(sub.status);
          await setCommercialStatus(admin, organisationId, sub.status, suspended);
          const priceIds = sub.items.data.map((i) => i.price.id);
          await syncOrganisationEntitlementsFromSubscription(admin, {
            organisationId,
            stripePriceIds: priceIds,
            subscriptionStatus: sub.status,
            billingSuspended: suspended,
          });
        }
        await logCommercialAudit(admin, {
          organisationId,
          eventType: `stripe_${event.type}`,
          payload: { subscriptionId: sub.id, status: sub.status },
        });
      }
    }

    if (event.type === 'invoice.payment_failed') {
      const invoice = event.data.object as Stripe.Invoice;
      const custId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id;
      if (custId) {
        const { data: commercial } = await admin
          .from('organisation_commercial')
          .select('organisation_id')
          .eq('stripe_customer_id', custId)
          .maybeSingle();
        if (commercial?.organisation_id) {
          await setCommercialStatus(admin, commercial.organisation_id, 'past_due', true);
          await syncOrganisationEntitlementsFromSubscription(admin, {
            organisationId: commercial.organisation_id,
            stripePriceIds: [],
            subscriptionStatus: 'past_due',
            billingSuspended: true,
          });
        }
      }
    }

    await admin
      .from('stripe_webhook_events')
      .update({ processing_status: 'processed', processed_at: new Date().toISOString() })
      .eq('stripe_event_id', event.id);

    return { status: 'processed' };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown_error';
    await admin
      .from('stripe_webhook_events')
      .update({ processing_status: 'failed', processed_at: new Date().toISOString(), error_message: message })
      .eq('stripe_event_id', event.id);
    return { status: 'failed', detail: message };
  }
}