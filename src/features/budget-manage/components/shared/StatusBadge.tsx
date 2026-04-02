import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { TriangleAlertIcon } from "lucide-react";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
type Status = "no_plan" | "pending" | "approved" | "rejected" | "pending_ceo";

interface StatusBadgeProps {
  status: string | null;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  no_plan: { label: "No Plan", className: "badge-no-plan bg-slate-300 border-slate-500 text-slate-800 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-300" },
  pending: { label: "Pending", className: "badge-pending bg-amber-300 border-amber-500 text-amber-800 dark:bg-amber-900 dark:border-amber-700 dark:text-amber-300" },
  approved: { label: "Approved", className: "badge-approved bg-emerald-300 border-emerald-500 text-emerald-800 dark:bg-emerald-900 dark:border-emerald-700 dark:text-emerald-300" },
  rejected: { label: "Rejected", className: "badge-rejected bg-rose-300 border-rose-500 text-rose-800 dark:bg-rose-900 dark:border-rose-700 dark:text-rose-300" },
  pending_ceo: { label: "Pending Ceo", className: "bg-primary text-primary-foreground" },
};

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  const config = statusConfig[status || "pending"] || statusConfig.pending;

  return (
    <Badge variant="default" className={cn(
      "inline-flex ml-auto rounded-full",
      config.className
    )}>
      {config.label}
    </Badge>
  );
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
type AlertStatus = "under" | "normal" | "high" | "over";

const alertStatusConfig: Record<string, { label: string; className: string }> = {
  under: { label: "Under", className: "bg-emerald-300 border-emerald-500 text-emerald-800 dark:bg-emerald-900 dark:border-emerald-700 dark:text-emerald-300" },
  high: { label: "High", className: "bg-amber-300 border-amber-500 text-amber-800 dark:bg-amber-900 dark:border-amber-700 dark:text-amber-300" },
  over: { label: "Over", className: "bg-rose-300 border-rose-500 text-rose-800 dark:bg-rose-900 dark:border-rose-700 dark:text-rose-300" },
};

export const AlertStatusBadge = ({ status }: StatusBadgeProps) => {
  if (status === "normal" || status === null) {
    return (<></>);
  }

  const config = alertStatusConfig[status || "normal"] || alertStatusConfig.under;

  return (
    <Badge variant="default" className={cn(
      "inline-flex items-center gap-1 ml-auto rounded-full",
      config.className
    )}>
      <TriangleAlertIcon className="w-4 h-4" strokeWidth={2.5} />
      <span>{config.label}</span>
    </Badge>
  );
};
