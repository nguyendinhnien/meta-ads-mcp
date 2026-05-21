"use client";

import { useEffect, useRef, useState } from "react";
import { CopyIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import type { CampaignConfig } from "@/lib/types";
import {
  buildDuplicateAdsetIntentMessage,
  clampDuplicateCopies,
  type DuplicateAdsetCampaignQuery,
  type DuplicateAdsetRef,
} from "./duplicate-adset-intent";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source: DuplicateAdsetRef;
  workspaceCode?: string;
  adAccountId?: string;
  campaignQuery?: DuplicateAdsetCampaignQuery;
  targetCampaignId?: string;
  onSubmitIntent: (message: string) => void;
}

function campaignId(campaign: CampaignConfig): string {
  return campaign.campaignPlatformId || campaign.id || campaign.campaignCode;
}

function campaignLabel(campaign: CampaignConfig): string {
  const id = campaignId(campaign);
  return id ? `${campaign.campaignName} #${id}` : campaign.campaignName;
}

export function DuplicateAdsetWizard({
  open,
  onOpenChange,
  source,
  workspaceCode,
  adAccountId,
  campaignQuery,
  targetCampaignId,
  onSubmitIntent,
}: Props) {
  const { getListCampaigns, isLoading, isError } = useApiCampaign();
  const getListCampaignsRef = useRef(getListCampaigns);
  const [copies, setCopies] = useState(1);
  const [targetCampaign, setTargetCampaign] = useState<CampaignConfig | null>(null);

  const campaignPlatform = campaignQuery?.platform;
  const campaignGameId = campaignQuery?.gameId;
  const campaignBudgetStrategy = campaignQuery?.budgetStrategy;
  const finalTargetCampaignId = targetCampaignId || source.source_campaign_id;

  useEffect(() => {
    getListCampaignsRef.current = getListCampaigns;
  }, [getListCampaigns]);

  useEffect(() => {
    if (!open) return;
    setCopies(1);
  }, [open]);

  useEffect(() => {
    if (!open || !workspaceCode || !adAccountId || !finalTargetCampaignId) return;
    let cancelled = false;
    setTargetCampaign(null);
    getListCampaignsRef.current({
      workspaceCode,
      adAccountId,
      platform: campaignPlatform,
      gameId: campaignGameId,
      budgetStrategy: campaignBudgetStrategy,
      limit: 1,
      include_ids: [finalTargetCampaignId],
    }).then((responseData) => {
      if (cancelled) return;
      const found = ((responseData?.campaigns ?? []) as CampaignConfig[])
        .find((campaign) => campaignId(campaign) === finalTargetCampaignId);
      if (found) {
        setTargetCampaign(found);
      }
    }).catch(() => {
      if (!cancelled) setTargetCampaign(null);
    });
    return () => { cancelled = true; };
  }, [open, workspaceCode, adAccountId, campaignPlatform, campaignGameId, campaignBudgetStrategy, finalTargetCampaignId]);

  const canSubmit = Boolean(source.source_adset_id && source.source_campaign_id && finalTargetCampaignId);

  const handleDuplicate = () => {
    if (!canSubmit || !source.source_adset_id || !source.source_campaign_id || !finalTargetCampaignId) return;
    onSubmitIntent(buildDuplicateAdsetIntentMessage({
      source_adset_id: source.source_adset_id,
      source_campaign_id: source.source_campaign_id,
      target_campaign_ids: [finalTargetCampaignId],
      number_of_copies: copies,
    }));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[640px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <CopyIcon className="h-4 w-4" />
            Duplicate your adset
          </DialogTitle>
          <DialogDescription>
            {clampDuplicateCopies(copies)} copy of 1 adset will be duplicated into the target campaign.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Source Adset Column */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Source Adset</Label>
              <div className="rounded-md border bg-muted/30 p-3 text-xs space-y-1 h-[140px] flex flex-col justify-between">
                <div>
                  <div className="font-medium text-foreground line-clamp-1">{source.name ?? `Adset #${source.index + 1}`}</div>
                  <div className="mt-1 text-muted-foreground text-[11px] truncate">Adset ID: {source.source_adset_id ?? "—"}</div>
                  <div className="text-muted-foreground text-[11px] truncate">Source campaign: {source.source_campaign_id ?? "—"}</div>
                </div>
                <div className="pt-2 border-t text-[11px] text-muted-foreground grid grid-cols-2 gap-1">
                  <span>Budget: {typeof source.daily_budget === "number" ? `$${source.daily_budget}/day` : "—"}</span>
                  <span className="capitalize">Status: {source.status ? String(source.status).toLowerCase() : "—"}</span>
                </div>
              </div>
            </div>

            {/* Target Campaign Column */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Target Campaign</Label>
              <div className="rounded-md border bg-muted/30 p-3 text-xs space-y-1 h-[140px] flex flex-col justify-between">
                {isLoading ? (
                  <div className="flex-1 flex items-center justify-center text-muted-foreground text-[11px]">
                    Loading target campaign...
                  </div>
                ) : isError ? (
                  <div className="flex-1 flex items-center justify-center text-destructive text-[11px]">
                    Cannot load target campaign details.
                  </div>
                ) : targetCampaign ? (
                  <>
                    <div>
                      <div className="font-medium text-foreground line-clamp-1" title={campaignLabel(targetCampaign)}>
                        {targetCampaign.campaignName}
                      </div>
                      <div className="mt-1 text-muted-foreground text-[11px] truncate">Campaign ID: {finalTargetCampaignId}</div>
                      {targetCampaign.optimizationGoal && (
                        <div className="text-muted-foreground text-[11px] truncate">Optimization: {targetCampaign.optimizationGoal}</div>
                      )}
                    </div>
                    <div className="pt-2 border-t text-[11px] text-muted-foreground grid grid-cols-2 gap-1">
                      <span>Budget: {targetCampaign.dailyBudget > 0 ? `$${targetCampaign.dailyBudget}/day` : "Adset budget"}</span>
                      <span>Total adsets: {targetCampaign.totalAdsets ?? 0}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="font-medium text-foreground line-clamp-1">Target Campaign</div>
                      <div className="mt-1 text-muted-foreground text-[11px] truncate">Campaign ID: {finalTargetCampaignId}</div>
                    </div>
                    <div className="pt-2 border-t text-[11px] text-muted-foreground text-center">
                      No campaign details loaded
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-3 bg-muted/10 p-3 rounded-md border">
            <div className="space-y-0.5">
              <Label htmlFor="dup-adset-copies" className="text-sm font-medium">Number of copies</Label>
              <p className="text-xs text-muted-foreground">Select how many times to copy the adset (max 10)</p>
            </div>
            <Input
              id="dup-adset-copies"
              type="number"
              min={1}
              max={10}
              value={copies}
              onChange={(event) => setCopies(clampDuplicateCopies(Number(event.target.value)))}
              className="w-24 font-medium"
            />
          </div>
        </div>

        <DialogFooter className="mt-2 sm:justify-between">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button disabled={!canSubmit || isLoading} onClick={handleDuplicate}>
            Duplicate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
