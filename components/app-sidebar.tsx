import Link from "next/link";
import { signOutAction } from "@/lib/actions/auth-actions";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import type { UserProfile } from "@/lib/types";
import { Icon, type IconName } from "@/components/icon";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: "BarChart3" },
  { href: "/upload", label: "Upload Center", icon: "UploadCloud" },
  { href: "/review", label: "Review Panel", icon: "ClipboardCheck" },
  { href: "/vault", label: "Knowledge Vault", icon: "BookLock" },
  { href: "/audit", label: "Audit Logs", icon: "FileClock" },
  { href: "/billing", label: "Billing", icon: "CreditCard" },
  { href: "/settings", label: "Settings", icon: "Settings" }
] satisfies Array<{ href: string; label: string; icon: IconName }>;

export function AppSidebar({ profile }: { profile: UserProfile }) {
  return (
    <aside className="flex min-h-screen w-full flex-col border-r bg-card px-4 py-5 lg:w-72">
      <Link href="/dashboard" className="mb-7 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Icon name="ShieldCheck" className="h-5 w-5" />
        </span>
        <span>
          <span className="block text-base font-semibold">SecureFlow AI</span>
          <span className="block text-xs text-muted-foreground">{profile.organization?.name ?? "Workspace"}</span>
        </span>
      </Link>

      <nav className="grid gap-1">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <Icon name={link.icon} />
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="mt-auto space-y-3 rounded-lg border bg-background p-3">
        <div className="flex items-center gap-3">
          <Icon name="FileSpreadsheet" className="text-primary" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{profile.email}</p>
            <p className="text-xs capitalize text-muted-foreground">{profile.role}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <ThemeToggle />
          <form action={signOutAction} className="flex-1">
            <Button variant="outline" className="w-full" type="submit">
              <Icon name="LogOut" />
              Sign out
            </Button>
          </form>
        </div>
      </div>
    </aside>
  );
}
