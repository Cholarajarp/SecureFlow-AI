import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logger";
import { estimateCostUsd } from "@/lib/ai/pricing";

type UsageInput = {
  orgId: string;
  userId?: string | null;
  provider: string;
  model: string;
  operation: string;
  inputTokens?: number;
  outputTokens?: number;
  metadata?: Record<string, unknown>;
};

export async function recordAiUsage(input: UsageInput) {
  const admin = createSupabaseAdminClient();
  const inputTokens = input.inputTokens ?? 0;
  const outputTokens = input.outputTokens ?? 0;

  const { error } = await admin.from("ai_usage_events").insert({
    org_id: input.orgId,
    user_id: input.userId ?? null,
    provider: input.provider,
    model: input.model,
    operation: input.operation,
    input_tokens: inputTokens,
    output_tokens: outputTokens,
    estimated_cost_usd: estimateCostUsd(input.model, inputTokens, outputTokens),
    metadata: input.metadata ?? {}
  });

  if (error) {
    logger.warn("ai_usage_record_failed", { error: error.message, operation: input.operation, model: input.model });
  }
}
