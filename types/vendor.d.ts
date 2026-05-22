declare module "lucide-react" {
  import * as React from "react";

  export type LucideIcon = React.ComponentType<React.SVGProps<SVGSVGElement>>;
  export const Activity: LucideIcon;
  export const AlertTriangle: LucideIcon;
  export const BarChart3: LucideIcon;
  export const BookLock: LucideIcon;
  export const Building2: LucideIcon;
  export const CheckCircle2: LucideIcon;
  export const ClipboardCheck: LucideIcon;
  export const ClipboardList: LucideIcon;
  export const CreditCard: LucideIcon;
  export const Database: LucideIcon;
  export const DollarSign: LucideIcon;
  export const Download: LucideIcon;
  export const FileCheck2: LucideIcon;
  export const FileClock: LucideIcon;
  export const FileSpreadsheet: LucideIcon;
  export const FileText: LucideIcon;
  export const Gauge: LucideIcon;
  export const LibraryBig: LucideIcon;
  export const Loader2: LucideIcon;
  export const LogOut: LucideIcon;
  export const Moon: LucideIcon;
  export const Settings: LucideIcon;
  export const ShieldCheck: LucideIcon;
  export const Sun: LucideIcon;
  export const UploadCloud: LucideIcon;
  export const Users: LucideIcon;
  export const WandSparkles: LucideIcon;
  export const XCircle: LucideIcon;
}

declare module "framer-motion" {
  export const motion: any;
}

declare module "ai" {
  export function embed(input: Record<string, unknown>): Promise<any>;
  export function embedMany(input: Record<string, unknown>): Promise<any>;
  export function generateObject(input: Record<string, unknown>): Promise<any>;
}
