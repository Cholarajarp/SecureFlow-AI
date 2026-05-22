"use server";

import { revalidatePath } from "next/cache";
import { createSignedDownloadUrl, downloadPrivateFile, uploadPrivateFile, buildStoragePath } from "@/lib/storage";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { fillWorkbook } from "@/lib/excel/fill";
import { generateAnswerForQuestion } from "@/lib/ai/rag";
import { classifyQuestionCategory } from "@/lib/ai/classifier";
import { generateAnswerSummaryPdf, generateAuditReportPdf } from "@/lib/export/pdf";
import { requireProfile } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { toErrorMessage } from "@/lib/errors";
import type { ActionState } from "@/lib/types";

async function mapLimit<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>) {
  const results: R[] = [];
  let index = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = items[index];
      index += 1;
      results.push(await worker(current));
    }
  });
  await Promise.all(runners);
  return results;
}

export async function generateQuestionnaireAnswersAction(formData: FormData): Promise<ActionState<{ generated: number; reviewRequired: number }>> {
  const profile = await requireProfile(["admin", "reviewer"]);
  const questionnaireId = String(formData.get("questionnaireId") ?? "");

  try {
    const admin = createSupabaseAdminClient();
    const { data: questionnaire, error: questionnaireError } = await admin
      .from("questionnaires")
      .select("*")
      .eq("id", questionnaireId)
      .eq("org_id", profile.org_id)
      .single();

    if (questionnaireError || !questionnaire) {
      throw new Error(questionnaireError?.message ?? "Questionnaire not found.");
    }

    const { data: questions, error: questionError } = await admin
      .from("questions")
      .select("*")
      .eq("questionnaire_id", questionnaire.id)
      .eq("org_id", profile.org_id)
      .order("sheet_name")
      .order("cell_reference");

    if (questionError) throw new Error(questionError.message);
    if (!questions?.length) throw new Error("Questionnaire has no mapped questions.");

    let reviewRequired = 0;
    await mapLimit(questions, 3, async (question) => {
      const generated = await generateAnswerForQuestion({
        orgId: profile.org_id,
        userId: profile.id,
        question: question.text
      });
      if (generated.requires_review) reviewRequired += 1;

      await admin.from("answers").upsert(
        {
          question_id: question.id,
          org_id: profile.org_id,
          generated_answer: generated.answer,
          confidence: generated.confidence,
          citations: generated.citations,
          requires_review: generated.requires_review,
          reason: generated.reason
        },
        { onConflict: "question_id" }
      );

      await admin
        .from("questions")
        .update({
          confidence: generated.confidence,
          category: classifyQuestionCategory(question.text)
        })
        .eq("id", question.id);
    });

    await admin
      .from("questionnaires")
      .update({ status: reviewRequired > 0 ? "in_review" : "approved" })
      .eq("id", questionnaire.id);

    await writeAuditLog({
      orgId: profile.org_id,
      userId: profile.id,
      action: "questionnaire.answers_generated",
      entityType: "questionnaire",
      entityId: questionnaire.id,
      metadata: { generated: questions.length, review_required: reviewRequired }
    });

    revalidatePath(`/questionnaires/${questionnaire.id}`);
    revalidatePath("/review");
    revalidatePath("/dashboard");
    return { ok: true, message: `Generated ${questions.length} answers.`, data: { generated: questions.length, reviewRequired } };
  } catch (error) {
    return { ok: false, message: toErrorMessage(error) };
  }
}

