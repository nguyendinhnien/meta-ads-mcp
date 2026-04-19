"use client";

import { LockIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  path: string;
  display: string;
  lockReason: "structural_field" | "preserve_pattern" | "legacy_readonly";
  onClick: (path: string) => void;
}

const LOCK_LABEL: Record<Props["lockReason"], string> = {
  structural_field: "Structural — re-preview to change",
  preserve_pattern: "Preserved pattern — re-preview to change",
  legacy_readonly: "Legacy read-only",
};

export function LockedDisplayWidget({ path, display, lockReason, onClick }: Props) {
  const isStructural = lockReason === "structural_field";
  return (
    <button
      type="button"
      onClick={() => onClick(path)}
      disabled={!isStructural}
      title={LOCK_LABEL[lockReason]}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-sm font-mono text-muted-foreground",
        isStructural && "hover:border-primary hover:text-foreground cursor-pointer",
        !isStructural && "cursor-not-allowed bg-muted/30",
      )}
    >
      <span>{display}</span>
      <LockIcon data-testid="lock-icon" className="h-3 w-3" />
    </button>
  );
}
