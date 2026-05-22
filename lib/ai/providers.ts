import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";
import { env, requireEnv } from "@/lib/env";

export function primaryChatModel() {
  requireEnv("OPENAI_API_KEY");
  return openai(env.OPENAI_MODEL);
}

export function fallbackChatModel() {
  requireEnv("ANTHROPIC_API_KEY");
  return anthropic(env.ANTHROPIC_MODEL);
}

export function embeddingModel() {
  requireEnv("OPENAI_API_KEY");
  return openai.embedding(env.OPENAI_EMBEDDING_MODEL);
}
