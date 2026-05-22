export class AppError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status = 400,
    readonly cause?: unknown
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function toErrorMessage(error: unknown) {
  if (error instanceof AppError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Unexpected error";
}

export function assertAllowedFile(file: File, allowedExtensions: string[], maxBytes: number) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (!extension || !allowedExtensions.includes(extension)) {
    throw new AppError(`Unsupported file type: ${file.name}`, "unsupported_file_type", 415);
  }
  if (file.size > maxBytes) {
    throw new AppError(`File exceeds ${Math.round(maxBytes / 1024 / 1024)}MB limit`, "file_too_large", 413);
  }
}
