import { cn } from "@/lib/utils";

type Status = "pending" | "approved" | "rejected" | "submitted" | "draft";

interface StatusBadgeProps {
  status: Status;
}

const statusConfig: Record<Status, { label: string; className: string }> = {
  pending: { label: "Pending", className: "badge-pending" },
  approved: { label: "Approved", className: "badge-approved" },
  rejected: { label: "Rejected", className: "badge-rejected" },
  submitted: { label: "Submitted", className: "bg-primary text-primary-foreground" },
  draft: { label: "Draft", className: "bg-secondary text-secondary-foreground" },
};

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  const config = statusConfig[status];
  
  return (
    <span className={cn(
      "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium",
      config.className
    )}>
      {config.label}
    </span>
  );
};
