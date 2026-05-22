import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";

export async function getDashboardMetrics() {
  const profile = await requireProfile();
  const supabase = await createSupabaseServerClient();

  const [questionnaires, exported, answers, pending, documents, usage] = await Promise.all([
    supabase.from("questionnaires").select("id", { count: "exact", head: true }).eq("org_id", profile.org_id),
    supabase.from("questionnaires").select("id", { count: "exact", head: true }).eq("org_id", profile.org_id).eq("status", "exported"),
    supabase.from("answers").select("confidence").eq("org_id", profile.org_id),
    supabase.from("answers").select("id", { count: "exact", head: true }).eq("org_id", profile.org_id).eq("requires_review", true),
    supabase.from("documents").select("id", { count: "exact", head: true }).eq("org_id", profile.org_id).eq("status", "ready"),
    supabase.from("ai_usage_events").select("estimated_cost_usd, input_tokens, output_tokens").eq("org_id", profile.org_id)
  ]);

  const answerRows = answers.data ?? [];
  const usageRows = usage.data ?? [];
  const total = questionnaires.count ?? 0;
  const exportedCount = exported.count ?? 0;

  return {
    profile,
    totalQuestionnaires: total,
    completionRate: total ? Math.round((exportedCount / total) * 100) : 0,
    averageConfidence: answerRows.length
      ? Math.round(answerRows.reduce((sum, answer) => sum + Number(answer.confidence ?? 0), 0) / answerRows.length)
      : 0,
    pendingReviews: pending.count ?? 0,
    readyDocuments: documents.count ?? 0,
    aiCost: usageRows.reduce((sum, row) => sum + Number(row.estimated_cost_usd ?? 0), 0),
    aiTokens: usageRows.reduce((sum, row) => sum + Number(row.input_tokens ?? 0) + Number(row.output_tokens ?? 0), 0)
  };
}

export async function getRecentQuestionnaires(limit = 8) {
  const profile = await requireProfile();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("questionnaires")
    .select("*")
    .eq("org_id", profile.org_id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getVaultDocuments() {
  const profile = await requireProfile();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("org_id", profile.org_id)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getAuditLogs(limit = 100) {
  const profile = await requireProfile();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("audit_logs")
    .select("*")
    .eq("org_id", profile.org_id)
    .order("timestamp", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getReviewQueue() {
  const profile = await requireProfile();
  const supabase = await createSupabaseServerClient();
  const { data: answers, error: answerError } = await supabase
    .from("answers")
    .select("*")
    .eq("org_id", profile.org_id)
    .eq("requires_review", true)
    .order("confidence", { ascending: true });

  if (answerError) throw new Error(answerError.message);
  const questionIds = (answers ?? []).map((answer) => answer.question_id);
  const { data: questions, error: questionError } = questionIds.length
    ? await supabase.from("questions").select("*").in("id", questionIds).eq("org_id", profile.org_id)
    : { data: [], error: null };
  if (questionError) throw new Error(questionError.message);

  const questionById = new Map((questions ?? []).map((question) => [question.id, question]));
  return (answers ?? []).map((answer) => ({
    answer,
    question: questionById.get(answer.question_id)
  }));
}

export async function getQuestionnaireDetail(id: string) {
  const profile = await requireProfile();
  const supabase = await createSupabaseServerClient();
  const { data: questionnaire, error: questionnaireError } = await supabase
    .from("questionnaires")
    .select("*")
    .eq("id", id)
    .eq("org_id", profile.org_id)
    .single();

  if (questionnaireError || !questionnaire) throw new Error(questionnaireError?.message ?? "Questionnaire not found.");

  const { data: questions, error: questionError } = await supabase
    .from("questions")
    .select("*")
    .eq("questionnaire_id", questionnaire.id)
    .eq("org_id", profile.org_id)
    .order("sheet_name")
    .order("cell_reference");

  if (questionError) throw new Error(questionError.message);
  const questionIds = (questions ?? []).map((question) => question.id);
  const { data: answers, error: answerError } = questionIds.length
    ? await supabase.from("answers").select("*").in("question_id", questionIds).eq("org_id", profile.org_id)
    : { data: [], error: null };
  if (answerError) throw new Error(answerError.message);

  const answerByQuestion = new Map((answers ?? []).map((answer) => [answer.question_id, answer]));

  return {
    questionnaire,
    rows: (questions ?? []).map((question) => ({
      question,
      answer: answerByQuestion.get(question.id) ?? null
    }))
  };
}

export async function getBillingSnapshot() {
  const profile = await requireProfile(["admin"]);
  const supabase = await createSupabaseServerClient();
  const [{ data: subscriptions }, { data: usage }] = await Promise.all([
    supabase.from("billing_subscriptions").select("*").eq("org_id", profile.org_id).order("updated_at", { ascending: false }).limit(1),
    supabase.from("ai_usage_events").select("estimated_cost_usd, input_tokens, output_tokens, created_at").eq("org_id", profile.org_id)
  ]);

  return {
    profile,
    subscription: subscriptions?.[0] ?? null,
    usageCost: (usage ?? []).reduce((sum, row) => sum + Number(row.estimated_cost_usd ?? 0), 0),
    usageTokens: (usage ?? []).reduce((sum, row) => sum + Number(row.input_tokens ?? 0) + Number(row.output_tokens ?? 0), 0)
  };
}
