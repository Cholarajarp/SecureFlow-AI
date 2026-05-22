import { Badge } from "@/components/ui/badge";

export function StatusBadge({ status }: { status: string }) {
  const variant =
    status === "ready" || status === "approved" || status === "exported"
      ? "success"
      : status === "failed"
        ? "danger"
        : status === "in_review" || status === "processing"
          ? "warning"
          : "secondary";

  return <Badge variant={variant}>{status.replaceAll("_", " ")}</Badge>;
}
