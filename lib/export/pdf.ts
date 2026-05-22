import { jsPDF } from "jspdf";

export type AnswerSummaryRow = {
  question: string;
  answer: string;
  confidence: number;
  citations: string[];
  reviewer?: string | null;
};

function addWrappedText(doc: jsPDF, text: string, x: number, y: number, maxWidth: number, lineHeight = 6) {
  const lines = doc.splitTextToSize(text, maxWidth);
  lines.forEach((line: string) => {
    if (y > 280) {
      doc.addPage();
      y = 18;
    }
    doc.text(line, x, y);
    y += lineHeight;
  });
  return y;
}

export function generateAnswerSummaryPdf(rows: AnswerSummaryRow[], title: string) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setProperties({ title, subject: "SecureFlow AI answer summary" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(title, 14, 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Generated ${new Date().toISOString()}`, 14, 26);

  let y = 38;
  rows.forEach((row, index) => {
    if (y > 260) {
      doc.addPage();
      y = 18;
    }

    doc.setFont("helvetica", "bold");
    y = addWrappedText(doc, `${index + 1}. ${row.question}`, 14, y, 180, 5.5);
    doc.setFont("helvetica", "normal");
    y = addWrappedText(doc, `Answer: ${row.answer}`, 18, y + 1, 174, 5);
    y = addWrappedText(doc, `Confidence: ${row.confidence}%`, 18, y + 1, 174, 5);
    y = addWrappedText(doc, `Citations: ${row.citations.join(", ") || "None"}`, 18, y + 1, 174, 5);
    if (row.reviewer) {
      y = addWrappedText(doc, `Reviewer: ${row.reviewer}`, 18, y + 1, 174, 5);
    }
    y += 5;
  });

  return Buffer.from(doc.output("arraybuffer"));
}

export type AuditReportRow = {
  timestamp: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  userId?: string | null;
  metadata?: Record<string, unknown>;
};

export function generateAuditReportPdf(rows: AuditReportRow[], title: string) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setProperties({ title, subject: "SecureFlow AI audit report" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(title, 14, 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Generated ${new Date().toISOString()}`, 14, 26);

  let y = 38;
  rows.forEach((row) => {
    if (y > 265) {
      doc.addPage();
      y = 18;
    }
    const metadata = row.metadata ? JSON.stringify(row.metadata) : "{}";
    y = addWrappedText(
      doc,
      `${row.timestamp} | ${row.action} | ${row.entityType} | ${row.entityId ?? "n/a"} | user ${row.userId ?? "system"}`,
      14,
      y,
      180,
      5
    );
    y = addWrappedText(doc, metadata, 18, y + 1, 174, 4.5);
    y += 3;
  });

  return Buffer.from(doc.output("arraybuffer"));
}
