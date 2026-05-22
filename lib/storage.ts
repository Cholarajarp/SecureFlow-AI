import { nanoid } from "nanoid";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { AppError } from "@/lib/errors";
import { safeFileName } from "@/lib/utils";

export const SECUREFLOW_BUCKET = "secureflow-documents";

export function buildStoragePath(orgId: string, folder: "documents" | "questionnaires" | "exports", filename: string) {
  return `${orgId}/${folder}/${nanoid(12)}-${safeFileName(filename)}`;
}

export async function uploadPrivateFile(path: string, file: File | Buffer | Uint8Array, contentType?: string) {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.storage.from(SECUREFLOW_BUCKET).upload(path, file, {
    contentType,
    upsert: false
  });

  if (error) {
    throw new AppError(`Storage upload failed: ${error.message}`, "storage_upload_failed", 500, error);
  }
}

export async function downloadPrivateFile(path: string) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage.from(SECUREFLOW_BUCKET).download(path);

  if (error || !data) {
    throw new AppError(`Storage download failed: ${error?.message ?? path}`, "storage_download_failed", 404, error);
  }

  return Buffer.from(await data.arrayBuffer());
}

export async function createSignedDownloadUrl(path: string, expiresInSeconds = 300) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage.from(SECUREFLOW_BUCKET).createSignedUrl(path, expiresInSeconds);

  if (error || !data) {
    throw new AppError(`Signed URL creation failed: ${error?.message ?? path}`, "signed_url_failed", 500, error);
  }

  return data.signedUrl;
}
