import { createCheckoutAction, createPortalAction } from "@/lib/actions/billing-actions";
import { getBillingSnapshot } from "@/lib/actions/queries";
import { Icon } from "@/components/icon";
import { SubmitButton } from "@/components/submit-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const snapshot = await getBillingSnapshot();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Billing</h1>
        <p className="text-sm text-muted-foreground">Subscription and AI usage accounting.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon name="CreditCard" className="text-primary" />
              Current plan
            </CardTitle>
            <CardDescription>Workspace subscription state.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Badge>{snapshot.profile.organization?.plan ?? "free"}</Badge>
            <p className="text-sm text-muted-foreground">{snapshot.subscription?.status ?? "No active Stripe subscription"}</p>
            <form action={createPortalAction}>
              <SubmitButton variant="outline" pendingLabel="Opening...">Manage billing</SubmitButton>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pro</CardTitle>
            <CardDescription>Higher questionnaire volume and review workflows.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={createCheckoutAction}>
              <input type="hidden" name="tier" value="pro" />
              <SubmitButton>Upgrade to Pro</SubmitButton>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Enterprise</CardTitle>
            <CardDescription>SAML/SSO-ready contracts, data residency, and dedicated support.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={createCheckoutAction}>
              <input type="hidden" name="tier" value="enterprise" />
              <SubmitButton variant="outline">Upgrade to Enterprise</SubmitButton>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon name="Gauge" className="text-primary" />
            Usage
          </CardTitle>
          <CardDescription>Tracked from AI SDK token usage events.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border p-4">
            <p className="text-sm text-muted-foreground">Tokens</p>
            <p className="mt-1 text-2xl font-semibold">{snapshot.usageTokens.toLocaleString()}</p>
          </div>
          <div className="rounded-lg border p-4">
            <p className="text-sm text-muted-foreground">Estimated cost</p>
            <p className="mt-1 text-2xl font-semibold">${snapshot.usageCost.toFixed(2)}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
