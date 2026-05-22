import type { Json } from "@/lib/supabase/database.types";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logger";

type AuditInput = {
  orgId: string;
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Json;
};

export async function writeAuditLog(input: AuditInput) {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("audit_logs").insert({
    org_id: input.orgId,
    user_id: input.userId ?? null,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    metadata: input.metadata ?? {}
  });

  if (error) {
    logger.error("audit_log_write_failed", {
      error: error.message,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId
    });
  }
}
