"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COMPOSER_OPTIMIZATION_GOALS, COMPOSER_STATUS } from "./composer-field-registry";
import {
  changeCount,
  isAdFieldChanged,
  isAdsetFieldChanged,
  isCampaignFieldChanged,
  toEditOperation,
  type EditAdFields,
  type EditAdsetFields,
  type EditCampaignFields,
  type EditComposerSeed,
  type EditComposerState,
} from "./edit-composer-state";
import type { CampaignManageStatus } from "../global-chat-contract";
import type { ComposerEditRequest } from "./composer-submit";

interface Props {
  seed: EditComposerSeed;
  audiences: Array<{ id: string; name: string }>;
  audiencesLoading?: boolean;
  submitting?: boolean;
  errorMessage?: string;
  onSubmit: (body: Omit<ComposerEditRequest, "session_id" | "intent">) => void;
  onCancel: () => void;
}

const NO_AUDIENCE_VALUE = "__none__";

export function EditComposerForm({
  seed,
  audiences,
  audiencesLoading,
  submitting,
  errorMessage,
  onSubmit,
  onCancel,
}: Props) {
  const [state, setState] = useState<EditComposerState>(seed.state);
  const adsetIds = seed.state.original.adsets.map((a) => a.id);
  const ads = seed.state.original.ads;
  const adIds = ads.map((a) => a.id);
  const adsByAdset = groupAdsByAdset(ads);
  const totalChanges = changeCount(state);
  const submitDisabled = totalChanges === 0 || Boolean(submitting);

  const updateCampaign = <K extends keyof EditCampaignFields>(field: K, value: EditCampaignFields[K]) => {
    setState((prev) => ({ ...prev, campaign: { ...prev.campaign, [field]: value } }));
  };

  const updateAdset = <K extends keyof EditAdsetFields>(
    adsetId: string,
    field: K,
    value: EditAdsetFields[K],
  ) => {
    setState((prev) => ({
      ...prev,
      adsets: { ...prev.adsets, [adsetId]: { ...prev.adsets[adsetId], [field]: value } },
    }));
  };

  const updateAd = <K extends keyof EditAdFields>(adId: string, field: K, value: EditAdFields[K]) => {
    setState((prev) => ({
      ...prev,
      ads: { ...prev.ads, [adId]: { ...prev.ads[adId], [field]: value } },
    }));
  };

  const handleSubmit = () => {
    if (submitDisabled) return;
    const op = toEditOperation(state, seed.campaignRef.campaign_platform_id);
    onSubmit({
      campaign_ref: seed.campaignRef,
      ...(op.campaign_patch ? { patch: op.campaign_patch } : {}),
      ...(op.adset_patches ? { adset_patches: op.adset_patches } : {}),
      ...(op.ad_patches ? { ad_patches: op.ad_patches } : {}),
    });
  };

  return (
    <div className="flex h-full flex-col">
      <header className="border-b px-3 py-2 shrink-0 space-y-0.5">
        <div className="text-[11px] font-semibold uppercase tracking-[0.15em]">Edit campaign</div>
        <div className="text-xs text-muted-foreground">{seed.intent.summary}</div>
      </header>

      <div className="flex-1 overflow-auto p-3 space-y-4">
        {errorMessage ? (
          <div className="rounded border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {errorMessage}
          </div>
        ) : null}

        <CampaignSection state={state} onChange={updateCampaign} />

        <section className="space-y-2">
          <SectionHeader
            label="Adsets"
            count={adsetIds.length}
            changes={countAdsetChanges(state)}
          />
          <div className="space-y-2">
            {seed.state.original.adsets.map((adset, idx) => (
              <AdsetCard
                key={adset.id}
                index={idx + 1}
                adset={adset}
                state={state}
                audiences={audiences}
                audiencesLoading={audiencesLoading}
                onChange={(field, value) => updateAdset(adset.id, field, value)}
              />
            ))}
          </div>
        </section>

        {adIds.length > 0 ? (
          <section className="space-y-2">
            <SectionHeader
              label="Ads"
              count={adIds.length}
              changes={countAdChanges(state)}
            />
            <div className="space-y-2">
              {seed.state.original.adsets.flatMap((adset, adsetIdx) => {
                const adsForAdset = adsByAdset.get(adset.id) ?? [];
                return adsForAdset.map((ad, adIdx) => (
                  <AdCard
                    key={ad.id}
                    label={`#${adsetIdx + 1}.${adIdx + 1}`}
                    ad={ad}
                    state={state}
                    onChange={(field, value) => updateAd(ad.id, field, value)}
                  />
                ));
              })}
            </div>
          </section>
        ) : null}
      </div>

      <footer className="border-t px-3 py-2 shrink-0 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="button" onClick={handleSubmit} disabled={submitDisabled}>
          {submitting
            ? "Submitting…"
            : totalChanges === 0
              ? "Submit edit"
              : `Submit edit (${totalChanges} change${totalChanges === 1 ? "" : "s"})`}
        </Button>
      </footer>
    </div>
  );
}

