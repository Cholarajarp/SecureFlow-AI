import Stripe from "stripe";
import { env, requireEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { AppError } from "@/lib/errors";

export function getStripe() {
  return new Stripe(requireEnv("STRIPE_SECRET_KEY"), {
    apiVersion: "2026-04-22.dahlia",
    typescript: true
  });
}

function planForPrice(priceId: string) {
  if (priceId === env.STRIPE_PRICE_ENTERPRISE) return "enterprise" as const;
  if (priceId === env.STRIPE_PRICE_PRO) return "pro" as const;
  return "free" as const;
}

export async function createCheckoutSession(input: {
  orgId: string;
  email: string;
  priceId: string;
  appUrl: string;
}) {
  const stripe = getStripe();
  const admin = createSupabaseAdminClient();
  const { data: org, error } = await admin.from("organizations").select("*").eq("id", input.orgId).single();
  if (error || !org) {
    throw new AppError(`Organization not found: ${error?.message ?? input.orgId}`, "org_not_found", 404, error);
  }

  let customerId = org.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: input.email,
      name: org.name,
      metadata: { org_id: input.orgId }
    });
    customerId = customer.id;
    await admin.from("organizations").update({ stripe_customer_id: customerId }).eq("id", input.orgId);
  }

  return stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: input.priceId, quantity: 1 }],
    success_url: `${input.appUrl}/billing?checkout=success`,
    cancel_url: `${input.appUrl}/billing?checkout=cancelled`,
    allow_promotion_codes: true,
    subscription_data: {
      metadata: { org_id: input.orgId }
    },
    metadata: { org_id: input.orgId }
  });
}

export async function createBillingPortalSession(input: {
  orgId: string;
  appUrl: string;
}) {
  const stripe = getStripe();
  const admin = createSupabaseAdminClient();
  const { data: org, error } = await admin.from("organizations").select("stripe_customer_id").eq("id", input.orgId).single();
  if (error || !org?.stripe_customer_id) {
    throw new AppError("Stripe customer is not configured for this organization.", "stripe_customer_missing", 404, error);
  }

  return stripe.billingPortal.sessions.create({
    customer: org.stripe_customer_id,
    return_url: `${input.appUrl}/billing`
  });
}

export async function upsertSubscriptionFromStripe(subscription: Stripe.Subscription) {
  const admin = createSupabaseAdminClient();
  const orgId = subscription.metadata.org_id;
  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  const item = subscription.items.data[0];
  const priceId = item?.price.id;

  if (!orgId || !customerId || !priceId) {
    throw new AppError("Stripe subscription missing org metadata, customer, or price.", "stripe_metadata_missing", 400);
  }

  const row = {
    org_id: orgId,
    stripe_subscription_id: subscription.id,
    stripe_customer_id: customerId,
    status: subscription.status,
    price_id: priceId,
    current_period_start: item?.current_period_start ? new Date(item.current_period_start * 1000).toISOString() : null,
    current_period_end: item?.current_period_end ? new Date(item.current_period_end * 1000).toISOString() : null,
    cancel_at_period_end: subscription.cancel_at_period_end
  };

  const { error } = await admin.from("billing_subscriptions").upsert(row, { onConflict: "stripe_subscription_id" });
  if (error) {
    throw new AppError(`Subscription upsert failed: ${error.message}`, "subscription_upsert_failed", 500, error);
  }

  await admin.from("organizations").update({ plan: planForPrice(priceId), stripe_customer_id: customerId }).eq("id", orgId);
}
