"use client";

import { useState } from "react";
import { ImageIcon, PlayIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AssetConfig } from "@/lib/types";
import { AssetBrowser } from "@/components/layout/pages/campaign-manage/asset-browser";

interface AssetPickerFieldProps {
  value: AssetConfig[];
  onChange: (next: AssetConfig[]) => void;
  disabled?: boolean;
  workspaceCode?: string;
  adAccountId?: string;
}

function thumbUrlFor(asset: AssetConfig): string {
  if (asset.assetType === "video") {
    return asset.videoThumbnailPathFull || asset.thumbPathFull || "";
  }
  return asset.thumbPathFull || "";
}

export function AssetPickerField({ value, onChange, disabled, workspaceCode, adAccountId }: AssetPickerFieldProps) {
  const [open, setOpen] = useState(false);

  const removeOne = (code: string) => {
    onChange(value.filter((a) => a.assetCode !== code));
  };

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="w-full justify-start gap-2 font-normal"
      >
        <ImageIcon className="h-3.5 w-3.5" />
        {value.length === 0 ? (
          <span className="text-muted-foreground">Pick creatives…</span>
        ) : (
          <span>{value.length} selected · click to edit</span>
        )}
      </Button>

      {value.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Selected creatives">
          {value.map((asset) => {
            const url = thumbUrlFor(asset);
            const isVideo = asset.assetType === "video";
            return (
              <li
                key={asset.assetCode}
                className="relative flex items-center gap-2 rounded-md border bg-background px-2 py-1 text-xs"
              >
                <span
                  className="relative h-8 w-8 shrink-0 overflow-hidden rounded bg-muted"
                >
                  {url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt={asset.assetName} className="h-full w-full object-cover" />
                  ) : null}
                  {isVideo ? (
                    <span
                      data-testid={`play-overlay-${asset.assetCode}`}
                      className="absolute inset-0 flex items-center justify-center bg-black/30 text-white"
                    >
                      <PlayIcon className="h-3 w-3" />
                    </span>
                  ) : null}
                </span>
                <span className="max-w-[120px] truncate">{asset.assetName}</span>
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Remove ${asset.assetName}`}
                  onClick={() => removeOne(asset.assetCode)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <XIcon className="h-3 w-3" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      <AssetBrowser
        open={open}
        setOpen={setOpen}
        defaultAssetsSelected={value}
        workspaceCode={workspaceCode}
        adAccountId={adAccountId}
        // gate: AssetComponent's click handler only enters multi-select mode when
        // BOTH handleAddAd + handleSelectAd are defined. Without this no-op,
        // clicking an asset opens the edit modal instead of toggling selection.
        handleAddAd={() => {}}
        handleAddAds={(assets) => {
          onChange(assets);
          setOpen(false);
        }}
      />
    </div>
  );
}