interface SectionHeaderProps {
  label: string;
  count: number;
  changes: number;
}

function SectionHeader({ label, count, changes }: SectionHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
        {label} · {count}
      </div>
      {changes > 0 ? (
        <span className="text-[10px] font-medium text-emerald-700">
          {changes} change{changes === 1 ? "" : "s"}
        </span>
      ) : null}
    </div>
  );
}

interface CampaignSectionProps {
  state: EditComposerState;
  onChange: <K extends keyof EditCampaignFields>(field: K, value: EditCampaignFields[K]) => void;
}

function CampaignSection({ state, onChange }: CampaignSectionProps) {
  const nameChanged = isCampaignFieldChanged(state, "name");
  const statusChanged = isCampaignFieldChanged(state, "status");
  const budgetChanged = isCampaignFieldChanged(state, "daily_budget");

  return (
    <section className="space-y-2">
      <div className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
        Campaign
        {(nameChanged || statusChanged || budgetChanged) && (
          <span className="ml-2 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" aria-label="changed" />
        )}
      </div>
      <div className="space-y-2 rounded border bg-card/40 p-2">
        <FieldRow label="Name" changed={nameChanged} oldValue={state.original.campaign.name}>
          <Input
            value={state.campaign.name}
            onChange={(e) => onChange("name", e.target.value)}
            className="font-mono text-xs"
            aria-label="Campaign name"
          />
        </FieldRow>
        <FieldRow label="Status" changed={statusChanged} oldValue={state.original.campaign.status}>
          <StatusSelect value={state.campaign.status} onChange={(v) => onChange("status", v)} />
        </FieldRow>
        {state.original.campaign.budget_mode === "ABO" ? (
          <div className="space-y-0.5">
            <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Daily $
            </div>
            <div className="rounded border border-dashed bg-muted/30 px-2 py-1.5 text-xs text-muted-foreground">
              <span className="font-mono text-foreground">${state.original.campaign.daily_budget}</span>
              <span className="ml-2 italic">ABO — edit per adset bên dưới</span>
            </div>
          </div>
        ) : (
          <FieldRow
            label="Daily $"
            changed={budgetChanged}
            oldValue={`$${state.original.campaign.daily_budget}`}
          >
            <Input
              type="number"
              min={0}
              step={1}
              value={state.campaign.daily_budget}
              onChange={(e) => onChange("daily_budget", Number(e.target.value))}
              className="text-xs"
              aria-label="Campaign daily budget"
            />
          </FieldRow>
        )}
      </div>
    </section>
  );
}

type Adset = EditComposerState["original"]["adsets"][number];
type Ad = NonNullable<EditComposerState["original"]["ads"]>[number];

interface AdsetCardProps {
  index: number;
  adset: Adset;
  state: EditComposerState;
  audiences: Array<{ id: string; name: string }>;
  audiencesLoading?: boolean;
  onChange: <K extends keyof EditAdsetFields>(field: K, value: EditAdsetFields[K]) => void;
}

