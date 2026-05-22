import { describe, expect, it } from "vitest";
import { classifyQuestionCategory, detectRiskSignals } from "@/lib/ai/classifier";

describe("classifier", () => {
  it("classifies privacy questions", () => {
    expect(classifyQuestionCategory("Do you process personal data under GDPR?")).toBe("privacy");
  });

  it("detects certification and regulatory risk", () => {
    const signals = detectRiskSignals("Are you ISO27001 certified and GDPR compliant?", ["Current SOC 2 report is available."]);
    expect(signals).toContain("legal_privacy_regulatory_question");
    expect(signals).toContain("certification_claim");
  });
});
