"use client";

import { useState } from "react";
import { EditIcon, PlusIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { callToActionTypes } from "@/lib/data";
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
  // Forwarded to AssetPickerField so AssetBrowser can use the composer's
  // selected scope instead of reading from URL params (which don't carry
  // adAccountId in the global-chat context).
  workspaceCode?: string;
  adAccountId?: string;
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
  workspaceCode,
  adAccountId,
}: Props) {
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set());
  const M = state.daily_budgets.length;
  const P = state.saved_audience_ids.length;

  const toggleGroupDetails = (key: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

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
          workspaceCode={workspaceCode}
          adAccountId={adAccountId}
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
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => toggleGroupDetails(groupKey(bi, ai, group.id))}
                            aria-label={`Edit ${group.name}`}
                            className="h-7 w-7 shrink-0"
                            disabled={submitting}
                          >
                            <EditIcon className="h-3 w-3" />
                          </Button>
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
                        {expandedGroups.has(groupKey(bi, ai, group.id)) ? (
                          <div className="mb-2 grid gap-2 rounded border border-dashed border-border/70 bg-background/60 p-2">
                            <div>
                              <Label htmlFor={`composer-${key}-${group.id}-body`} className="text-[11px]">
                                Primary text
                              </Label>
                              <Textarea
                                id={`composer-${key}-${group.id}-body`}
                                value={group.bodies[0] ?? ""}
                                onChange={(e) =>
                                  dispatch({
                                    type: "update_creative_group_details",
                                    bi,
                                    ai,
                                    groupId: group.id,
                                    details: { bodies: textList(e.target.value) },
                                  })
                                }
                                rows={2}
                                className="min-h-16 text-xs"
                                aria-label={`${group.name} primary text`}
                                disabled={submitting}
                              />
                            </div>
                            <div>
                              <Label htmlFor={`composer-${key}-${group.id}-title`} className="text-[11px]">
                                Headline
                              </Label>
                              <Input
                                id={`composer-${key}-${group.id}-title`}
                                value={group.titles[0] ?? ""}
                                onChange={(e) =>
                                  dispatch({
                                    type: "update_creative_group_details",
                                    bi,
                                    ai,
                                    groupId: group.id,
                                    details: { titles: textList(e.target.value) },
                                  })
                                }
                                className="h-7 text-xs"
                                aria-label={`${group.name} headline`}
                                disabled={submitting}
                              />
                            </div>
                            <div>
                              <Label htmlFor={`composer-${key}-${group.id}-cta`} className="text-[11px]">
                                Call to action
                              </Label>
                              <select
                                id={`composer-${key}-${group.id}-cta`}
                                value={group.call_to_action}
                                onChange={(e) =>
                                  dispatch({
                                    type: "update_creative_group_details",
                                    bi,
                                    ai,
                                    groupId: group.id,
                                    details: { call_to_action: e.target.value },
                                  })
                                }
                                className="h-8 w-full rounded-md border px-2 text-xs disabled:opacity-50"
                                aria-label={`${group.name} call to action`}
                                disabled={submitting}
                              >
                                <option value="">Use asset default</option>
                                {callToActionTypes.map((cta) => (
                                  <option key={cta.value} value={cta.value}>{cta.label}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                        ) : null}
                        <AssetPickerField
                          value={assetsBySlot[groupKey(bi, ai, group.id)] ?? []}
                          onChange={(assets) => setGroupAssets(bi, ai, group.id, assets)}
                          disabled={submitting}
                          workspaceCode={workspaceCode}
                          adAccountId={adAccountId}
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

function textList(value: string): string[] {
  const trimmed = value.trim();
  return trimmed ? [trimmed] : [];
}
