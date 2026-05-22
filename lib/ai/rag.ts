import { generateObject } from "ai";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { buildAnswerPrompt, MASTER_SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { detectRiskSignals } from "@/lib/ai/classifier";
import { scoreConfidence } from "@/lib/ai/confidence";
import { embedText } from "@/lib/ai/embeddings";
import { fallbackChatModel, primaryChatModel } from "@/lib/ai/providers";
import { recordAiUsage } from "@/lib/ai/usage";
import { env } from "@/lib/env";
import type { ApprovedAnswerMemory, GeneratedAnswer, RetrievedChunk } from "@/lib/types";

const answerSchema = z.object({
  answer: z.string().min(1),
  confidence: z.number().min(0).max(100),
  citations: z.array(z.string()).default([]),
  requires_review: z.boolean(),
  reason: z.string().min(1)
});

function usageTokens(usage: unknown) {
  const value = usage as { inputTokens?: number; promptTokens?: number; outputTokens?: number; completionTokens?: number } | undefined;
  return {
    input: value?.inputTokens ?? value?.promptTokens ?? 0,
    output: value?.outputTokens ?? value?.completionTokens ?? 0
  };
}

function sourceName(chunk: RetrievedChunk) {
  const metadataName = chunk.metadata.source_document ?? chunk.metadata.filename ?? chunk.metadata.document_id;
  return typeof metadataName === "string" ? metadataName : chunk.document_id;
}

function contextBlock(chunk: RetrievedChunk, index: number) {
  return [
    `Source ${index + 1}: ${sourceName(chunk)}`,
    `Similarity: ${Math.round(chunk.similarity * 100)}%`,
    chunk.framework ? `Framework: ${chunk.framework}` : null,
    chunk.risk_level ? `Risk level: ${chunk.risk_level}` : null,
    `Content:\n${chunk.content}`
  ]
    .filter(Boolean)
    .join("\n");
}

function memoryBlock(memory: ApprovedAnswerMemory, index: number) {
  return [
    `Memory ${index + 1}`,
    `Historical question: ${memory.question_text}`,
    `Approved answer: ${memory.answer_text}`,
    `Similarity: ${Math.round(memory.similarity * 100)}%`,
    `Approval count: ${memory.approval_count}`
  ].join("\n");
}

function validateRetrievedContext(chunks: RetrievedChunk[]) {
  return chunks.filter((chunk) => chunk.similarity >= 0.68 && chunk.approval_status === "approved" && chunk.content.trim().length > 40);
}

async function retrieveContext(orgId: string, questionEmbedding: number[]) {
  const admin = createSupabaseAdminClient();
  const [{ data: chunkData, error: chunkError }, { data: memoryData, error: memoryError }] = await Promise.all([
    admin.rpc("match_chunks", {
      query_embedding: questionEmbedding,
      match_org_id: orgId,
      match_count: 8,
      min_similarity: 0.66
    }),
    admin.rpc("match_approved_answers", {
      query_embedding: questionEmbedding,
      match_org_id: orgId,
      match_count: 4,
      min_similarity: 0.74
    })
  ]);

  if (chunkError) throw new Error(`Chunk retrieval failed: ${chunkError.message}`);
  if (memoryError) throw new Error(`Answer memory retrieval failed: ${memoryError.message}`);

  return {
    chunks: validateRetrievedContext((chunkData ?? []) as RetrievedChunk[]),
    memories: (memoryData ?? []) as ApprovedAnswerMemory[]
  };
}

async function generateWithFallback(input: {
  orgId: string;
  userId?: string | null;
  question: string;
  chunks: RetrievedChunk[];
  memories: ApprovedAnswerMemory[];
  riskSignals: string[];
}) {
  const prompt = buildAnswerPrompt({
    question: input.question,
    contextBlocks: input.chunks.map(contextBlock),
    approvedMemories: input.memories.map(memoryBlock),
    riskSignals: input.riskSignals
  });

  try {
    const result = await generateObject({
      model: primaryChatModel(),
      system: MASTER_SYSTEM_PROMPT,
      prompt,
      schema: answerSchema,
      temperature: 0
    });
    const usage = usageTokens(result.usage);
    await recordAiUsage({
      orgId: input.orgId,
      userId: input.userId,
      provider: "openai",
      model: env.OPENAI_MODEL,
      operation: "answer.generate",
      inputTokens: usage.input,
      outputTokens: usage.output
    });
    return result.object;
  } catch (error) {
    const result = await generateObject({
      model: fallbackChatModel(),
      system: MASTER_SYSTEM_PROMPT,
      prompt,
      schema: answerSchema,
      temperature: 0
    });
    const usage = usageTokens(result.usage);
    await recordAiUsage({
      orgId: input.orgId,
      userId: input.userId,
      provider: "anthropic",
      model: env.ANTHROPIC_MODEL,
      operation: "answer.generate.fallback",
      inputTokens: usage.input,
      outputTokens: usage.output,
      metadata: { primary_error: error instanceof Error ? error.message : String(error) }
    });
    return result.object;
  }
}

export async function generateAnswerForQuestion(input: {
  orgId: string;
  userId?: string | null;
  question: string;
}): Promise<GeneratedAnswer> {
  const questionEmbedding = await embedText(input.question, input.orgId, input.userId);
  const { chunks, memories } = await retrieveContext(input.orgId, questionEmbedding);
  const riskSignals = detectRiskSignals(
    input.question,
    chunks.map((chunk) => chunk.content)
  );

  if (chunks.length === 0 && memories.length === 0) {
    return {
      answer: "Insufficient evidence. Human review required.",
      confidence: 0,
      citations: [],
      requires_review: true,
      reason: "No approved knowledge or approved answer memory matched this question."
    };
  }

  const generated = await generateWithFallback({
    orgId: input.orgId,
    userId: input.userId,
    question: input.question,
    chunks,
    memories,
    riskSignals
  });

  const scored = await scoreConfidence({
    orgId: input.orgId,
    userId: input.userId,
    question: input.question,
    generatedAnswer: generated.answer,
    llmConfidence: generated.confidence,
    chunks,
    memories,
    riskSignals
  });

  return {
    answer: generated.answer,
    confidence: scored.confidence,
    citations: generated.citations.length ? generated.citations : chunks.map(sourceName),
    requires_review: generated.requires_review || scored.requiresReview,
    reason: [generated.reason, riskSignals.length ? `Risk signals: ${riskSignals.join(", ")}` : null]
      .filter(Boolean)
      .join(" ")
  };
}
