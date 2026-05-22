import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import type { UserProfile, UserRole } from "@/lib/types";

export async function getCurrentProfile(): Promise<UserProfile | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const { data, error } = await supabase
    .from("users")
    .select("id, org_id, email, role, organizations(id, name, plan)")
    .eq("id", user.id)
    .single();

  if (error || !data) {
    return null;
  }

  const org = Array.isArray(data.organizations) ? data.organizations[0] : data.organizations;

  return {
    id: data.id,
    org_id: data.org_id,
    email: data.email,
    role: data.role,
    organization: org
      ? {
          id: org.id,
          name: org.name,
          plan: org.plan
        }
      : undefined
  };
}

export async function requireProfile(roles?: UserRole[]) {
  if (!hasSupabaseConfig()) {
    redirect("/setup");
  }

  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }

  if (roles && !roles.includes(profile.role)) {
    redirect("/dashboard");
  }

  return profile;
}

export function canReview(role: UserRole) {
  return role === "admin" || role === "reviewer";
}

export function canAdmin(role: UserRole) {
  return role === "admin";
}
