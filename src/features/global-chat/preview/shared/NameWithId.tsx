import { cn } from "@/lib/utils";

interface Props {
  name?: string | null;
  id?: string | null;
  // When true, the name span truncates with ellipsis at its container width.
  // Off by default — most preview rows wrap, only ad-row contexts truncate.
  truncate?: boolean;
  className?: string;
}

// Renders a unified "Name (id)" pattern: human-readable name first, raw id
// in muted mono parens after. Falls back gracefully when only one is given.
// Centralizes the visual grammar so audience rows, ad rows, campaign name
// override, and recap message all surface ids the same way.
export function NameWithId({ name, id, truncate, className }: Props) {
  const trimmedName = (name ?? "").trim();
  const trimmedId = (id ?? "").trim();
  const sameAsId = trimmedName !== "" && trimmedName === trimmedId;
  const showName = trimmedName !== "";
  const showId = trimmedId !== "" && !sameAsId;
  if (!showName && !showId) return null;
  return (
    <span className={cn("inline-flex min-w-0 items-baseline gap-1.5", className)}>
      {showName ? (
        <span className={cn(truncate && "min-w-0 truncate")}>{trimmedName}</span>
      ) : null}
      {showId ? (
        <span className="font-mono text-[10px] text-muted-foreground/70">
          {showName ? `(${trimmedId})` : trimmedId}
        </span>
      ) : null}
    </span>
  );
}
