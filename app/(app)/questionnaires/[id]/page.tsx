import { exportQuestionnaireAction, generateQuestionnaireAnswersAction } from "@/lib/actions/questionnaire-actions";
import { getQuestionnaireDetail } from "@/lib/actions/queries";
import { Icon } from "@/components/icon";
import { SubmitButton } from "@/components/submit-button";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const dynamic = "force-dynamic";

async function generateAnswersFormAction(formData: FormData) {
  "use server";
  await generateQuestionnaireAnswersAction(formData);
}

async function exportQuestionnaireFormAction(formData: FormData) {
  "use server";
  await exportQuestionnaireAction(formData);
}

export default async function QuestionnairePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await getQuestionnaireDetail(id);
  const answered = detail.rows.filter((row) => row.answer).length;
  const completion = detail.rows.length ? Math.round((answered / detail.rows.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal">{detail.questionnaire.filename}</h1>
          <div className="mt-2 flex items-center gap-2">
            <StatusBadge status={detail.questionnaire.status} />
            <Badge variant="outline">{detail.rows.length} questions</Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <form action={generateAnswersFormAction}>
            <input type="hidden" name="questionnaireId" value={detail.questionnaire.id} />
            <SubmitButton pendingLabel="Generating...">
              <Icon name="WandSparkles" />
              Generate answers
            </SubmitButton>
          </form>
          <form action={exportQuestionnaireFormAction}>
            <input type="hidden" name="questionnaireId" value={detail.questionnaire.id} />
            <SubmitButton variant="outline" pendingLabel="Exporting...">
              <Icon name="Download" />
              Export package
            </SubmitButton>
          </form>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Spreadsheet preview</CardTitle>
          <CardDescription>Mapped question cells, target answer cells, confidence, citations, and review state.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress value={completion} />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Question</TableHead>
                <TableHead>Cell</TableHead>
                <TableHead>Answer</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>Review</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {detail.rows.map(({ question, answer }) => (
                <TableRow key={question.id}>
                  <TableCell className="min-w-72">
                    <p className="font-medium">{question.text}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{question.sheet_name} {question.cell_reference} to {question.answer_cell_reference}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{question.category}</Badge>
                  </TableCell>
                  <TableCell className="max-w-xl">
                    <p className="line-clamp-4 text-sm">{answer?.approved_answer ?? answer?.generated_answer ?? "Not generated"}</p>
                  </TableCell>
                  <TableCell>{answer ? `${Math.round(answer.confidence)}%` : `${Math.round(question.confidence)}%`}</TableCell>
                  <TableCell>
                    {answer?.requires_review ? <Badge variant="warning">Required</Badge> : answer ? <Badge variant="success">Clear</Badge> : <Badge variant="secondary">Pending</Badge>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
