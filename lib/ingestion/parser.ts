import Papa from "papaparse";
import ExcelJS from "exceljs";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export type ParsedDocument = {
  text: string;
  metadata: Record<string, unknown>;
};

function normalizeExtractedText(text: string) {
  return text
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function parseWithLlamaParse(buffer: Buffer, filename: string, mimeType?: string): Promise<string | null> {
  if (!env.LLAMA_CLOUD_API_KEY) {
    return null;
  }

  try {
    const llamaModule = (await import("llama-parse")) as unknown as {
      LlamaParse: new (options: Record<string, unknown>) => {
        parseFile: (file: File) => Promise<unknown>;
      };
    };
    const parser = new llamaModule.LlamaParse({
      apiKey: env.LLAMA_CLOUD_API_KEY,
      resultType: "markdown",
      verbose: false
    });
    const file = new File([new Uint8Array(buffer)], filename, { type: mimeType });
    const result = await parser.parseFile(file);

    if (typeof result === "string") return result;
    if (Array.isArray(result)) {
      return result
        .map((item) => {
          if (typeof item === "string") return item;
          if (item && typeof item === "object") {
            const record = item as Record<string, unknown>;
            return [record.text, record.markdown, record.content].filter((value) => typeof value === "string").join("\n");
          }
          return "";
        })
        .join("\n\n");
    }
    if (result && typeof result === "object") {
      const record = result as Record<string, unknown>;
      return [record.text, record.markdown, record.content].filter((value) => typeof value === "string").join("\n");
    }
    return null;
  } catch (error) {
    logger.warn("llamaparse_failed_falling_back", { error: error instanceof Error ? error.message : String(error), filename });
    return null;
  }
}

async function parsePdf(buffer: Buffer) {
  const pdfModule = (await import("pdf-parse")) as unknown as { default?: (data: Buffer) => Promise<{ text: string }> };
  const pdfParse = pdfModule.default;
  if (!pdfParse) {
    throw new Error("pdf-parse default export was not available");
  }
  const result = await pdfParse(buffer);
  return result.text;
}

async function parseDocx(buffer: Buffer) {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

async function parseSpreadsheet(buffer: Buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  return workbook.worksheets
    .map((sheet) => {
      const rows: string[] = [];
      sheet.eachRow({ includeEmpty: false }, (row) => {
        const values = Array.isArray(row.values) ? row.values.slice(1) : Object.values(row.values);
        rows.push(values.map((value: ExcelJS.CellValue) => (value === null || value === undefined ? "" : String(value))).join(" | "));
      });
      return `# Sheet: ${sheet.name}\n${rows.join("\n")}`;
    })
    .join("\n\n");
}

function parseCsv(buffer: Buffer) {
  const csvText = buffer.toString("utf8");
  const parsed = Papa.parse<string[]>(csvText, { skipEmptyLines: true });
  if (parsed.errors.length) {
    throw new Error(parsed.errors.map((error) => error.message).join("; "));
  }
  return parsed.data.map((row) => row.join(" | ")).join("\n");
}

export async function parseDocument(input: {
  buffer: Buffer;
  filename: string;
  mimeType?: string;
}): Promise<ParsedDocument> {
  const extension = input.filename.split(".").pop()?.toLowerCase();
  const llamaParsed = extension && ["pdf", "docx"].includes(extension)
    ? await parseWithLlamaParse(input.buffer, input.filename, input.mimeType)
    : null;

  let text = llamaParsed;

  if (!text) {
    if (extension === "pdf") text = await parsePdf(input.buffer);
    else if (extension === "docx") text = await parseDocx(input.buffer);
    else if (extension === "xlsx") text = await parseSpreadsheet(input.buffer);
    else if (extension === "csv") text = parseCsv(input.buffer);
    else throw new Error(`Unsupported document extension: ${extension ?? "unknown"}`);
  }

  return {
    text: normalizeExtractedText(text),
    metadata: {
      parser: llamaParsed ? "llamaparse" : "local",
      filename: input.filename,
      mime_type: input.mimeType,
      parsed_at: new Date().toISOString()
    }
  };
}
