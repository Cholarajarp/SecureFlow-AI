import ExcelJS from "exceljs";
import Papa from "papaparse";
import { classifyQuestionCategory } from "@/lib/ai/classifier";
import type { QuestionMapping } from "@/lib/types";

const answerHeaderPattern = /\b(answer|response|vendor response|company response|supplier response|comments?|details?)\b/i;
const questionHeaderPattern = /\b(question|requirement|control|security question|inquiry)\b/i;
const questionTextPattern =
  /\?|describe|provide|do you|does your|are you|is your|how do|what is|when|where|who|confirm|certif|encrypt|policy|process|procedure|access|data|security|privacy|compliance|incident|backup|retention|audit|vendor|subprocessor/i;

function cellValueToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value).trim();
  if (value instanceof Date) return value.toISOString();
  if ("richText" in value && Array.isArray(value.richText)) {
    return value.richText.map((part) => part.text).join("").trim();
  }
  if ("text" in value && typeof value.text === "string") return value.text.trim();
  if ("result" in value) return cellValueToString(value.result as ExcelJS.CellValue);
  if ("formula" in value) return "";
  return String(value).trim();
}

function isMergedFollower(cell: ExcelJS.Cell) {
  return cell.isMerged && cell.master.address !== cell.address;
}

function isQuestionCell(cell: ExcelJS.Cell, row: ExcelJS.Row, worksheet: ExcelJS.Worksheet) {
  if (isMergedFollower(cell)) return false;
  if (row.hidden) return false;
  const text = cellValueToString(cell.value);
  if (text.length < 12 || text.length > 1_500) return false;
  if (answerHeaderPattern.test(text) || questionHeaderPattern.test(text)) return false;
  if (/^\d+(\.\d+)*$/.test(text)) return false;
  const headerText = cellValueToString(worksheet.getRow(1).getCell(cell.col).value);
  const headerSignal = questionHeaderPattern.test(headerText);
  return headerSignal || questionTextPattern.test(text);
}

function firstVisibleBlankToRight(worksheet: ExcelJS.Worksheet, rowNumber: number, startCol: number) {
  const row = worksheet.getRow(rowNumber);
  const max = Math.max(worksheet.columnCount, startCol + 8);
  for (let col = startCol + 1; col <= max; col += 1) {
    const column = worksheet.getColumn(col);
    const cell = row.getCell(col);
    const value = cellValueToString(cell.value);
    if (!column.hidden && !value && !isMergedFollower(cell)) {
      return cell.address;
    }
  }

  for (let col = startCol + 1; col <= max; col += 1) {
    const cell = row.getCell(col);
    const value = cellValueToString(cell.value);
    if (!value && !isMergedFollower(cell)) {
      return cell.address;
    }
  }

  return row.getCell(startCol + 1).address;
}

function findAnswerColumn(worksheet: ExcelJS.Worksheet, questionRow: number, questionCol: number) {
  const searchRows = Array.from({ length: Math.min(questionRow, 12) }, (_, index) => index + 1).reverse();
  for (const rowNumber of searchRows) {
    const row = worksheet.getRow(rowNumber);
    for (let col = 1; col <= Math.max(worksheet.columnCount, questionCol + 6); col += 1) {
      const text = cellValueToString(row.getCell(col).value);
      if (answerHeaderPattern.test(text) && col !== questionCol) {
        return col;
      }
    }
  }
  return null;
}

function mapAnswerCell(worksheet: ExcelJS.Worksheet, questionCell: ExcelJS.Cell) {
  const rowNumber = Number(questionCell.row);
  const columnNumber = Number(questionCell.col);
  const answerCol = findAnswerColumn(worksheet, rowNumber, columnNumber);
  if (answerCol && answerCol !== columnNumber) {
    const answerCell = worksheet.getRow(rowNumber).getCell(answerCol);
    return answerCell.isMerged ? answerCell.master.address : answerCell.address;
  }

  return firstVisibleBlankToRight(worksheet, rowNumber, columnNumber);
}

function mappingConfidence(questionText: string, answerCell: string) {
  let score = 68;
  if (questionText.endsWith("?")) score += 12;
  if (/\b(soc|iso|gdpr|mfa|encrypt|policy|access|incident|privacy|data)\b/i.test(questionText)) score += 10;
  if (answerCell) score += 8;
  return Math.min(score, 96);
}

export async function loadWorkbookPreservingStyles(buffer: Buffer, filename: string) {
  const extension = filename.split(".").pop()?.toLowerCase();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SecureFlow AI";
  workbook.lastModifiedBy = "SecureFlow AI";
  workbook.created = new Date();
  workbook.modified = new Date();

  if (extension === "csv") {
    const parsed = Papa.parse<string[]>(buffer.toString("utf8"), { skipEmptyLines: false });
    if (parsed.errors.length) {
      throw new Error(parsed.errors.map((error) => error.message).join("; "));
    }
    const sheet = workbook.addWorksheet("CSV Upload");
    parsed.data.forEach((row) => sheet.addRow(row));
    return workbook;
  }

  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  return workbook;
}

export function detectQuestionMappings(workbook: ExcelJS.Workbook): QuestionMapping[] {
  const mappings: QuestionMapping[] = [];
  const seen = new Set<string>();

  workbook.worksheets.forEach((worksheet) => {
    worksheet.eachRow({ includeEmpty: false }, (row) => {
      row.eachCell({ includeEmpty: false }, (cell) => {
        if (!isQuestionCell(cell, row, worksheet)) return;
        const questionText = cellValueToString(cell.value);
        const answerCell = mapAnswerCell(worksheet, cell);
        const key = `${worksheet.name}:${cell.address}`;
        if (seen.has(key)) return;
        seen.add(key);
        mappings.push({
          sheetName: worksheet.name,
          questionCell: cell.address,
          answerCell,
          questionText,
          category: classifyQuestionCategory(questionText),
          confidence: mappingConfidence(questionText, answerCell),
          metadata: {
            question_row: cell.row,
            question_column: cell.col,
            answer_cell: answerCell,
            hidden_question_column: Boolean(worksheet.getColumn(cell.col).hidden),
            hidden_question_row: Boolean(row.hidden),
            merged_question_cell: Boolean(cell.isMerged),
            data_validation: worksheet.getCell(answerCell).dataValidation ?? null
          }
        });
      });
    });
  });

  return mappings;
}

export async function detectQuestionMappingsFromBuffer(buffer: Buffer, filename: string) {
  const workbook = await loadWorkbookPreservingStyles(buffer, filename);
  return {
    workbook,
    mappings: detectQuestionMappings(workbook),
    metadata: {
      sheet_count: workbook.worksheets.length,
      sheets: workbook.worksheets.map((sheet) => ({
        name: sheet.name,
        row_count: sheet.rowCount,
        column_count: sheet.columnCount
      }))
    }
  };
}
