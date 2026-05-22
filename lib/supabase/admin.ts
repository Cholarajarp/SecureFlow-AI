import "server-only";

import { createClient } from "@supabase/supabase-js";
import { hasServiceRoleConfig, requireEnv } from "@/lib/env";

export function createSupabaseAdminClient() {
  if (!hasServiceRoleConfig()) {
    throw new Error("Supabase service role is not configured.");
  }

  return createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  );
}
