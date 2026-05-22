import type ExcelJS from "exceljs";
import { loadWorkbookPreservingStyles } from "@/lib/excel/mapper";

export type WorkbookAnswer = {
  sheetName: string;
  answerCell: string;
  answer: string;
};

function writableCell(worksheet: ExcelJS.Worksheet, address: string) {
  const cell = worksheet.getCell(address);
  return cell.isMerged ? cell.master : cell;
}

export async function fillWorkbook(buffer: Buffer, filename: string, answers: WorkbookAnswer[]) {
  const workbook = await loadWorkbookPreservingStyles(buffer, filename);

  answers.forEach((answer) => {
    const worksheet = workbook.getWorksheet(answer.sheetName);
    if (!worksheet) return;
    const cell = writableCell(worksheet, answer.answerCell);
    cell.value = answer.answer;
    cell.alignment = {
      ...(cell.alignment ?? {}),
      wrapText: true,
      vertical: cell.alignment?.vertical ?? "top"
    };
  });

  const output = await workbook.xlsx.writeBuffer();
  return Buffer.from(output);
}