function AdsetCard({ index, adset, state, audiences, audiencesLoading, onChange }: AdsetCardProps) {
  const cur = state.adsets[adset.id];
  if (!cur) return null;
  const statusChanged = isAdsetFieldChanged(state, adset.id, "status");
  const budgetChanged = isAdsetFieldChanged(state, adset.id, "daily_budget");
  const goalChanged = isAdsetFieldChanged(state, adset.id, "optimization_goal");
  const audChanged = isAdsetFieldChanged(state, adset.id, "saved_audience_id");
  const rowChanged = statusChanged || budgetChanged || goalChanged || audChanged;

  return (
    <div className="space-y-1.5 rounded border bg-card/40 p-2">
      <div className="flex items-baseline gap-2">
        <span className="text-[10px] font-semibold text-emerald-700">#{index}</span>
        <span className="min-w-0 flex-1 truncate text-xs font-medium">{adset.name}</span>
        {rowChanged ? (
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-label="changed" />
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <FieldRow label="Status" changed={statusChanged} oldValue={adset.status} compact>
          <StatusSelect value={cur.status} onChange={(v) => onChange("status", v)} />
        </FieldRow>
        <FieldRow label="Daily $" changed={budgetChanged} oldValue={`$${adset.daily_budget}`} compact>
          <Input
            type="number"
            min={0}
            step={1}
            value={cur.daily_budget}
            onChange={(e) => onChange("daily_budget", Number(e.target.value))}
            className="h-8 text-xs"
            aria-label={`Adset ${index} daily budget`}
          />
        </FieldRow>
        <FieldRow label="Goal" changed={goalChanged} oldValue={adset.optimization_goal} compact>
          <Select value={cur.optimization_goal} onValueChange={(v) => onChange("optimization_goal", v)}>
            <SelectTrigger className="h-8 text-xs" aria-label={`Adset ${index} optimization goal`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COMPOSER_OPTIMIZATION_GOALS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="text-xs">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldRow>
        <FieldRow
          label="Audience"
          changed={audChanged}
          oldValue={resolveAudienceLabel(adset.saved_audience_id ?? null, audiences)}
          compact
        >
          <Select
            value={cur.saved_audience_id ?? NO_AUDIENCE_VALUE}
            onValueChange={(v) =>
              onChange("saved_audience_id", v === NO_AUDIENCE_VALUE ? null : v)
            }
            disabled={audiencesLoading}
          >
            <SelectTrigger className="h-8 text-xs" aria-label={`Adset ${index} audience`}>
              <SelectValue placeholder={audiencesLoading ? "Loading…" : "(no audience)"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_AUDIENCE_VALUE} className="text-xs italic text-muted-foreground">
                (no audience)
              </SelectItem>
              {audiences.map((a) => (
                <SelectItem key={a.id} value={a.id} className="text-xs">
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldRow>
      </div>
    </div>
  );
}

interface AdCardProps {
  label: string;
  ad: Ad;
  state: EditComposerState;
  onChange: <K extends keyof EditAdFields>(field: K, value: EditAdFields[K]) => void;
}

function AdCard({ label, ad, state, onChange }: AdCardProps) {
  const cur = state.ads[ad.id];
  if (!cur) return null;
  const statusChanged = isAdFieldChanged(state, ad.id, "status");
  const creativeChanged = isAdFieldChanged(state, ad.id, "creative_ref");
  const rowChanged = statusChanged || creativeChanged;

  return (
    <div className="space-y-1.5 rounded border bg-card/40 p-2">
      <div className="flex items-baseline gap-2">
        <span className="text-[10px] font-semibold text-indigo-700">{label}</span>
        <span className="min-w-0 flex-1 truncate text-xs font-medium">{ad.name}</span>
        {rowChanged ? (
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-label="changed" />
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <FieldRow label="Status" changed={statusChanged} oldValue={ad.status} compact>
          <StatusSelect value={cur.status} onChange={(v) => onChange("status", v)} />
        </FieldRow>
        <FieldRow
          label="Creative"
          changed={creativeChanged}
          oldValue={ad.creative_ref?.code ?? "(none)"}
          compact
        >
          <Input
            value={cur.creative_ref}
            onChange={(e) => onChange("creative_ref", e.target.value)}
            className="h-8 font-mono text-xs"
            placeholder="asset_xxx"
            aria-label={`Ad ${label} creative ref`}
          />
        </FieldRow>
      </div>
    </div>
  );
}

interface FieldRowProps {
  label: string;
  changed: boolean;
  oldValue: string | number | null;
  compact?: boolean;
  children: React.ReactNode;
}

function FieldRow({ label, changed, oldValue, compact, children }: FieldRowProps) {
  return (
    <div className={compact ? "space-y-0.5" : "space-y-1"}>
      <Label className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {label}
        {changed && <span className="ml-1 text-emerald-700">●</span>}
      </Label>
      {children}
      {changed && oldValue !== null && oldValue !== undefined && oldValue !== "" ? (
        <p className="text-[10px] italic text-muted-foreground/70">
          was: <span className="font-mono not-italic text-muted-foreground/60 line-through">{String(oldValue)}</span>
        </p>
      ) : null}
    </div>
  );
}

interface StatusSelectProps {
  value: CampaignManageStatus;
  onChange: (value: CampaignManageStatus) => void;
}

function StatusSelect({ value, onChange }: StatusSelectProps) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as CampaignManageStatus)}>
      <SelectTrigger className="h-8 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {COMPOSER_STATUS.map((s) => (
          <SelectItem key={s} value={s} className="text-xs">
            {s}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function groupAdsByAdset(ads: Ad[]): Map<string, Ad[]> {
  const map = new Map<string, Ad[]>();
  for (const ad of ads) {
    const list = map.get(ad.adset_id) ?? [];
    list.push(ad);
    map.set(ad.adset_id, list);
  }
  return map;
}

function resolveAudienceLabel(
  id: string | null,
  audiences: Array<{ id: string; name: string }>,
): string {
  if (!id) return "(no audience)";
  return audiences.find((a) => a.id === id)?.name ?? id;
}

function countAdsetChanges(state: EditComposerState): number {
  return state.original.adsets.filter((a) =>
    (["status", "daily_budget", "optimization_goal", "saved_audience_id"] as const).some(
      (f) => isAdsetFieldChanged(state, a.id, f),
    ),
  ).length;
}

function countAdChanges(state: EditComposerState): number {
  return state.original.ads.filter((a) =>
    (["status", "creative_ref"] as const).some((f) => isAdFieldChanged(state, a.id, f)),
  ).length;
}
