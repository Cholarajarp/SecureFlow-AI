import Link from "next/link";
import { AnimatedPanel } from "@/components/animated-panel";
import { MetricCard } from "@/components/metric-card";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDashboardMetrics, getRecentQuestionnaires } from "@/lib/actions/queries";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const metrics = await getDashboardMetrics();
  const questionnaires = await getRecentQuestionnaires();

  return (
    <AnimatedPanel>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal">Dashboard</h1>
          <p className="text-sm text-muted-foreground">{metrics.profile.organization?.name} compliance operations</p>
        </div>
        <Link
          href="/upload"
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Upload questionnaire
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Questionnaires" value={metrics.totalQuestionnaires} icon="ClipboardList" />
        <MetricCard title="Completion rate" value={`${metrics.completionRate}%`} icon="FileCheck2" />
        <MetricCard title="Avg confidence" value={`${metrics.averageConfidence}%`} icon="Gauge" />
        <MetricCard title="Pending review" value={metrics.pendingReviews} icon="Activity" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_22rem]">
        <Card>
          <CardHeader>
            <CardTitle>Recent questionnaires</CardTitle>
            <CardDescription>Latest mapped, generated, reviewed, and exported files.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>File</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {questionnaires.map((questionnaire) => (
                  <TableRow key={questionnaire.id}>
                    <TableCell>
                      <Link className="font-medium text-primary hover:underline" href={`/questionnaires/${questionnaire.id}`}>
                        {questionnaire.filename}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={questionnaire.status} />
                    </TableCell>
                    <TableCell>{new Date(questionnaire.created_at).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
                {!questionnaires.length ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-muted-foreground">
                      No questionnaires uploaded yet.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <MetricCard title="Ready knowledge docs" value={metrics.readyDocuments} icon="LibraryBig" />
          <MetricCard title="AI cost estimate" value={`$${metrics.aiCost.toFixed(2)}`} icon="DollarSign" hint={`${metrics.aiTokens.toLocaleString()} tokens tracked`} />
        </div>
      </div>
    </AnimatedPanel>
  );
}
