"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CopyIcon, SearchIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import type { CampaignConfig } from "@/lib/types";
import {
  buildDuplicateAdsetIntentMessage,
  clampDuplicateCopies,
  type DuplicateAdsetCampaignQuery,
  type DuplicateAdsetRef,
} from "./duplicate-adset-intent";

type DestinationMode = "original" | "existing";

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
  const [mode, setMode] = useState<DestinationMode>("original");
  const [copies, setCopies] = useState(1);
  const [search, setSearch] = useState("");
  const [campaigns, setCampaigns] = useState<CampaignConfig[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const campaignPlatform = campaignQuery?.platform;
  const campaignGameId = campaignQuery?.gameId;
  const campaignBudgetStrategy = campaignQuery?.budgetStrategy;

  useEffect(() => {
    getListCampaignsRef.current = getListCampaigns;
  }, [getListCampaigns]);

  useEffect(() => {
    if (!open) return;
    if (targetCampaignId) {
      setMode("existing");
      setSelectedIds([targetCampaignId]);
    } else {
      setMode("original");
      setSelectedIds([]);
    }
    setCopies(1);
    setSearch("");
  }, [open, source.source_adset_id, targetCampaignId]);

  useEffect(() => {
    if (!open || !workspaceCode || !adAccountId) return;
    let cancelled = false;
    getListCampaignsRef.current({
      workspaceCode,
      adAccountId,
      platform: campaignPlatform,
      gameId: campaignGameId,
      budgetStrategy: campaignBudgetStrategy,
      limit: 10000,
      include_ids: targetCampaignId ? [targetCampaignId] : undefined,
    }).then((responseData) => {
      if (cancelled) return;
      const next = ((responseData?.campaigns ?? []) as CampaignConfig[])
        .filter((campaign) => {
          const id = campaignId(campaign);
          if (targetCampaignId && id === targetCampaignId) return true;

          const budgetStrategy = campaignBudgetStrategy;
          const budgetCompatible =
            !budgetStrategy ||
            (budgetStrategy === "campaign" ? campaign.dailyBudget > 0 : campaign.dailyBudget === 0);
          const hasIosCapacity =
            !campaign.campaignName.includes("|IOS|") || campaign.totalAdsets < 5;
          return (
            Boolean(id) &&
            Boolean(campaign.optimizationGoal) &&
            budgetCompatible &&
            hasIosCapacity
          );
        })
        .sort((a, b) => a.campaignName.localeCompare(b.campaignName));
      setCampaigns(next);
    }).catch(() => {
      if (!cancelled) setCampaigns([]);
    });
    return () => { cancelled = true; };
  }, [open, workspaceCode, adAccountId, campaignPlatform, campaignGameId, campaignBudgetStrategy, targetCampaignId]);

  const filteredCampaigns = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return campaigns;
    return campaigns.filter((campaign) =>
      campaignLabel(campaign).toLowerCase().includes(q),
    );
  }, [campaigns, search]);

  const targetCampaignIds =
    mode === "original"
      ? source.source_campaign_id ? [source.source_campaign_id] : []
      : selectedIds;
  const canSubmit = Boolean(source.source_adset_id && source.source_campaign_id && targetCampaignIds.length > 0);

  const toggleCampaign = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  };

  const handleDuplicate = () => {
    if (!canSubmit || !source.source_adset_id || !source.source_campaign_id) return;
    onSubmitIntent(buildDuplicateAdsetIntentMessage({
      source_adset_id: source.source_adset_id,
      source_campaign_id: source.source_campaign_id,
      target_campaign_ids: targetCampaignIds,
      number_of_copies: copies,
    }));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <CopyIcon className="h-4 w-4" />
            Duplicate your adset
          </DialogTitle>
          <DialogDescription>
            {clampDuplicateCopies(copies)} copy of 1 adset will be duplicated into campaign(s).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md border bg-muted/30 p-3 text-xs">
            <div className="font-medium text-foreground">{source.name ?? `Adset #${source.index + 1}`}</div>
            <div className="mt-1 grid gap-0.5 text-muted-foreground">
              <span>Adset ID: {source.source_adset_id ?? "Missing source_adset_id"}</span>
              <span>Source campaign: {source.source_campaign_id ?? "Missing source_campaign_id"}</span>
              {typeof source.daily_budget === "number" ? <span>Budget: ${source.daily_budget}/day</span> : null}
              {source.status !== undefined ? <span>Status: {String(source.status)}</span> : null}
              {source.audience ? <span>Audience: {source.audience}</span> : null}
            </div>
          </div>

          <RadioGroup value={mode} onValueChange={(value) => setMode(value as DestinationMode)} className="space-y-3">
            <div className="flex items-start gap-3">
              <RadioGroupItem value="original" id="dup-adset-original" />
              <div className="grid gap-1">
                <Label htmlFor="dup-adset-original" className="font-medium">Original campaign</Label>
                <p className="text-xs text-muted-foreground">Duplicate this adset into the same campaign.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <RadioGroupItem value="existing" id="dup-adset-existing" />
              <div className="grid flex-1 gap-2">
                <Label htmlFor="dup-adset-existing" className="font-medium">Existing campaigns</Label>
                <p className="text-xs text-muted-foreground">Duplicate this adset into one or more existing campaigns.</p>
                <div className="relative">
                  <SearchIcon className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search campaigns..."
                    value={search}
                    disabled={mode !== "existing"}
                    onChange={(event) => setSearch(event.target.value)}
                    className="pl-8"
                  />
                </div>
                {mode === "existing" ? (
                  <div className="max-h-44 overflow-auto rounded-md border">
                    {isLoading ? (
                      <div className="p-3 text-xs text-muted-foreground">Loading campaigns...</div>
                    ) : isError ? (
                      <div className="p-3 text-xs text-destructive">Cannot load campaigns.</div>
                    ) : filteredCampaigns.length === 0 ? (
                      <div className="p-3 text-xs text-muted-foreground">No campaign found.</div>
                    ) : (
                      filteredCampaigns.map((campaign) => {
                        const id = campaignId(campaign);
                        const checked = selectedIds.includes(id);
                        return (
                          <label
                            key={id}
                            className="flex cursor-pointer items-center gap-2 border-b px-3 py-2 text-xs last:border-b-0"
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => toggleCampaign(id)}
                              aria-label={campaign.campaignName}
                            />
                            <span className="min-w-0 flex-1 truncate">{campaignLabel(campaign)}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          </RadioGroup>

          <Separator />

          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="dup-adset-copies" className="text-sm font-medium">Number of copies</Label>
            <Input
              id="dup-adset-copies"
              type="number"
              min={1}
              max={10}
              value={copies}
              onChange={(event) => setCopies(clampDuplicateCopies(Number(event.target.value)))}
              className="w-24"
            />
          </div>
        </div>

        <DialogFooter className="mt-2 sm:justify-between">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button disabled={!canSubmit} onClick={handleDuplicate}>
            Duplicate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
