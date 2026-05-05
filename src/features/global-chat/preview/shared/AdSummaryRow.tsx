"use client";

import { ChevronRightIcon, PlayIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAssetDetail } from "./use-asset-detail";

type StatusKind = "active" | "paused";

interface Props {
  // Numeric label "#N" displayed when there are 2+ ads under one adset.
  // Pass null when there's only one ad and no disambiguation is needed.
  adLabel: string | null;
  assetCode: string | null;
  // Thumbnail URL extracted from BE's `ads[N].creative_thumb_url` field.
  thumbUrl: string | null;
  // "image" | "video" | undefined — from BE's `creative_media_type`.
  mediaType: "image" | "video" | undefined;
  statusKind: StatusKind | null;
  onOpen: (assetCode: string) => void;
  // Anchor for the testid emitted on the play overlay so existing tests that
  // assert "video-play-overlay-${adIdx}" continue to pass.
  testIdAnchor: string;
}

function StatusDot({ kind }: { kind: StatusKind }) {
  return (
    <span
      className={cn(
        "h-1.5 w-1.5 rounded-full shrink-0",
        kind === "active" ? "bg-emerald-500" : "bg-zinc-400",
      )}
      aria-hidden
    />
  );
}

export function AdSummaryRow({
  adLabel,
  assetCode,
  thumbUrl,
  mediaType,
  statusKind,
  onOpen,
  testIdAnchor,
}: Props) {
  const { asset, loading, error } = useAssetDetail(assetCode);
  const displayName = asset?.assetName;
  const showThumb = Boolean(thumbUrl);

  const handleClick = () => {
    if (assetCode) onOpen(assetCode);
  };

  return (
    <div className="space-y-0.5">
      {adLabel ? (
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-700/80">
          Ad {adLabel}
        </div>
      ) : null}
      <button
        type="button"
        onClick={handleClick}
        disabled={!assetCode}
        className={cn(
          "group flex w-full items-center gap-2 rounded border border-dashed border-border/60 bg-card/60 px-1.5 py-1 text-left transition",
          assetCode && "hover:border-border hover:bg-muted/40",
          !assetCode && "opacity-70",
        )}
      >
        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded bg-muted ring-1 ring-border/60">
          {showThumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbUrl as string}
              alt={`Creative ${displayName ?? assetCode ?? ""}`.trim()}
              className="h-full w-full object-cover"
            />
          ) : null}
          {mediaType === "video" && showThumb ? (
            <span
              data-testid={`video-play-overlay-${testIdAnchor}`}
              className="absolute inset-0 flex items-center justify-center bg-black/40 text-white"
            >
              <PlayIcon className="h-3 w-3" />
            </span>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          {loading ? (
            <div className="text-xs italic text-muted-foreground">loading…</div>
          ) : displayName ? (
            <div className="truncate text-xs font-medium">{displayName}</div>
          ) : (
            <div className="truncate font-mono text-[11px] font-medium text-foreground/80">
              {assetCode ?? "—"}
            </div>
          )}
          {assetCode ? (
            <div className="truncate font-mono text-[10px] text-muted-foreground/80">
              {error
                ? "name unavailable"
                : displayName
                  ? assetCode
                  : ""}
            </div>
          ) : null}
        </div>
        {statusKind ? <StatusDot kind={statusKind} /> : null}
        {assetCode ? (
          <ChevronRightIcon className="h-3 w-3 shrink-0 text-muted-foreground/40 transition group-hover:text-muted-foreground" />
        ) : null}
      </button>
    </div>
  );
}
