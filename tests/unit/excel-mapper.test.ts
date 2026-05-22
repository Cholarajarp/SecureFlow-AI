import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { detectQuestionMappings } from "@/lib/excel/mapper";

describe("Excel mapper", () => {
  it("detects question cells and maps to the response column", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Security");
    sheet.addRow(["Question", "Vendor Response"]);
    sheet.addRow(["Do you enforce MFA for administrative access?", ""]);

    const mappings = detectQuestionMappings(workbook);

    expect(mappings).toHaveLength(1);
    expect(mappings[0]).toMatchObject({
      sheetName: "Security",
      questionCell: "A2",
      answerCell: "B2",
      category: "security"
    });
  });
});
