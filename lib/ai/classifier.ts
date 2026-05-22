import type { AnswerCategory } from "@/lib/types";

const categorySignals: Record<AnswerCategory, RegExp[]> = {
  security: [/mfa|encryption|vulnerability|penetration|soc ?2|access control|incident|backup|security/i],
  privacy: [/gdpr|ccpa|personal data|subprocessor|privacy|data subject|retention|pii/i],
  infra: [/aws|azure|gcp|hosting|network|database|kubernetes|container|availability|disaster recovery/i],
  legal: [/contract|indemn|liability|warrant|law|regulation|dpa|msa|insurance|jurisdiction/i],
  ai_governance: [/ai|model|llm|machine learning|training data|prompt|automated decision|algorithm/i],
  other: []
};

export function classifyQuestionCategory(text: string): AnswerCategory {
  for (const [category, signals] of Object.entries(categorySignals) as Array<[AnswerCategory, RegExp[]]>) {
    if (category !== "other" && signals.some((signal) => signal.test(text))) {
      return category;
    }
  }

  return "other";
}

export function detectRiskSignals(question: string, context: string[]) {
  const signals = new Set<string>();
  const legalPrivacy = /(gdpr|ccpa|hipaa|pci|sox|legal|liability|indemn|warranty|regulatory|privacy|personal data|subprocessor|dpa|msa)/i;
  const certification = /(soc ?2|iso ?27001|pci ?dss|hipaa|fedramp|certified|certification|attestation)/i;
  const timeBound = /(expires|expired|renewal|annually|last audit|valid until|current certificate)/i;

  if (legalPrivacy.test(question)) signals.add("legal_privacy_regulatory_question");
  if (certification.test(question)) signals.add("certification_claim");
  if (timeBound.test(question)) signals.add("time_bound_evidence");

  const joined = context.join("\n").toLowerCase();
  const hasAffirmative = /\b(yes|implemented|certified|compliant|encrypted|enabled)\b/.test(joined);
  const hasNegative = /\b(no|not implemented|not certified|non-compliant|disabled|unencrypted)\b/.test(joined);
  if (hasAffirmative && hasNegative) signals.add("potential_conflicting_sources");

  return Array.from(signals);
}

export function requiresReviewByKeyword(question: string) {
  return /(legal|privacy|regulatory|gdpr|ccpa|hipaa|pci|soc ?2|iso ?27001|liability|indemn|warranty|subprocessor|dpa|msa)/i.test(
    question
  );
}
