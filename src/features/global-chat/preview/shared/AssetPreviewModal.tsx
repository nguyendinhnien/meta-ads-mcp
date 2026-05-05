"use client";

import { Loader2Icon } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { AssetConfig } from "@/lib/types";

interface Props {
  // null/undefined keeps the modal closed. Pass an asset to open + render.
  asset: AssetConfig | null | undefined;
  // The raw asset_code carried in the BE preview row, shown in the header
  // even when `asset` is still loading or unresolved.
  fallbackCode: string | null;
  loading?: boolean;
  error?: string | null;
  // Slot indices (1-based for display) the asset is referenced from.
  // Renders as "Used in adsets #1 #2 #3" footer hint.
  usedInAdsets?: number[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AssetPreviewModal({
  asset,
  fallbackCode,
  loading,
  error,
  usedInAdsets,
  open,
  onOpenChange,
}: Props) {
  const name = asset?.assetName ?? fallbackCode ?? "Asset";
  const code = asset?.assetCode ?? fallbackCode ?? "";
  const mediaType = asset?.assetType;
  const isVideo = mediaType === "video";
  const fileUrl = asset?.filePathFull;
  const posterUrl = asset?.videoThumbnailPathFull || asset?.thumbPathFull;
  const showLoading = loading || (!asset && !error);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-w-3xl gap-0 overflow-hidden p-0",
        )}
      >
        <header className="border-b px-4 py-3 pr-10">
          <div className="text-sm font-semibold truncate">{name}</div>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground truncate">
            {code ? <span className="font-mono truncate">{code}</span> : null}
            {mediaType ? (
              <>
                <span className="text-border">·</span>
                <span>{mediaType}</span>
              </>
            ) : null}
          </div>
        </header>

        <div
          className={cn(
            "flex items-center justify-center p-6",
            isVideo ? "bg-zinc-950" : "bg-muted/40",
          )}
        >
          {showLoading ? (
            <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
              <Loader2Icon className="h-4 w-4 animate-spin" />
              Loading asset…
            </div>
          ) : error || !fileUrl ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {error ? `Failed to load asset: ${error}` : "Asset file unavailable"}
            </div>
          ) : isVideo ? (
            // eslint-disable-next-line jsx-a11y/media-has-caption
            <video
              src={fileUrl}
              poster={posterUrl}
              controls
              autoPlay
              muted
              className="max-h-[70vh] max-w-full rounded shadow-lg"
              data-testid="asset-preview-video"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fileUrl}
              alt={name}
              className="max-h-[70vh] max-w-full rounded object-contain shadow-md"
              data-testid="asset-preview-image"
            />
          )}
        </div>

        {usedInAdsets && usedInAdsets.length > 0 ? (
          <footer className="border-t px-4 py-2 text-[11px] text-muted-foreground">
            Used in {usedInAdsets.length === 1 ? "adset" : "adsets"}{" "}
            <span className="font-mono">
              {usedInAdsets.map((n) => `#${n}`).join(" ")}
            </span>
          </footer>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
