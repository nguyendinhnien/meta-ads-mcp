"use client";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { AssetConfig } from "@/lib/types";
import { AssetPickerField } from "../../shared/AssetPickerField";
import type { ComposerAction, ComposerState } from "../composer-state";

interface Props {
  state: ComposerState;
  dispatch: (action: ComposerAction) => void;
  // Parallel UI store of full AssetConfig metadata (thumbnails etc.) that the
  // codes-only composer-state doesn't carry. Owned by the parent ComposerForm
  // shell so it survives step navigation.
  assetsBySlot: Record<string, AssetConfig[]>;
  sharedAssets: AssetConfig[];
  setSlotAssets: (bi: number, ai: number, assets: AssetConfig[]) => void;
  setSharedAssets: (assets: AssetConfig[]) => void;
  submitting?: boolean;
  // Hint shown when agent prefill carried codes (stripped of metadata) so the
  // user knows to re-pick to materialize thumbnails.
  prefilledCount?: number;
}

const slotKey = (bi: number, ai: number) => `${bi}_${ai}`;

export function StepCreatives({
  state,
  assetsBySlot,
  sharedAssets,
  setSlotAssets,
  setSharedAssets,
  submitting,
  prefilledCount,
  dispatch,
}: Props) {
  const M = state.daily_budgets.length;
  const P = state.saved_audience_ids.length;

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground">
          {state.share_creatives_across_slots
            ? "Dùng chung creatives cho mọi adset"
            : `Chọn creatives cho từng adset (${M * P} slot)`}
        </span>
        <div className="flex items-center gap-2">
          <Switch
            id="share-creatives"
            checked={state.share_creatives_across_slots}
            onCheckedChange={() => dispatch({ type: "toggle_share_creatives" })}
          />
          <Label htmlFor="share-creatives" className="text-[11px]">Share</Label>
        </div>
      </div>

      {prefilledCount && prefilledCount > 0 ? (
        <p className="text-[11px] text-muted-foreground">
          Agent đã parse {prefilledCount} creative. Chọn lại để gán thumbnail cụ thể.
        </p>
      ) : null}

      {state.share_creatives_across_slots ? (
        <AssetPickerField
          value={sharedAssets}
          onChange={setSharedAssets}
          disabled={submitting}
        />
      ) : (
        <div className="space-y-3">
          {Array.from({ length: M }, (_, bi) =>
            Array.from({ length: P }, (_, ai) => {
              const key = slotKey(bi, ai);
              const slotLabel = M * P > 1 ? `Adset ${bi * P + ai + 1}` : "Adset";
              const subtitle =
                M > 1 && P > 1
                  ? `(budget #${bi + 1} × audience #${ai + 1})`
                  : null;
              return (
                <div key={key} className="rounded border border-border/60 p-2">
                  <div className="mb-1 flex items-baseline gap-1 text-[11px] font-medium text-muted-foreground">
                    <span>{slotLabel}</span>
                    {subtitle ? <span className="text-[10px]">{subtitle}</span> : null}
                  </div>
                  <AssetPickerField
                    value={assetsBySlot[key] ?? []}
                    onChange={(assets) => setSlotAssets(bi, ai, assets)}
                    disabled={submitting}
                  />
                </div>
              );
            }),
          )}
        </div>
      )}
    </div>
  );
}
