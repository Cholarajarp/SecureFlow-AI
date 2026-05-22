import { NextResponse } from "next/server";
import { getStripe, upsertSubscriptionFromStripe } from "@/lib/billing/stripe";
import { requireEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

export async function POST(request: Request) {
  const stripe = getStripe();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing Stripe signature" }, { status: 400 });
  }

  const body = await request.text();
  let event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, requireEnv("STRIPE_WEBHOOK_SECRET"));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid signature" }, { status: 400 });
  }

  try {
    if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      await upsertSubscriptionFromStripe(event.data.object);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    logger.error("stripe_webhook_failed", { type: event.type, error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}
