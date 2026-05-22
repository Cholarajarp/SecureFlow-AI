"use client";

import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookLock,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Database,
  DollarSign,
  Download,
  FileCheck2,
  FileClock,
  FileSpreadsheet,
  FileText,
  Gauge,
  LibraryBig,
  LogOut,
  Settings,
  ShieldCheck,
  UploadCloud,
  Users,
  WandSparkles,
  XCircle,
  type LucideIcon
} from "lucide-react";
import { cn } from "@/lib/utils";

const icons = {
  Activity,
  AlertTriangle,
  BarChart3,
  BookLock,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Database,
  DollarSign,
  Download,
  FileCheck2,
  FileClock,
  FileSpreadsheet,
  FileText,
  Gauge,
  LibraryBig,
  LogOut,
  Settings,
  ShieldCheck,
  UploadCloud,
  Users,
  WandSparkles,
  XCircle
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  const Component = icons[name];
  return <Component className={cn("h-4 w-4", className)} aria-hidden="true" />;
}
