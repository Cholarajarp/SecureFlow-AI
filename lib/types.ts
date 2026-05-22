export type UserRole = "admin" | "reviewer" | "viewer";
export type DocumentType = "policy" | "questionnaire" | "evidence";
export type ProcessingStatus = "uploaded" | "processing" | "ready" | "failed";
export type QuestionnaireStatus = "uploaded" | "mapped" | "generated" | "in_review" | "approved" | "exported" | "failed";
export type AnswerCategory = "security" | "privacy" | "infra" | "legal" | "ai_governance" | "other";

export type ActionState<T = unknown> = {
  ok: boolean;
  message: string;
  data?: T;
};

export type UserProfile = {
  id: string;
  org_id: string;
  email: string;
  role: UserRole;
  organization?: {
    id: string;
    name: string;
    plan: "free" | "pro" | "enterprise";
  };
};

export type RetrievedChunk = {
  id: string;
  document_id: string;
  content: string;
  metadata: Record<string, unknown>;
  framework: string | null;
  risk_level: string | null;
  approval_status: string;
  similarity: number;
};

export type ApprovedAnswerMemory = {
  id: string;
  question_text: string;
  answer_text: string;
  category: AnswerCategory;
  approval_count: number;
  similarity: number;
};

export type GeneratedAnswer = {
  answer: string;
  confidence: number;
  citations: string[];
  requires_review: boolean;
  reason: string;
};

export type QuestionMapping = {
  sheetName: string;
  questionCell: string;
  answerCell: string;
  questionText: string;
  category: AnswerCategory;
  confidence: number;
  metadata: Record<string, unknown>;
};
