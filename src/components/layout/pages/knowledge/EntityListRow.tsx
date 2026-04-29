"use client";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export type EntityColumn<T> = {
  header: ReactNode;
  className?: string;
  render: (item: T) => ReactNode;
};

export function EntityListRow<T extends { id: string }>({
  item,
  columns,
  onClick,
  highlightClassName,
  testId,
  ariaLabel,
}: {
  item: T;
  columns: EntityColumn<T>[];
  onClick: () => void;
  highlightClassName?: string;
  testId?: string;
  ariaLabel?: string;
}) {
  return (
    <TableRow
      onClick={onClick}
      className={cn("cursor-pointer hover:bg-muted/40", highlightClassName)}
      data-testid={testId ?? `entity-row-${item.id}`}
      aria-label={ariaLabel}
    >
      {columns.map((col, i) => (
        <TableCell key={i} className={col.className}>
          {col.render(item)}
        </TableCell>
      ))}
    </TableRow>
  );
}
