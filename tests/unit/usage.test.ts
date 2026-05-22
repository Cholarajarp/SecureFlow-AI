import { describe, expect, it } from "vitest";
import { estimateCostUsd } from "@/lib/ai/pricing";

describe("AI usage accounting", () => {
  it("estimates token cost by model prefix", () => {
    expect(estimateCostUsd("gpt-5", 1_000_000, 1_000_000)).toBeCloseTo(11.25);
  });
});
