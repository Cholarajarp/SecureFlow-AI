import { generateObject } from "ai";
import { z } from "zod";
import { env } from "@/lib/env";
import { fallbackChatModel, primaryChatModel } from "@/lib/ai/providers";
import { recordAiUsage } from "@/lib/ai/usage";
import { clamp } from "@/lib/utils";
import type { ApprovedAnswerMemory, RetrievedChunk } from "@/lib/types";

type ConfidenceInput = {
  orgId: string;
  userId?: string | null;
  question: string;
  generatedAnswer: string;
  llmConfidence: number;
  chunks: RetrievedChunk[];
  memories: ApprovedAnswerMemory[];
  riskSignals: string[];
};

function recencyScore(chunks: RetrievedChunk[]) {
  if (!chunks.length) return 0;
  const now = Date.now();
  const scores = chunks.map((chunk) => {
    const rawDate = (chunk.metadata.source_created_at ?? chunk.metadata.created_at) as string | undefined;
    if (!rawDate) return 70;
    const ageDays = (now - new Date(rawDate).getTime()) / 86_400_000;
    if (ageDays <= 180) return 100;
    if (ageDays <= 365) return 85;
    if (ageDays <= 730) return 65;
    return 35;
  });
  return scores.reduce((sum, value) => sum + value, 0) / scores.length;
}

function historicalApprovalScore(memories: ApprovedAnswerMemory[]) {
  if (!memories.length) return 35;
  const best = Math.max(...memories.map((memory) => memory.similarity * 100 + Math.min(memory.approval_count, 5) * 3));
  return clamp(best, 0, 100);
}

function semanticScore(chunks: RetrievedChunk[], memories: ApprovedAnswerMemory[]) {
  const scores = [...chunks.map((chunk) => chunk.similarity), ...memories.map((memory) => memory.similarity)];
  if (!scores.length) return 0;
  const top = Math.max(...scores) * 100;
  const avg = (scores.reduce((sum, value) => sum + value, 0) / scores.length) * 100;
  return clamp(top * 0.7 + avg * 0.3, 0, 100);
}

function sourceCountScore(chunks: RetrievedChunk[]) {
  const documents = new Set(chunks.map((chunk) => chunk.document_id));
  return clamp((documents.size / 3) * 100, 0, 100);
}

const selfConsistencySchema = z.object({
  score: z.number().min(0).max(100),
  reason: z.string()
});

export async function evaluateSelfConsistency(input: ConfidenceInput) {
  const prompt = [
    "Evaluate whether the proposed answer is fully supported by the provided evidence.",
    "Return a score from 0 to 100. Penalize unsupported certifications, legal commitments, and missing citations.",
    `Question: ${input.question}`,
    `Answer: ${input.generatedAnswer}`,
    `Evidence:\n${input.chunks.map((chunk) => chunk.content).join("\n---\n") || "None"}`
  ].join("\n\n");

  try {
    const result = await generateObject({
      model: primaryChatModel(),
      schema: selfConsistencySchema,
      prompt,
      temperature: 0
    });
    const usage = result.usage as { inputTokens?: number; promptTokens?: number; outputTokens?: number; completionTokens?: number } | undefined;
    await recordAiUsage({
      orgId: input.orgId,
      userId: input.userId,
      provider: "openai",
      model: env.OPENAI_MODEL,
      operation: "answer.self_consistency",
      inputTokens: usage?.inputTokens ?? usage?.promptTokens ?? 0,
      outputTokens: usage?.outputTokens ?? usage?.completionTokens ?? 0
    });
    return result.object.score;
  } catch {
    const result = await generateObject({
      model: fallbackChatModel(),
      schema: selfConsistencySchema,
      prompt,
      temperature: 0
    });
    const usage = result.usage as { inputTokens?: number; promptTokens?: number; outputTokens?: number; completionTokens?: number } | undefined;
    await recordAiUsage({
      orgId: input.orgId,
      userId: input.userId,
      provider: "anthropic",
      model: env.ANTHROPIC_MODEL,
      operation: "answer.self_consistency",
      inputTokens: usage?.inputTokens ?? usage?.promptTokens ?? 0,
      outputTokens: usage?.outputTokens ?? usage?.completionTokens ?? 0
    });
    return result.object.score;
  }
}

export async function scoreConfidence(input: ConfidenceInput) {
  const selfConsistency = await evaluateSelfConsistency(input);
  const score =
    semanticScore(input.chunks, input.memories) * 0.36 +
    sourceCountScore(input.chunks) * 0.14 +
    recencyScore(input.chunks) * 0.14 +
    historicalApprovalScore(input.memories) * 0.16 +
    clamp(input.llmConfidence, 0, 100) * 0.08 +
    selfConsistency * 0.12;

  const confidence = Math.round(clamp(score, 0, 100));
  const requiresReview =
    confidence < env.AI_CONFIDENCE_THRESHOLD ||
    input.riskSignals.length > 0 ||
    input.chunks.length + input.memories.length === 0 ||
    /insufficient evidence/i.test(input.generatedAnswer);

  return {
    confidence,
    requiresReview,
    selfConsistency
  };
}
