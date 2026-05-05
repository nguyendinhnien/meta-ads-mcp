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
//
// Layout note: long mono ids (e.g. "asset_jaih552k147m8vwoxjxegkd71") have
// no natural break points. We therefore render name + id as inline children
// of a block-level box; in `truncate` mode the box ellipsises the whole
// pair as one line, otherwise the id wraps via break-all so narrow columns
// don't push the rest of the row sideways.
export function NameWithId({ name, id, truncate, className }: Props) {
  const trimmedName = (name ?? "").trim();
  const trimmedId = (id ?? "").trim();
  const sameAsId = trimmedName !== "" && trimmedName === trimmedId;
  const showName = trimmedName !== "";
  const showId = trimmedId !== "" && !sameAsId;
  if (!showName && !showId) return null;
  return (
    <span
      className={cn(
        "block min-w-0",
        truncate ? "truncate" : "break-words",
        className,
      )}
    >
      {showName ? trimmedName : null}
      {showName && showId ? " " : null}
      {showId ? (
        <span
          className={cn(
            "font-mono text-[10px] text-muted-foreground/70",
            !truncate && "break-all",
          )}
        >
          {showName ? `(${trimmedId})` : trimmedId}
        </span>
      ) : null}
    </span>
  );
}
