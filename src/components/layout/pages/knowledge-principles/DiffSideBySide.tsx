"use client";
import { cn } from "@/lib/utils";
import type { Principle } from "@/lib/types/principle";
import { domainLabel, VI_LABELS } from "./strings";
import { DIFF_TOKENS } from "./tokens";

type Snapshot = Pick<Principle, "principle_text" | "domain" | "caveat_inline">;

function changedClass(a: unknown, b: unknown, side: "old" | "new") {
  if (a === b) return DIFF_TOKENS.unchanged;
  return side === "new" ? DIFF_TOKENS.newText : DIFF_TOKENS.deletedText;
}

export function DiffSideBySide({
  oldVersion,
  newVersion,
}: {
  oldVersion: Snapshot;
  newVersion: Snapshot;
}) {
  const fields: Array<{ key: keyof Snapshot; label: string }> = [
    { key: "principle_text", label: VI_LABELS.field_principle_text },
    { key: "domain", label: VI_LABELS.field_domain },
    { key: "caveat_inline", label: VI_LABELS.field_caveat_inline },
  ];

  const formatValue = (key: keyof Snapshot, value: unknown): string => {
    if (value === null || value === undefined || value === "") return "—";
    if (key === "domain") return domainLabel(value as Principle["domain"]);
    return String(value);
  };

  return (
    <div
      className="grid grid-cols-2 gap-4 rounded-md border bg-white p-4"
      role="region"
      aria-label="Diff side-by-side"
    >
      <div>
        <h3 className="text-muted-foreground mb-3 text-sm font-semibold uppercase">
          Trước
        </h3>
        {fields.map((f) => (
          <div key={`old-${f.key}`} className="mb-3">
            <div className="text-muted-foreground text-xs">{f.label}</div>
            <div
              data-testid={`diff-old-${f.key}`}
              className={cn(
                "whitespace-pre-wrap rounded p-2 text-sm",
                changedClass(oldVersion[f.key], newVersion[f.key], "old"),
              )}
            >
              {formatValue(f.key, oldVersion[f.key])}
            </div>
          </div>
        ))}
      </div>
      <div>
        <h3 className="text-muted-foreground mb-3 text-sm font-semibold uppercase">
          Sau
        </h3>
        {fields.map((f) => (
          <div key={`new-${f.key}`} className="mb-3">
            <div className="text-muted-foreground text-xs">{f.label}</div>
            <div
              data-testid={`diff-new-${f.key}`}
              className={cn(
                "whitespace-pre-wrap rounded p-2 text-sm",
                changedClass(oldVersion[f.key], newVersion[f.key], "new"),
              )}
            >
              {formatValue(f.key, newVersion[f.key])}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
