"use server";

import { redirect } from "next/navigation";
import { createBillingPortalSession, createCheckoutSession } from "@/lib/billing/stripe";
import { env } from "@/lib/env";
import { requireProfile } from "@/lib/auth";

export async function createCheckoutAction(formData: FormData) {
  const profile = await requireProfile(["admin"]);
  const tier = String(formData.get("tier") ?? "pro");
  const priceId = tier === "enterprise" ? env.STRIPE_PRICE_ENTERPRISE : env.STRIPE_PRICE_PRO;
  if (!priceId) {
    redirect("/billing?error=Stripe%20price%20is%20not%20configured");
  }

  const session = await createCheckoutSession({
    orgId: profile.org_id,
    email: profile.email,
    priceId,
    appUrl: env.NEXT_PUBLIC_APP_URL
  });

  if (!session.url) redirect("/billing?error=Stripe%20checkout%20failed");
  redirect(session.url);
}

export async function createPortalAction() {
  const profile = await requireProfile(["admin"]);
  const session = await createBillingPortalSession({
    orgId: profile.org_id,
    appUrl: env.NEXT_PUBLIC_APP_URL
  });

  redirect(session.url);
}
