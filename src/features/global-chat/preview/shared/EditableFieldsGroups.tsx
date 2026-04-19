"use client";

import { useState } from "react";
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { FieldWidgetRenderer } from "../widgets/FieldWidgetRenderer";
import { DiffDisplay } from "./DiffDisplay";
import type { EditableFieldSpec, FieldPath } from "../../global-chat-contract";

type GroupKey = "campaigns" | "adsets" | "ads" | "other";

interface Props {
  fields: Record<FieldPath, EditableFieldSpec>;
  fieldErrors: Record<FieldPath, string | undefined>;
  changedPaths?: string[];
  onEdit: (path: FieldPath, oldValue: unknown, newValue: unknown) => void;
  onReset: (path: FieldPath) => void;
  onLockedClick: (path: FieldPath) => void;
}

type Row = { path: FieldPath; spec: EditableFieldSpec };

const GROUP_LABELS: Record<GroupKey, string> = {
  campaigns: "Campaign",
  adsets: "Adsets",
  ads: "Ads",
  other: "Other",
};

// Campaign open by default; other groups collapsed to save pane space.
const DEFAULT_OPEN: Record<GroupKey, boolean> = {
  campaigns: true,
  adsets: false,
  ads: false,
  other: false,
};

function groupOf(path: FieldPath): GroupKey {
  if (path.startsWith("campaigns")) return "campaigns";
  if (path.startsWith("adsets")) return "adsets";
  if (path.startsWith("ads")) return "ads";
  return "other";
}

export function EditableFieldsGroups({
  fields,
  fieldErrors,
  changedPaths,
  onEdit,
  onReset,
  onLockedClick,
}: Props) {
  const [open, setOpen] = useState<Record<GroupKey, boolean>>(DEFAULT_OPEN);
  const [revealAuto, setRevealAuto] = useState<Record<GroupKey, boolean>>({
    campaigns: false,
    adsets: false,
    ads: false,
    other: false,
  });

  const entries = Object.entries(fields) as [FieldPath, EditableFieldSpec][];
  const changed = new Set(changedPaths ?? []);

  const buckets: Record<GroupKey, { main: Row[]; auto: Row[] }> = {
    campaigns: { main: [], auto: [] },
    adsets: { main: [], auto: [] },
    ads: { main: [], auto: [] },
    other: { main: [], auto: [] },
  };

  for (const [path, spec] of entries) {
    const g = groupOf(path);
    if (spec.lock_reason === "auto_generated") buckets[g].auto.push({ path, spec });
    else buckets[g].main.push({ path, spec });
  }

  const groupKeys: GroupKey[] = ["campaigns", "adsets", "ads", "other"];

  return (
    <div className="space-y-2">
      {groupKeys.map((g) => {
        const bucket = buckets[g];
        const total = bucket.main.length + bucket.auto.length;
        if (total === 0) return null;
        const isOpen = open[g];
        const ChevronIcon = isOpen ? ChevronDownIcon : ChevronRightIcon;
        return (
          <section key={g} className="rounded-md border">
            <button
              type="button"
              onClick={() => setOpen((prev) => ({ ...prev, [g]: !prev[g] }))}
              className="flex w-full items-center gap-2 border-b px-2 py-1.5 text-xs font-semibold uppercase tracking-wider"
            >
              <ChevronIcon className="h-3.5 w-3.5" />
              <span>
                {GROUP_LABELS[g]}
                {" · "}
                {bucket.main.length} field{bucket.main.length === 1 ? "" : "s"}
              </span>
            </button>
            {isOpen ? (
              <div className="space-y-2 p-2">
                {bucket.main.map(({ path, spec }) => (
                  <div key={path}>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {path}
                    </div>
                    {changed.has(path) ? (
                      <DiffDisplay
                        before={String(spec.agent_suggested_value ?? "")}
                        after={String(spec.current_value ?? "")}
                      />
                    ) : (
                      <FieldWidgetRenderer
                        path={path}
                        spec={spec}
                        error={fieldErrors[path]}
                        onEdit={onEdit}
                        onReset={onReset}
                        onLockedClick={onLockedClick}
                      />
                    )}
                  </div>
                ))}
                {bucket.auto.length > 0 ? (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setRevealAuto((prev) => ({ ...prev, [g]: !prev[g] }))
                      }
                      className={cn(
                        "text-[10px] italic text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {revealAuto[g]
                        ? `Hide ${bucket.auto.length} auto-generated field${bucket.auto.length === 1 ? "" : "s"}`
                        : `${bucket.auto.length} auto-generated field${bucket.auto.length === 1 ? "" : "s"} (click to reveal)`}
                    </button>
                    {revealAuto[g] ? (
                      <div className="mt-1 space-y-2 rounded bg-muted/30 p-2">
                        {bucket.auto.map(({ path, spec }) => (
                          <div key={path}>
                            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                              {path}
                            </div>
                            <FieldWidgetRenderer
                              path={path}
                              spec={spec}
                              error={fieldErrors[path]}
                              onEdit={onEdit}
                              onReset={onReset}
                              onLockedClick={onLockedClick}
                            />
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
