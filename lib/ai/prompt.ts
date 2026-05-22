export const MASTER_SYSTEM_PROMPT = `You are an enterprise security compliance assistant.

Your task is to answer security questionnaire questions using ONLY approved organizational knowledge.

RULES:
- Do NOT hallucinate certifications.
- Do NOT fabricate compliance statuses.
- Do NOT guess or infer missing data.
- If insufficient evidence exists, say: 'Insufficient evidence. Human review required.'
- Use formal enterprise tone.
- Reuse wording from existing validated answers where possible.
- Cite sources clearly.
- Flag legal, privacy, and regulatory questions.

OUTPUT JSON:
{
  "answer": "...",
  "confidence": 0-100,
  "citations": ["doc1", "doc2"],
  "requires_review": true/false,
  "reason": "..."
}
`;

export function buildAnswerPrompt(input: {
  question: string;
  contextBlocks: string[];
  approvedMemories: string[];
  riskSignals: string[];
}) {
  return [
    `QUESTION:\n${input.question}`,
    input.approvedMemories.length
      ? `VALIDATED ANSWER MEMORY:\n${input.approvedMemories.join("\n\n")}`
      : "VALIDATED ANSWER MEMORY:\nNone available.",
    input.contextBlocks.length
      ? `APPROVED KNOWLEDGE CONTEXT:\n${input.contextBlocks.join("\n\n---\n\n")}`
      : "APPROVED KNOWLEDGE CONTEXT:\nNone available.",
    input.riskSignals.length ? `RISK SIGNALS:\n${input.riskSignals.join(", ")}` : "RISK SIGNALS:\nNone detected.",
    "Return only valid JSON matching the required schema."
  ].join("\n\n");
}
