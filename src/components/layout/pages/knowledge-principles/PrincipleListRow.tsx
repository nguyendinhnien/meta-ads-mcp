"use client";
import { TableCell, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Principle } from "@/lib/types/principle";
import {
  approvalStatusLabel,
  domainLabel,
  VI_LABELS,
} from "./strings";
import { APPROVAL_BADGE_CLASS } from "./tokens";
import { getApprovalStatusVariant } from "@/lib/hooks/use-principle-approval";

const TEXT_TRUNCATE = 80;

export function PrincipleListRow({
  principle,
  onClick,
}: {
  principle: Principle;
  onClick: () => void;
}) {
  const variant = getApprovalStatusVariant(principle.approval_status);
  const isPending = principle.approval_status === "pending_approval";
  const truncated =
    principle.principle_text.length > TEXT_TRUNCATE
      ? `${principle.principle_text.slice(0, TEXT_TRUNCATE)}…`
      : principle.principle_text;

  return (
    <TableRow
      onClick={onClick}
      className={cn(
        "cursor-pointer hover:bg-muted/40",
        isPending && "bg-yellow-50/30",
      )}
      data-testid={`principle-row-${principle.id}`}
      aria-label={`Nguyên tắc: ${truncated}`}
    >
      <TableCell className="font-medium">{truncated}</TableCell>
      <TableCell>
        <Badge variant="outline">{domainLabel(principle.domain)}</Badge>
      </TableCell>
      <TableCell>
        <Badge
          variant="outline"
          className={cn("border", APPROVAL_BADGE_CLASS[variant])}
        >
          {approvalStatusLabel(principle.approval_status)}
        </Badge>
      </TableCell>
      <TableCell>
        {isPending ? (
          <span className="text-xs text-yellow-700">{VI_LABELS.pending_badge}</span>
        ) : null}
      </TableCell>
    </TableRow>
  );
}
