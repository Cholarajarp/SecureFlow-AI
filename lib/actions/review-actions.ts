"use server";

import { revalidatePath } from "next/cache";
import { embedText } from "@/lib/ai/embeddings";
import { writeAuditLog } from "@/lib/audit";
import { requireProfile } from "@/lib/auth";
import { toErrorMessage } from "@/lib/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ActionState } from "@/lib/types";

export async function approveAnswerAction(formData: FormData): Promise<ActionState> {
  const profile = await requireProfile(["admin", "reviewer"]);
  const answerId = String(formData.get("answerId") ?? "");
  const approvedAnswer = String(formData.get("approvedAnswer") ?? "").trim();

  try {
    if (!approvedAnswer) throw new Error("Approved answer cannot be empty.");
    const admin = createSupabaseAdminClient();
    const { data: answer, error } = await admin.from("answers").select("*").eq("id", answerId).eq("org_id", profile.org_id).single();
    if (error || !answer) throw new Error(error?.message ?? "Answer not found.");

    const { data: question, error: questionError } = await admin
      .from("questions")
      .select("*")
      .eq("id", answer.question_id)
      .eq("org_id", profile.org_id)
      .single();
    if (questionError || !question) throw new Error(questionError?.message ?? "Question not found.");

    await admin
      .from("answers")
      .update({
        approved_answer: approvedAnswer,
        requires_review: false,
        reviewer_id: profile.id,
        reviewed_at: new Date().toISOString()
      })
      .eq("id", answer.id);

    const memoryEmbedding = await embedText(question.text, profile.org_id, profile.id);
    await admin.from("approved_answers").insert({
      org_id: profile.org_id,
      question_text: question.text,
      answer_text: approvedAnswer,
      category: question.category,
      source_answer_id: answer.id,
      embedding: memoryEmbedding,
      approval_count: 1
    });

    await writeAuditLog({
      orgId: profile.org_id,
      userId: profile.id,
      action: "answer.approved",
      entityType: "answer",
      entityId: answer.id,
      metadata: { question_id: question.id, confidence: answer.confidence }
    });

    revalidatePath("/review");
    revalidatePath(`/questionnaires/${question.questionnaire_id}`);
    return { ok: true, message: "Answer approved and added to answer memory." };
  } catch (error) {
    return { ok: false, message: toErrorMessage(error) };
  }
}

export async function rejectAnswerAction(formData: FormData): Promise<ActionState> {
  const profile = await requireProfile(["admin", "reviewer"]);
  const answerId = String(formData.get("answerId") ?? "");
  const reason = String(formData.get("reason") ?? "Rejected by reviewer.").trim();

  try {
    const admin = createSupabaseAdminClient();
    const { data: answer, error } = await admin.from("answers").select("*").eq("id", answerId).eq("org_id", profile.org_id).single();
    if (error || !answer) throw new Error(error?.message ?? "Answer not found.");

    await admin
      .from("answers")
      .update({
        requires_review: true,
        reviewer_id: profile.id,
        reason: `${answer.reason}\nReviewer rejection: ${reason}`.trim()
      })
      .eq("id", answer.id);

    await writeAuditLog({
      orgId: profile.org_id,
      userId: profile.id,
      action: "answer.rejected",
      entityType: "answer",
      entityId: answer.id,
      metadata: { reason }
    });

    revalidatePath("/review");
    return { ok: true, message: "Answer remains in review queue." };
  } catch (error) {
    return { ok: false, message: toErrorMessage(error) };
  }
}
