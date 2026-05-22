"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";

export function SubmitButton({ children, pendingLabel = "Working...", ...props }: ButtonProps & { pendingLabel?: string }) {
  const status = useFormStatus();
  return (
    <Button disabled={status.pending} {...props}>
      {status.pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {status.pending ? pendingLabel : children}
    </Button>
  );
}
