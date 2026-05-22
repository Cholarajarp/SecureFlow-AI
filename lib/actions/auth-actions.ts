"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { writeAuditLog } from "@/lib/audit";

export async function signInWithEmailAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").toLowerCase().trim();
  if (!email) {
    redirect("/login?error=Email%20is%20required");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${env.NEXT_PUBLIC_APP_URL}/auth/callback`
    }
  });

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/login?sent=1");
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function onboardOrganizationAction(formData: FormData) {
  const orgName = String(formData.get("orgName") ?? "").trim();
  if (orgName.length < 2) {
    redirect("/onboarding?error=Organization%20name%20is%20required");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError
  } = await supabase.auth.getUser();

  if (userError || !user?.email) {
    redirect("/login");
  }

  const admin = createSupabaseAdminClient();
  const { data: organization, error: orgError } = await admin
    .from("organizations")
    .insert({ name: orgName, plan: "free" })
    .select()
    .single();

  if (orgError || !organization) {
    redirect(`/onboarding?error=${encodeURIComponent(orgError?.message ?? "Organization creation failed")}`);
  }

  const { error: profileError } = await admin.from("users").insert({
    id: user.id,
    org_id: organization.id,
    email: user.email,
    role: "admin"
  });

  if (profileError) {
    redirect(`/onboarding?error=${encodeURIComponent(profileError.message)}`);
  }

  await writeAuditLog({
    orgId: organization.id,
    userId: user.id,
    action: "organization.created",
    entityType: "organization",
    entityId: organization.id,
    metadata: { name: organization.name }
  });

  redirect("/dashboard");
}
