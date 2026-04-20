"use client";

import { Badge } from "@/components/ui/badge";

type AssetEntry = {
  assetCode: string;
  assetName?: string;
  status?: string;
  thumbnailUrl?: string;
};

interface Props {
  assetRefs: Array<{ assetCode: string }>;
  workspaceAssets: Array<{ code: string; name: string; type: string }>;
  blockedReasons?: string[];
}

const READY_STATUS = "done";

function statusBadge(status: string | undefined) {
  if (status === READY_STATUS) return { icon: "🟢", label: "Ready" };
  if (status === "processing") return { icon: "🟡", label: "Processing" };
  if (status === "failed") return { icon: "🔴", label: "Failed" };
  if (status === "pending") return { icon: "🟡", label: "Pending" };
  return { icon: "⚪", label: "Unknown" };
}

export function PreviewCreativePreview({ assetRefs, workspaceAssets, blockedReasons = [] }: Props) {
  const lookupMap = new Map(workspaceAssets.map((a) => [a.code, a]));
  const entries: AssetEntry[] = assetRefs.map((ref) => {
    const asset = lookupMap.get(ref.assetCode);
    return {
      assetCode: ref.assetCode,
      assetName: asset?.name,
    };
  });

  if (entries.length === 0) return null;

  const hasCreativeBlock = blockedReasons.includes("creative_change") || blockedReasons.includes("asset_not_ready");

  return (
    <section className="rounded-lg border bg-background/70 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">Creative Preview</div>
        {hasCreativeBlock ? (
          <Badge variant="destructive">Policy review required</Badge>
        ) : (
          <Badge variant="outline">{entries.length} creative{entries.length > 1 ? "s" : ""}</Badge>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {entries.map((entry) => {
          const badge = statusBadge(entry.status);
          return (
            <div key={entry.assetCode} className="rounded-md border p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs break-all">{entry.assetCode}</span>
                <span className="text-xs whitespace-nowrap">{badge.icon} {badge.label}</span>
              </div>
              {entry.assetName ? (
                <div className="text-sm font-medium truncate">{entry.assetName}</div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
