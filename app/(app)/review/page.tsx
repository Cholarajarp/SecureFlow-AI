import { approveAnswerAction, rejectAnswerAction } from "@/lib/actions/review-actions";
import { getReviewQueue } from "@/lib/actions/queries";
import { Icon } from "@/components/icon";
import { SubmitButton } from "@/components/submit-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export const dynamic = "force-dynamic";

async function approveFormAction(formData: FormData) {
  "use server";
  await approveAnswerAction(formData);
}

async function rejectFormAction(formData: FormData) {
  "use server";
  await rejectAnswerAction(formData);
}

export default async function ReviewPage() {
  const queue = await getReviewQueue();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Review Panel</h1>
        <p className="text-sm text-muted-foreground">Flagged answers awaiting compliance approval.</p>
      </div>

      <div className="grid gap-4">
        {queue.map(({ answer, question }) => {
          const citations = Array.isArray(answer.citations) ? (answer.citations as string[]) : [];

          return (
          <Card key={answer.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="warning">
                  <Icon name="AlertTriangle" className="mr-1 h-3 w-3" />
                  {Math.round(answer.confidence)}%
                </Badge>
                {question ? <Badge variant="outline">{question.category}</Badge> : null}
              </div>
              <CardTitle className="leading-snug">{question?.text ?? "Question unavailable"}</CardTitle>
              <CardDescription>{answer.reason}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 lg:grid-cols-[1fr_18rem]">
              <div className="space-y-4">
                <div className="rounded-lg border bg-muted/40 p-4 text-sm">{answer.generated_answer}</div>
                <form action={approveFormAction} className="space-y-3">
                  <input type="hidden" name="answerId" value={answer.id} />
                  <Textarea name="approvedAnswer" defaultValue={answer.approved_answer ?? answer.generated_answer} />
                  <div className="flex flex-wrap gap-2">
                    <SubmitButton pendingLabel="Approving...">
                      <Icon name="CheckCircle2" />
                      Approve
                    </SubmitButton>
                  </div>
                </form>
              </div>
              <aside className="space-y-3">
                <div>
                  <h3 className="mb-2 text-sm font-medium">Citations</h3>
                  <div className="grid gap-2">
                    {citations.map((citation: string, index: number) => (
                      <Badge key={`${citation}-${index}`} variant="secondary">
                        {String(citation)}
                      </Badge>
                    ))}
                    {!citations.length ? (
                      <p className="text-sm text-muted-foreground">No citations attached.</p>
                    ) : null}
                  </div>
                </div>
                <form action={rejectFormAction} className="space-y-2">
                  <input type="hidden" name="answerId" value={answer.id} />
                  <Textarea name="reason" placeholder="Rejection reason" />
                  <SubmitButton variant="outline" pendingLabel="Rejecting...">
                    <Icon name="XCircle" />
                    Reject
                  </SubmitButton>
                </form>
              </aside>
            </CardContent>
          </Card>
          );
        })}

        {!queue.length ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">No answers currently require review.</CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
