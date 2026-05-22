import { onboardOrganizationAction } from "@/lib/actions/auth-actions";
import { Icon } from "@/components/icon";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Icon name="Building2" className="h-5 w-5" />
          </div>
          <CardTitle>Create your workspace</CardTitle>
          <CardDescription>This organization becomes the tenant boundary for files, vectors, answers, billing, and audit logs.</CardDescription>
        </CardHeader>
        <CardContent>
          {params.error ? (
            <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              {params.error}
            </div>
          ) : null}
          <form action={onboardOrganizationAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="orgName">Organization name</Label>
              <Input id="orgName" name="orgName" required minLength={2} />
            </div>
            <Button className="w-full" type="submit">
              Create secure workspace
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
