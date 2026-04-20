"use client";

import { cn } from "@/lib/utils";

interface Props {
  before: string | number;
  after: string | number;
  delta?: string;
}

export function DiffDisplay({ before, after, delta }: Props) {
  const changed = String(before) !== String(after);
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm", !changed && "text-muted-foreground")}>
      <span className="font-mono tabular-nums">{String(before)}</span>
      <span className="text-muted-foreground" aria-hidden="true">→</span>
      <span className={cn("font-mono tabular-nums font-semibold", changed && "text-primary")}>
        {String(after)}
      </span>
      {delta ? (
        <span className="text-xs text-yellow-600">({delta})</span>
      ) : null}
    </span>
  );
}