export async function exportQuestionnaireAction(formData: FormData): Promise<ActionState<{ workbookUrl: string; summaryUrl: string; auditUrl: string }>> {
  const profile = await requireProfile(["admin", "reviewer"]);
  const questionnaireId = String(formData.get("questionnaireId") ?? "");

  try {
    const admin = createSupabaseAdminClient();
    const { data: questionnaire, error: questionnaireError } = await admin
      .from("questionnaires")
      .select("*")
      .eq("id", questionnaireId)
      .eq("org_id", profile.org_id)
      .single();

    if (questionnaireError || !questionnaire) throw new Error(questionnaireError?.message ?? "Questionnaire not found.");

    const { data: questions, error: questionError } = await admin
      .from("questions")
      .select("*")
      .eq("questionnaire_id", questionnaire.id)
      .eq("org_id", profile.org_id);
    if (questionError) throw new Error(questionError.message);

    const questionIds = (questions ?? []).map((question) => question.id);
    const { data: answers, error: answerError } = questionIds.length
      ? await admin.from("answers").select("*").in("question_id", questionIds).eq("org_id", profile.org_id)
      : { data: [], error: null };
    if (answerError) throw new Error(answerError.message);

    const answerByQuestion = new Map((answers ?? []).map((answer) => [answer.question_id, answer]));
    const unresolved = (questions ?? []).filter((question) => {
      const answer = answerByQuestion.get(question.id);
      return !answer || (answer.requires_review && !answer.approved_answer);
    });
    if (unresolved.length) {
      throw new Error(`${unresolved.length} answers still require approval before export.`);
    }

    const original = await downloadPrivateFile(questionnaire.file_path);
    const workbookBuffer = await fillWorkbook(
      original,
      questionnaire.filename,
      (questions ?? []).map((question) => {
        const answer = answerByQuestion.get(question.id);
        return {
          sheetName: question.sheet_name,
          answerCell: question.answer_cell_reference,
          answer: answer?.approved_answer ?? answer?.generated_answer ?? ""
        };
      })
    );

    const summaryRows = (questions ?? []).map((question) => {
      const answer = answerByQuestion.get(question.id);
      return {
        question: question.text,
        answer: answer?.approved_answer ?? answer?.generated_answer ?? "",
        confidence: answer?.confidence ?? 0,
        citations: Array.isArray(answer?.citations) ? (answer?.citations as string[]) : [],
        reviewer: answer?.reviewer_id
      };
    });

    const { data: auditLogs } = await admin
      .from("audit_logs")
      .select("*")
      .eq("org_id", profile.org_id)
      .eq("entity_id", questionnaire.id)
      .order("timestamp", { ascending: true });

    const workbookPath = buildStoragePath(profile.org_id, "exports", questionnaire.filename.replace(/\.(xlsx|xls|csv)$/i, "-completed.xlsx"));
    const summaryPath = buildStoragePath(profile.org_id, "exports", `${questionnaire.filename}-summary.pdf`);
    const auditPath = buildStoragePath(profile.org_id, "exports", `${questionnaire.filename}-audit.pdf`);

    await uploadPrivateFile(workbookPath, workbookBuffer, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    await uploadPrivateFile(summaryPath, generateAnswerSummaryPdf(summaryRows, `${questionnaire.filename} Answer Summary`), "application/pdf");
    await uploadPrivateFile(
      auditPath,
      generateAuditReportPdf(
        (auditLogs ?? []).map((log) => ({
          timestamp: log.timestamp,
          action: log.action,
          entityType: log.entity_type,
          entityId: log.entity_id,
          userId: log.user_id,
          metadata: typeof log.metadata === "object" && log.metadata ? (log.metadata as Record<string, unknown>) : {}
        })),
        `${questionnaire.filename} Audit Report`
      ),
      "application/pdf"
    );

    await admin.from("questionnaires").update({ status: "exported" }).eq("id", questionnaire.id);
    await writeAuditLog({
      orgId: profile.org_id,
      userId: profile.id,
      action: "questionnaire.exported",
      entityType: "questionnaire",
      entityId: questionnaire.id,
      metadata: { workbook_path: workbookPath, summary_path: summaryPath, audit_path: auditPath }
    });

    revalidatePath(`/questionnaires/${questionnaire.id}`);
    return {
      ok: true,
      message: "Export package generated.",
      data: {
        workbookUrl: await createSignedDownloadUrl(workbookPath),
        summaryUrl: await createSignedDownloadUrl(summaryPath),
        auditUrl: await createSignedDownloadUrl(auditPath)
      }
    };
  } catch (error) {
    return { ok: false, message: toErrorMessage(error) };
  }
}
