import { requireProfile } from "@/lib/auth";
import { Icon } from "@/components/icon";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const profile = await requireProfile();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Settings</h1>
        <p className="text-sm text-muted-foreground">Workspace identity and access context.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon name="ShieldCheck" className="text-primary" />
              Organization
            </CardTitle>
            <CardDescription>Tenant boundary used by RLS, storage, vectors, usage, and audit logs.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium">{profile.organization?.name}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Plan</span>
              <Badge>{profile.organization?.plan}</Badge>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Org ID</span>
              <span className="max-w-64 truncate font-mono text-xs">{profile.org_id}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon name="Users" className="text-primary" />
              Current user
            </CardTitle>
            <CardDescription>Role-based access controls are enforced in the database and server actions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium">{profile.email}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Role</span>
              <Badge variant="outline">{profile.role}</Badge>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">User ID</span>
              <span className="max-w-64 truncate font-mono text-xs">{profile.id}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
