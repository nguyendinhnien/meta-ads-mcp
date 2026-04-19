"use client";

import { useMemo, useState } from "react";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { validSavedAudiences } from "@/lib/utils";
import {
  COMPOSER_FIXED_OBJECTIVE,
  COMPOSER_OPTIMIZATION_GOALS,
  COMPOSER_DEFAULT,
} from "./composer-field-registry";
import type { AssetConfig } from "@/lib/types";
import { AssetPickerField } from "./shared/AssetPickerField";

interface Props {
  games: Array<{ id: string; name: string }>;
  countries: Array<{ code: string; name: string }>;
  // `haveEvent` (1/0) lets the form hide apps that don't support the
  // selected non-MAI optimization goal — same rule as legacy
  // campaign-creator/update-campaign.tsx.
  apps: Array<{ code: string; name: string; platform?: string; haveEvent?: number }>;
  pages: Array<{ code: string; name: string }>;
  // `active` + `targeting` required so the form can filter by selected
  // market via validSavedAudiences — same rule the clarification widget
  // applies for options_source=audiences.
  audiences: Array<{ id: string; name: string; active?: boolean; targeting?: unknown }>;
  submitting?: boolean;
  audiencesLoading?: boolean;
  onSubmit: (spec: ComposerSpec) => void;
  onCancel: () => void;
}

export type ComposerSpec = {
  game_id: string;
  country_codes: string[];
  objective: string;
  optimization_goal: string;
  adset_daily_budgets: number[];
  // Present + non-empty → CBO mode (campaigns × campaign_daily_budgets
  // fan-out). null / undefined / empty → ABO mode. A2 composer UI only
  // emits ABO; CBO picker lands with future multi-budget UX.
  campaign_daily_budgets?: number[] | null;
  saved_audience_ids: string[];
  creative_pack_ids: string[];
  status: "ACTIVE" | "PAUSED";
  app_code: string;
  page_code: string;
};

