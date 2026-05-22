import { AppSidebar } from "@/components/app-sidebar";
import { requireProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();

  return (
    <div className="min-h-screen bg-muted/30 lg:grid lg:grid-cols-[18rem_1fr]">
      <AppSidebar profile={profile} />
      <main className="min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
