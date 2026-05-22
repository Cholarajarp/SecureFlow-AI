const perMillionUsd: Record<string, { input: number; output: number }> = {
  "text-embedding-3-large": { input: 0.13, output: 0 },
  "text-embedding-3-small": { input: 0.02, output: 0 },
  "gpt-5": { input: 1.25, output: 10 },
  "claude-opus-4-1": { input: 15, output: 75 }
};

export function estimateCostUsd(model: string, inputTokens = 0, outputTokens = 0) {
  const price = Object.entries(perMillionUsd).find(([prefix]) => model.startsWith(prefix))?.[1];
  if (!price) {
    return 0;
  }

  return (inputTokens / 1_000_000) * price.input + (outputTokens / 1_000_000) * price.output;
}
