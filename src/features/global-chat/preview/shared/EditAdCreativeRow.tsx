"use client";

import { useState } from "react";
import { ImageIcon, PencilIcon, PlayIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AssetConfig } from "@/lib/types";
import { AssetPreviewModal } from "./AssetPreviewModal";
import { NameWithId } from "./NameWithId";
import { SingleAssetPickerField } from "./SingleAssetPickerField";
import { useAssetDetail } from "./use-asset-detail";

interface Props {
  // Current creative_ref code from EditComposerState (string-only, after the
  // seed mapper unwraps the original `{code, type}` shape).
  value: string;
  // Original creative_ref code from the seed snapshot — used to render the
  // "was: <code>" diff hint when the user has swapped to a different asset.
  originalCode?: string | null;
  changed: boolean;
  onChange: (assetCode: string) => void;
  disabled?: boolean;
}

function thumbUrlFor(asset: AssetConfig | null): string | null {
  if (!asset) return null;
  if (asset.assetType === "video") {
    return asset.videoThumbnailPathFull || asset.thumbPathFull || null;
  }
  return asset.thumbPathFull || null;
}

// Single-creative row with thumbnail preview, async-resolved asset name,
// click-to-preview modal, and a Swap button that mounts AssetBrowser in
// single-select mode. Mirrors the visual grammar AdSummaryRow uses on the
// CREATE preview side, but tailored for the EDIT form's "swap one ref"
// affordance.
export function EditAdCreativeRow({ value, originalCode, changed, onChange, disabled }: Props) {
  const { asset, loading, error } = useAssetDetail(value || null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const thumb = thumbUrlFor(asset);
  const isVideo = asset?.assetType === "video";
  const displayName = asset?.assetName;
  const trimmed = (value ?? "").trim();

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 rounded border border-dashed border-border/60 bg-card/60 p-1.5 transition hover:border-border hover:bg-muted/40">
        <button
          type="button"
          onClick={() => trimmed && setPreviewOpen(true)}
          disabled={!trimmed}
          className="relative h-9 w-9 shrink-0 overflow-hidden rounded bg-muted ring-1 ring-border/60 hover:ring-border disabled:opacity-50"
          aria-label="Preview creative"
        >
          {thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumb} alt={displayName ?? trimmed} className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-muted-foreground/60">
              <ImageIcon className="h-4 w-4" />
            </span>
          )}
          {isVideo && thumb ? (
            <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white">
              <PlayIcon className="h-3 w-3" />
            </span>
          ) : null}
        </button>
        <div className="min-w-0 flex-1">
          {loading ? (
            <div className="text-xs italic text-muted-foreground">loading…</div>
          ) : (
            <NameWithId name={displayName} id={trimmed || null} truncate className="text-xs font-medium" />
          )}
          {error && trimmed ? (
            <div className="truncate text-[10px] italic text-muted-foreground/70">name unavailable</div>
          ) : null}
        </div>
        <SingleAssetPickerField
          value={trimmed || null}
          currentAsset={asset ?? null}
          onChange={onChange}
          disabled={disabled}
          renderTrigger={(open) => (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={open}
              disabled={disabled}
              className="h-7 shrink-0 px-2 text-[11px]"
              aria-label="Swap creative"
            >
              <PencilIcon className="mr-1 h-3 w-3" />
              Swap
            </Button>
          )}
        />
      </div>
      {changed && originalCode ? (
        <p className={cn("text-[10px] italic text-muted-foreground/70")}>
          was:{" "}
          <span className="font-mono not-italic text-muted-foreground/60 line-through">
            {originalCode}
          </span>
        </p>
      ) : null}
      <AssetPreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        asset={asset}
        fallbackCode={trimmed}
        loading={loading}
        error={error ?? undefined}
      />
    </div>
  );
}
