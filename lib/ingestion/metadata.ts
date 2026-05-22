import type { AnswerCategory } from "@/lib/types";
import { classifyQuestionCategory } from "@/lib/ai/classifier";

export type ChunkMetadata = {
  framework?: string;
  risk_level?: "low" | "medium" | "high" | "critical";
  source_document: string;
  source_created_at?: string;
  approval_status: "approved" | "draft" | "expired";
  category: AnswerCategory;
};

export function detectFramework(text: string) {
  if (/soc\s*2|soc ii/i.test(text)) return "SOC2";
  if (/iso\s*27001|iso\/iec\s*27001/i.test(text)) return "ISO27001";
  if (/pci\s*dss/i.test(text)) return "PCI-DSS";
  if (/hipaa/i.test(text)) return "HIPAA";
  if (/gdpr/i.test(text)) return "GDPR";
  if (/ccpa/i.test(text)) return "CCPA";
  return undefined;
}

export function detectRiskLevel(text: string): ChunkMetadata["risk_level"] {
  if (/critical|material breach|regulatory enforcement|high severity/i.test(text)) return "critical";
  if (/high risk|privileged access|production data|customer data|encryption keys/i.test(text)) return "high";
  if (/moderate|medium risk|internal data|business continuity/i.test(text)) return "medium";
  return "low";
}

export function detectApprovalStatus(filename: string, text: string): ChunkMetadata["approval_status"] {
  const joined = `${filename}\n${text.slice(0, 2000)}`;
  if (/expired|deprecated|superseded|obsolete/i.test(joined)) return "expired";
  if (/draft|working copy|unapproved|redline/i.test(joined)) return "draft";
  return "approved";
}

export function buildChunkMetadata(filename: string, content: string): ChunkMetadata {
  return {
    framework: detectFramework(`${filename}\n${content}`),
    risk_level: detectRiskLevel(content),
    source_document: filename,
    approval_status: detectApprovalStatus(filename, content),
    category: classifyQuestionCategory(content)
  };
}
