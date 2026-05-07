"use client";

import { EditIcon, PlusIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { AssetConfig } from "@/lib/types";
import { AssetPickerField } from "../../shared/AssetPickerField";
import { getSlotCreativeGroups, type ComposerAction, type ComposerState } from "../composer-state";

interface Props {
  state: ComposerState;
  dispatch: (action: ComposerAction) => void;
  // Parallel UI store of full AssetConfig metadata (thumbnails etc.) that the
  // codes-only composer-state doesn't carry. Owned by the parent ComposerForm
  // shell so it survives step navigation.
  assetsBySlot: Record<string, AssetConfig[]>;
  sharedAssets: AssetConfig[];
  setGroupAssets: (bi: number, ai: number, groupId: string, assets: AssetConfig[]) => void;
  setSharedAssets: (assets: AssetConfig[]) => void;
  submitting?: boolean;
  // Hint shown when agent prefill carried codes (stripped of metadata) so the
  // user knows to re-pick to materialize thumbnails.
  prefilledCount?: number;
}

const slotKey = (bi: number, ai: number) => `${bi}_${ai}`;
const groupKey = (bi: number, ai: number, groupId: string) => `${slotKey(bi, ai)}__${groupId}`;

export function StepCreatives({
  state,
  assetsBySlot,
  sharedAssets,
  setGroupAssets,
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
                  <div className="space-y-2">
                    {getSlotCreativeGroups(state, bi, ai).map((group, groupIndex) => (
                      <div key={group.id} className="rounded border bg-card/40 p-2">
                        <div className="mb-2 flex items-center gap-2">
                          <EditIcon className="h-3 w-3 shrink-0 text-muted-foreground" />
                          <Input
                            value={group.name}
                            onChange={(e) =>
                              dispatch({
                                type: "rename_creative_group",
                                bi,
                                ai,
                                groupId: group.id,
                                name: e.target.value,
                              })
                            }
                            className="h-7 text-xs"
                            aria-label={`${slotLabel} group ${groupIndex + 1} name`}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setGroupAssets(bi, ai, group.id, []);
                              dispatch({ type: "remove_creative_group", bi, ai, groupId: group.id });
                            }}
                            aria-label={`Remove ${group.name}`}
                            className="h-7 w-7"
                            disabled={submitting}
                          >
                            <XIcon className="h-3 w-3" />
                          </Button>
                        </div>
                        <AssetPickerField
                          value={assetsBySlot[groupKey(bi, ai, group.id)] ?? []}
                          onChange={(assets) => setGroupAssets(bi, ai, group.id, assets)}
                          disabled={submitting}
                        />
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => dispatch({ type: "add_creative_group", bi, ai })}
                      className="h-7 px-2 text-xs"
                      disabled={submitting}
                    >
                      <PlusIcon className="mr-1 h-3 w-3" /> Add group
                    </Button>
                  </div>
                </div>
              );
            }),
          )}
        </div>
      )}
    </div>
  );
}