export function ComposerForm({
  games, countries, apps, pages, audiences,
  submitting, audiencesLoading,
  onSubmit, onCancel,
}: Props) {
  const [game, setGame] = useState("");
  const [market, setMarket] = useState("");
  const [appCode, setAppCode] = useState("");
  const [pageCode, setPageCode] = useState("");
  const [optimizationGoal, setOptimizationGoal] = useState<string>(COMPOSER_DEFAULT.optimization_goal);
  const [dailyBudget, setDailyBudget] = useState<number>(COMPOSER_DEFAULT.daily_budget);
  const [audienceId, setAudienceId] = useState("");
  const [selectedAssets, setSelectedAssets] = useState<AssetConfig[]>([]);
  const [active, setActive] = useState(true);

  // Filter audiences by the selected market — same rule as the clarification
  // widget (ChoiceWidgetBody's audiences branch). active:undefined is
  // tolerated (BE doesn't always send the flag); only active:false removes
  // the entry. When no market is picked yet we keep everything so the
  // dropdown isn't empty on mount.
  const visibleAudiences = useMemo(() => {
    const activeOnly = audiences.filter((a) => a.active !== false);
    if (!market) return activeOnly;
    const dataConfig = { countries: [{ code: market }] };
    // Force active:true into the helper so it only decides via targeting
    // vs the selected country (its own active check rejects undefined).
    return activeOnly.filter((a) => validSavedAudiences({ ...a, active: true }, dataConfig).valid);
  }, [audiences, market]);

  // If the user picks a market that invalidates the currently-picked audience,
  // clear the pick so stale ids don't submit through to BE.
  const audienceStillVisible = visibleAudiences.some((a) => a.id === audienceId);
  const effectiveAudienceId = audienceStillVisible ? audienceId : "";

  // Non-MAI goals (AEO / VEO / anything !== APP_INSTALLS) need event
  // tracking. Drop apps whose haveEvent=0 from the picker — same rule as
  // legacy campaign-creator/update-campaign.tsx (line 811). Effective
  // appCode clears if the currently-picked app becomes invalid after
  // a goal change, so BE never sees a stale value.
  const requiresEvents = optimizationGoal !== "APP_INSTALLS";
  const visibleApps = useMemo(() => {
    if (!requiresEvents) return apps;
    return apps.filter((a) => a.haveEvent === 1);
  }, [apps, requiresEvents]);
  const appStillVisible = visibleApps.some((a) => a.code === appCode);
  const effectiveAppCode = appStillVisible ? appCode : "";

  const canSubmit = Boolean(
    game && market && effectiveAppCode && pageCode && effectiveAudienceId && selectedAssets.length > 0 && dailyBudget > 0,
  );

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({
      game_id: game,
      country_codes: [market],
      objective: COMPOSER_FIXED_OBJECTIVE,
      optimization_goal: optimizationGoal,
      adset_daily_budgets: [dailyBudget],
      saved_audience_ids: [effectiveAudienceId],
      creative_pack_ids: selectedAssets.map((a) => a.assetCode),
      status: active ? "ACTIVE" : "PAUSED",
      app_code: effectiveAppCode,
      page_code: pageCode,
    });
  };

  return (
    <div className="p-4 space-y-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Create campaign</div>

      <div className="space-y-2 text-xs">
        <div>
          <Label htmlFor="game">Game</Label>
          <select id="game" value={game} onChange={(e) => setGame(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            <option value="">Select game…</option>
            {games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="market">Market</Label>
          <select id="market" value={market} onChange={(e) => setMarket(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            <option value="">Select market…</option>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="app-code">App *</Label>
          <select
            id="app-code"
            value={effectiveAppCode}
            onChange={(e) => setAppCode(e.target.value)}
            disabled={visibleApps.length === 0}
            className="w-full h-8 rounded-md border px-2 text-sm disabled:opacity-50"
          >
            <option value="">
              {apps.length === 0
                ? "No apps available in this workspace"
                : visibleApps.length === 0 && requiresEvents
                  ? "No apps with event tracking for this goal"
                  : "Select app…"}
            </option>
            {visibleApps.map((a) => (
              <option key={a.code} value={a.code}>
                {a.platform ? `${a.name} (${a.platform})` : a.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="page-code">Page *</Label>
          <select
            id="page-code"
            value={pageCode}
            onChange={(e) => setPageCode(e.target.value)}
            disabled={pages.length === 0}
            className="w-full h-8 rounded-md border px-2 text-sm disabled:opacity-50"
          >
            <option value="">
              {pages.length === 0 ? "No pages available in this workspace" : "Select page…"}
            </option>
            {pages.map((p) => (
              <option key={p.code} value={p.code}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="optimization-goal">Optimization goal</Label>
          <select id="optimization-goal" value={optimizationGoal} onChange={(e) => setOptimizationGoal(e.target.value)} className="w-full h-8 rounded-md border px-2 text-sm">
            {COMPOSER_OPTIMIZATION_GOALS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="daily-budget">Daily budget ($)</Label>
          <Input
            id="daily-budget"
            type="number"
            min={1}
            value={dailyBudget}
            onChange={(e) => setDailyBudget(Number(e.target.value))}
            className="h-8 text-sm"
          />
        </div>
        <div>
          <Label htmlFor="saved-audience" className="flex items-center gap-1">
            <span>Saved audience</span>
            {audiencesLoading ? <Loader2Icon className="h-3 w-3 animate-spin text-muted-foreground" /> : null}
          </Label>
          <select
            id="saved-audience"
            value={effectiveAudienceId}
            onChange={(e) => setAudienceId(e.target.value)}
            className="w-full h-8 rounded-md border px-2 text-sm"
          >
            <option value="">
              {audiencesLoading && !audiences.length
                ? "Loading audiences…"
                : visibleAudiences.length === 0 && market
                  ? `No audience matches ${market}`
                  : "Select audience…"}
            </option>
            {visibleAudiences.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div>
          <Label className="flex items-center gap-1">
            <span>Creatives</span>
          </Label>
          <AssetPickerField
            value={selectedAssets}
            onChange={setSelectedAssets}
            disabled={submitting}
          />
        </div>
        <div className="flex items-center gap-2 pt-1">
          <Switch checked={active} onCheckedChange={setActive} />
          <span className="text-sm font-medium">{active ? "ACTIVE" : "PAUSED"}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel} disabled={submitting}>Cancel</Button>
        <Button onClick={handleSubmit} disabled={!canSubmit || submitting} className="flex-1">
          {submitting ? (
            <><Loader2Icon className="h-4 w-4 mr-2 animate-spin" />Building preview…</>
          ) : (
            "Build preview"
          )}
        </Button>
      </div>
    </div>
  );
}
