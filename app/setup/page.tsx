import Link from "next/link";
import { Icon } from "@/components/icon";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { env, hasServiceRoleConfig, hasSupabaseConfig } from "@/lib/env";

export const dynamic = "force-dynamic";

function StatusRow({ label, configured }: { label: string; configured: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-md border p-3 text-sm">
      <span className="font-mono">{label}</span>
      <Badge variant={configured ? "success" : "warning"}>{configured ? "set" : "missing"}</Badge>
    </div>
  );
}

export default function SetupPage() {
  const supabaseReady = hasSupabaseConfig();
  const serviceRoleReady = hasServiceRoleConfig();
  const aiReady = Boolean(env.OPENAI_API_KEY);

  return (
    <main className="min-h-screen bg-muted/30 p-4 sm:p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Icon name="ShieldCheck" className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-normal">Configure SecureFlow AI</h1>
            <p className="text-sm text-muted-foreground">Supabase credentials are required before protected app routes can load.</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Required runtime configuration</CardTitle>
            <CardDescription>Create a `.env` file from `.env.example`, then restart `npm run dev`.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <StatusRow label="NEXT_PUBLIC_SUPABASE_URL" configured={Boolean(env.NEXT_PUBLIC_SUPABASE_URL)} />
            <StatusRow label="NEXT_PUBLIC_SUPABASE_ANON_KEY" configured={Boolean(env.NEXT_PUBLIC_SUPABASE_ANON_KEY)} />
            <StatusRow label="SUPABASE_SERVICE_ROLE_KEY" configured={Boolean(env.SUPABASE_SERVICE_ROLE_KEY)} />
            <StatusRow label="OPENAI_API_KEY" configured={aiReady} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Setup steps</CardTitle>
            <CardDescription>Use your Supabase project values and apply the included migration.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <pre className="overflow-auto rounded-md bg-secondary p-4 text-xs">
{`cp .env.example .env
# Fill these values in .env:
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
OPENAI_API_KEY=...`}
            </pre>
            <p>
              Apply <span className="font-mono">supabase/migrations/0001_secureflow_core.sql</span> in Supabase SQL Editor or through the Supabase CLI.
              The migration creates RLS policies, tenant-scoped storage, pgvector indexes, audit logs, and the questionnaire workflow tables.
            </p>
            <div className="rounded-md border bg-background p-4">
              <p className="font-medium">Current state</p>
              <p className="mt-1 text-muted-foreground">
                Supabase client: {supabaseReady ? "configured" : "missing"}.
                Service role: {serviceRoleReady ? "configured" : "missing"}.
                Protected pages will stay closed until Supabase public credentials are set.
              </p>
            </div>
            {supabaseReady ? (
              <Link
                href="/dashboard"
                className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Continue to dashboard
              </Link>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
