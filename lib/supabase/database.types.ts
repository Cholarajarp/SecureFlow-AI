export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: { id: string; name: string; plan: "free" | "pro" | "enterprise"; stripe_customer_id: string | null; created_at: string };
        Insert: { id?: string; name: string; plan?: "free" | "pro" | "enterprise"; stripe_customer_id?: string | null; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["organizations"]["Insert"]>;
      };
      users: {
        Row: { id: string; org_id: string; email: string; role: "admin" | "reviewer" | "viewer"; created_at: string; updated_at: string };
        Insert: { id: string; org_id: string; email: string; role?: "admin" | "reviewer" | "viewer"; created_at?: string; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["users"]["Insert"]>;
      };
      documents: {
        Row: { id: string; org_id: string; type: "policy" | "questionnaire" | "evidence"; filename: string; storage_path: string; status: "uploaded" | "processing" | "ready" | "failed"; checksum: string; metadata: Json; error_message: string | null; created_by: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; org_id: string; type: "policy" | "questionnaire" | "evidence"; filename: string; storage_path: string; status?: "uploaded" | "processing" | "ready" | "failed"; checksum: string; metadata?: Json; error_message?: string | null; created_by?: string | null; created_at?: string; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["documents"]["Insert"]>;
      };
      chunks: {
        Row: { id: string; document_id: string; org_id: string; content: string; embedding: number[]; metadata: Json; framework: string | null; risk_level: string | null; approval_status: string; source_created_at: string | null; created_at: string };
        Insert: { id?: string; document_id: string; org_id: string; content: string; embedding: number[]; metadata?: Json; framework?: string | null; risk_level?: string | null; approval_status?: string; source_created_at?: string | null; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["chunks"]["Insert"]>;
      };
      questionnaires: {
        Row: { id: string; org_id: string; file_path: string; filename: string; status: "uploaded" | "mapped" | "generated" | "in_review" | "approved" | "exported" | "failed"; workbook_metadata: Json; created_by: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; org_id: string; file_path: string; filename: string; status?: "uploaded" | "mapped" | "generated" | "in_review" | "approved" | "exported" | "failed"; workbook_metadata?: Json; created_by?: string | null; created_at?: string; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["questionnaires"]["Insert"]>;
      };
      questions: {
        Row: { id: string; questionnaire_id: string; org_id: string; text: string; sheet_name: string; cell_reference: string; answer_cell_reference: string; confidence: number; category: "security" | "privacy" | "infra" | "legal" | "ai_governance" | "other"; mapping_metadata: Json; created_at: string };
        Insert: { id?: string; questionnaire_id: string; org_id: string; text: string; sheet_name: string; cell_reference: string; answer_cell_reference: string; confidence?: number; category?: "security" | "privacy" | "infra" | "legal" | "ai_governance" | "other"; mapping_metadata?: Json; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["questions"]["Insert"]>;
      };
      answers: {
        Row: { id: string; question_id: string; org_id: string; generated_answer: string; approved_answer: string | null; confidence: number; citations: Json; reason: string; requires_review: boolean; reviewer_id: string | null; reviewed_at: string | null; updated_at: string };
        Insert: { id?: string; question_id: string; org_id: string; generated_answer: string; approved_answer?: string | null; confidence?: number; citations?: Json; reason?: string; requires_review?: boolean; reviewer_id?: string | null; reviewed_at?: string | null; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["answers"]["Insert"]>;
      };
      approved_answers: {
        Row: { id: string; org_id: string; question_text: string; answer_text: string; category: "security" | "privacy" | "infra" | "legal" | "ai_governance" | "other"; source_answer_id: string | null; embedding: number[]; approval_count: number; last_approved_at: string; created_at: string };
        Insert: { id?: string; org_id: string; question_text: string; answer_text: string; category?: "security" | "privacy" | "infra" | "legal" | "ai_governance" | "other"; source_answer_id?: string | null; embedding: number[]; approval_count?: number; last_approved_at?: string; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["approved_answers"]["Insert"]>;
      };
      audit_logs: {
        Row: { id: string; org_id: string; action: string; entity_type: string; entity_id: string | null; user_id: string | null; metadata: Json; timestamp: string };
        Insert: { id?: string; org_id: string; action: string; entity_type: string; entity_id?: string | null; user_id?: string | null; metadata?: Json; timestamp?: string };
        Update: Partial<Database["public"]["Tables"]["audit_logs"]["Insert"]>;
      };
      ai_usage_events: {
        Row: { id: string; org_id: string; user_id: string | null; provider: string; model: string; operation: string; input_tokens: number; output_tokens: number; estimated_cost_usd: number; metadata: Json; created_at: string };
        Insert: { id?: string; org_id: string; user_id?: string | null; provider: string; model: string; operation: string; input_tokens?: number; output_tokens?: number; estimated_cost_usd?: number; metadata?: Json; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["ai_usage_events"]["Insert"]>;
      };
      billing_subscriptions: {
        Row: { id: string; org_id: string; stripe_subscription_id: string; stripe_customer_id: string; status: string; price_id: string; current_period_start: string | null; current_period_end: string | null; cancel_at_period_end: boolean; updated_at: string };
        Insert: { id?: string; org_id: string; stripe_subscription_id: string; stripe_customer_id: string; status: string; price_id: string; current_period_start?: string | null; current_period_end?: string | null; cancel_at_period_end?: boolean; updated_at?: string };
        Update: Partial<Database["public"]["Tables"]["billing_subscriptions"]["Insert"]>;
      };
    };
    Functions: {
      match_chunks: {
        Args: { query_embedding: number[]; match_org_id: string; match_count?: number; min_similarity?: number };
        Returns: Array<{ id: string; document_id: string; content: string; metadata: Json; framework: string | null; risk_level: string | null; approval_status: string; similarity: number }>;
      };
      match_approved_answers: {
        Args: { query_embedding: number[]; match_org_id: string; match_count?: number; min_similarity?: number };
        Returns: Array<{ id: string; question_text: string; answer_text: string; category: "security" | "privacy" | "infra" | "legal" | "ai_governance" | "other"; approval_count: number; similarity: number }>;
      };
    };
  };
};
