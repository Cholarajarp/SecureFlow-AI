"use server";

import { revalidatePath } from "next/cache";
import { assertAllowedFile, toErrorMessage } from "@/lib/errors";
import { requireProfile, canReview } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { detectQuestionMappingsFromBuffer } from "@/lib/excel/mapper";
import { ingestDocument } from "@/lib/ingestion/ingest";
import { env } from "@/lib/env";
import { buildStoragePath, uploadPrivateFile } from "@/lib/storage";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sha256 } from "@/lib/utils";
import type { ActionState } from "@/lib/types";

function fileFromForm(formData: FormData) {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("A file is required.");
  }
  return file;
}

export async function uploadKnowledgeDocumentAction(formData: FormData): Promise<ActionState<{ documentId: string; chunks: number }>> {
  const profile = await requireProfile(["admin", "reviewer"]);
  if (!canReview(profile.role)) {
    return { ok: false, message: "Insufficient permissions." };
  }

  try {
    const file = fileFromForm(formData);
    const type = String(formData.get("type") ?? "policy") as "policy" | "questionnaire" | "evidence";
    assertAllowedFile(file, ["pdf", "docx", "xlsx", "csv"], env.MAX_UPLOAD_BYTES);

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const checksum = await sha256(arrayBuffer);
    const path = buildStoragePath(profile.org_id, "documents", file.name);
    await uploadPrivateFile(path, buffer, file.type);

    const admin = createSupabaseAdminClient();
    const { data: document, error } = await admin
      .from("documents")
      .insert({
        org_id: profile.org_id,
        type,
        filename: file.name,
        storage_path: path,
        checksum,
        created_by: profile.id,
        metadata: {
          mime_type: file.type,
          size_bytes: file.size
        }
      })
      .select()
      .single();

    if (error || !document) {
      throw new Error(error?.message ?? "Document insert failed.");
    }

    const result = await ingestDocument(document.id, profile.id);
    await writeAuditLog({
      orgId: profile.org_id,
      userId: profile.id,
      action: "document.uploaded",
      entityType: "document",
      entityId: document.id,
      metadata: { filename: file.name, type, chunks: result.chunkCount }
    });

    revalidatePath("/vault");
    revalidatePath("/dashboard");
    return { ok: true, message: `Ingested ${result.chunkCount} knowledge chunks.`, data: { documentId: document.id, chunks: result.chunkCount } };
  } catch (error) {
    return { ok: false, message: toErrorMessage(error) };
  }
}

export async function uploadQuestionnaireAction(formData: FormData): Promise<ActionState<{ questionnaireId: string; questions: number }>> {
  const profile = await requireProfile(["admin", "reviewer"]);

  try {
    const file = fileFromForm(formData);
    assertAllowedFile(file, ["xlsx", "csv"], env.MAX_UPLOAD_BYTES);
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const path = buildStoragePath(profile.org_id, "questionnaires", file.name);

    const detected = await detectQuestionMappingsFromBuffer(buffer, file.name);
    if (!detected.mappings.length) {
      throw new Error("No questionnaire questions were detected. Check that question columns are labeled or contain question-like text.");
    }

    await uploadPrivateFile(path, buffer, file.type);

    const admin = createSupabaseAdminClient();
    const { data: questionnaire, error } = await admin
      .from("questionnaires")
      .insert({
        org_id: profile.org_id,
        file_path: path,
        filename: file.name,
        status: "mapped",
        workbook_metadata: detected.metadata,
        created_by: profile.id
      })
      .select()
      .single();

    if (error || !questionnaire) {
      throw new Error(error?.message ?? "Questionnaire insert failed.");
    }

    const rows = detected.mappings.map((mapping) => ({
      questionnaire_id: questionnaire.id,
      org_id: profile.org_id,
      text: mapping.questionText,
      sheet_name: mapping.sheetName,
      cell_reference: mapping.questionCell,
      answer_cell_reference: mapping.answerCell,
      confidence: mapping.confidence,
      category: mapping.category,
      mapping_metadata: mapping.metadata
    }));

    const { error: questionError } = await admin.from("questions").insert(rows);
    if (questionError) {
      throw new Error(questionError.message);
    }

    await writeAuditLog({
      orgId: profile.org_id,
      userId: profile.id,
      action: "questionnaire.uploaded",
      entityType: "questionnaire",
      entityId: questionnaire.id,
      metadata: { filename: file.name, detected_questions: rows.length }
    });

    revalidatePath("/upload");
    revalidatePath("/dashboard");
    return {
      ok: true,
      message: `Mapped ${rows.length} questions from ${file.name}.`,
      data: { questionnaireId: questionnaire.id, questions: rows.length }
    };
  } catch (error) {
    return { ok: false, message: toErrorMessage(error) };
  }
}
