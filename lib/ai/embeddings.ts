import { embed, embedMany } from "ai";
import { env } from "@/lib/env";
import { embeddingModel } from "@/lib/ai/providers";
import { recordAiUsage } from "@/lib/ai/usage";

type UsageShape = {
  inputTokens?: number;
  promptTokens?: number;
  totalTokens?: number;
};

function extractInputTokens(usage: unknown) {
  const value = usage as UsageShape | undefined;
  return value?.inputTokens ?? value?.promptTokens ?? value?.totalTokens ?? 0;
}

export async function embedText(value: string, orgId?: string, userId?: string | null) {
  const result = await embed({
    model: embeddingModel(),
    value
  });

  if (orgId) {
    await recordAiUsage({
      orgId,
      userId,
      provider: "openai",
      model: env.OPENAI_EMBEDDING_MODEL,
      operation: "embedding.single",
      inputTokens: extractInputTokens(result.usage)
    });
  }

  return result.embedding;
}

export async function embedTexts(values: string[], orgId?: string, userId?: string | null) {
  if (!values.length) {
    return [];
  }

  const result = await embedMany({
    model: embeddingModel(),
    values
  });

  if (orgId) {
    await recordAiUsage({
      orgId,
      userId,
      provider: "openai",
      model: env.OPENAI_EMBEDDING_MODEL,
      operation: "embedding.batch",
      inputTokens: extractInputTokens(result.usage),
      metadata: { count: values.length }
    });
  }

  return result.embeddings;
}
