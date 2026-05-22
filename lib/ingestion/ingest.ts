import type { Json } from "@/lib/supabase/database.types";
import { embedTexts } from "@/lib/ai/embeddings";
import { writeAuditLog } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { buildChunkMetadata } from "@/lib/ingestion/metadata";
import { parseDocument } from "@/lib/ingestion/parser";
import { semanticChunkText } from "@/lib/ingestion/chunker";
import { logger } from "@/lib/logger";
import { downloadPrivateFile } from "@/lib/storage";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const EMBEDDING_BATCH_SIZE = 48;

export async function ingestDocument(documentId: string, userId?: string | null) {
  const admin = createSupabaseAdminClient();
  const { data: document, error: documentError } = await admin.from("documents").select("*").eq("id", documentId).single();

  if (documentError || !document) {
    throw new AppError(`Document not found: ${documentError?.message ?? documentId}`, "document_not_found", 404, documentError);
  }

  await admin.from("documents").update({ status: "processing", error_message: null }).eq("id", documentId);

  try {
    const buffer = await downloadPrivateFile(document.storage_path);
    const parsed = await parseDocument({
      buffer,
      filename: document.filename,
      mimeType: typeof document.metadata === "object" && document.metadata && "mime_type" in document.metadata ? String(document.metadata.mime_type) : undefined
    });
    const chunks = await semanticChunkText(parsed.text);

    if (!chunks.length) {
      throw new AppError("No extractable text found in document.", "empty_document", 422);
    }

    await admin.from("chunks").delete().eq("document_id", document.id);

    for (let offset = 0; offset < chunks.length; offset += EMBEDDING_BATCH_SIZE) {
      const batch = chunks.slice(offset, offset + EMBEDDING_BATCH_SIZE);
      const embeddings = await embedTexts(batch, document.org_id, userId);
      const rows = batch.map((content, index) => {
        const metadata = buildChunkMetadata(document.filename, content);
        return {
          document_id: document.id,
          org_id: document.org_id,
          content,
          embedding: embeddings[index],
          metadata: {
            ...metadata,
            ...parsed.metadata,
            chunk_index: offset + index
          } satisfies Json,
          framework: metadata.framework ?? null,
          risk_level: metadata.risk_level ?? "low",
          approval_status: metadata.approval_status,
          source_created_at: metadata.source_created_at ?? null
        };
      });

      const { error: chunkError } = await admin.from("chunks").insert(rows);
      if (chunkError) {
        throw new AppError(`Chunk insert failed: ${chunkError.message}`, "chunk_insert_failed", 500, chunkError);
      }
    }

    await admin
      .from("documents")
      .update({
        status: "ready",
        metadata: {
          ...(typeof document.metadata === "object" && document.metadata ? document.metadata : {}),
          ...parsed.metadata,
          chunk_count: chunks.length
        } satisfies Json
      })
      .eq("id", document.id);

    await writeAuditLog({
      orgId: document.org_id,
      userId,
      action: "document.ingested",
      entityType: "document",
      entityId: document.id,
      metadata: { filename: document.filename, chunk_count: chunks.length }
    });

    return { chunkCount: chunks.length };
  } catch (error) {
    logger.error("document_ingestion_failed", {
      documentId,
      error: error instanceof Error ? error.message : String(error)
    });
    await admin
      .from("documents")
      .update({
        status: "failed",
        error_message: error instanceof Error ? error.message : String(error)
      })
      .eq("id", document.id);
    throw error;
  }
}
