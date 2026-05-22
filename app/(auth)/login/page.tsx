import { signInWithEmailAction } from "@/lib/actions/auth-actions";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Icon name="ShieldCheck" className="h-5 w-5" />
          </div>
          <CardTitle>SecureFlow AI</CardTitle>
          <CardDescription>Sign in with your enterprise email to continue.</CardDescription>
        </CardHeader>
        <CardContent>
          {params.sent ? (
            <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
              Check your email for the secure sign-in link.
            </div>
          ) : null}
          {params.error ? (
            <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              {params.error}
            </div>
          ) : null}
          <form action={signInWithEmailAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required />
            </div>
            <Button className="w-full" type="submit">
              Send sign-in link
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
