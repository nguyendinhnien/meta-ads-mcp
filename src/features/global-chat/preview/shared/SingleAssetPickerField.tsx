"use client";

import { useState } from "react";
import { AssetBrowser } from "@/components/layout/pages/campaign-manage/asset-browser";
import type { AssetConfig } from "@/lib/types";

interface Props {
  // Current creative_ref code; used to seed the modal's pre-selected highlight
  // when supplied as a full AssetConfig via `currentAsset`.
  value: string | null;
  // Already-resolved AssetConfig for the current value; if provided, the
  // browser opens with it pre-selected in the gallery. Optional — when
  // null/undefined the browser opens fresh.
  currentAsset?: AssetConfig | null;
  // Fired when the user picks a single asset in the gallery; receives the
  // asset code to write back into state.
  onChange: (assetCode: string) => void;
  // Render-prop trigger — caller controls the button affordance (label, icon,
  // size) so the picker can slot into different row layouts without forking.
  renderTrigger: (open: () => void) => React.ReactNode;
  disabled?: boolean;
}

// Single-select wrapper around AssetBrowser. AssetBrowser supports either
// single (`handleAddAd`) or multi (`handleAddAds`) mode; this component
// passes ONLY the single handler so the gallery commits on first click
// instead of accumulating into a confirm-list.
export function SingleAssetPickerField({ value, currentAsset, onChange, renderTrigger, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const seeded = currentAsset ? [currentAsset] : [];

  const triggerOpen = () => {
    if (disabled) return;
    setOpen(true);
  };

  return (
    <>
      {renderTrigger(triggerOpen)}
      {open ? (
        <AssetBrowser
          open={open}
          setOpen={setOpen}
          defaultAssetsSelected={seeded}
          handleAddAd={(asset: AssetConfig) => {
            onChange(asset.assetCode);
            setOpen(false);
          }}
          assetCodes={value ? [value] : []}
        />
      ) : null}
    </>
  );
}
