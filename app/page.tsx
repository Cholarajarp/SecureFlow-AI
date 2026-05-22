import { redirect } from "next/navigation";
import { hasSupabaseConfig } from "@/lib/env";

export default function HomePage() {
  if (!hasSupabaseConfig()) {
    redirect("/setup");
  }

  redirect("/dashboard");
}
