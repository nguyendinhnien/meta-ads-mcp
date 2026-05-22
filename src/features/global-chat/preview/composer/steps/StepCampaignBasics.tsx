"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckIcon, ChevronsUpDownIcon, XIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { COMPOSER_OPTIMIZATION_GOALS } from "../../composer-field-registry";
import type { ComposerAction, ComposerState } from "../composer-state";

interface Props {
  state: ComposerState;
  dispatch: (action: ComposerAction) => void;
  games: Array<{ id: string; name: string }>;
  countries: Array<{ code: string; name: string }>;
  apps: Array<{ code: string; name: string; platform?: string; haveEvent?: number }>;
  pages: Array<{ code: string; name: string }>;
  // Cross-workspace pickers (Sprint 6 W3). Optional — when omitted, the
  // pickers don't render and the form falls back to the legacy single-
  // workspace flow driven by the parent's session scope.
  workspaces?: Array<{ workspaceCode: string; name: string }>;
  adAccounts?: Array<{ id: string; name: string }>;
}

export function StepCampaignBasics({
  state, dispatch, games, countries, apps, pages,
  workspaces, adAccounts,
}: Props) {
  const [openMarketsSelect, setOpenMarketsSelect] = useState(false);
  const normalizedCountries = useMemo(
    () => countries
      .map((country) => ({
        code: String(country?.code ?? "").trim(),
        name: String(country?.name ?? "").trim(),
      }))
      .filter((country) => Boolean(country.code) && Boolean(country.name)),
    [countries],
  );
  // Non-MAI goals require event tracking — same rule as legacy
  // campaign-creator/update-campaign.tsx (line 811).
  const requiresEvents = state.optimization_goal !== "APP_INSTALLS";
  const selectedCountries = useMemo(
    () => state.markets
      .map((code) => normalizedCountries.find((country) => country.code === code))
      .filter((country): country is { code: string; name: string } => Boolean(country)),
    [normalizedCountries, state.markets],
  );
  const sortedCountries = useMemo(
    () => [...normalizedCountries].sort((a, b) => {
      const aSelected = state.markets.includes(a.code);
      const bSelected = state.markets.includes(b.code);
      if (aSelected !== bSelected) return aSelected ? -1 : 1;
      return a.name.localeCompare(b.name);
    }),
    [normalizedCountries, state.markets],
  );
  const platformOptions = useMemo(() => {
    const seen = new Set<string>();
    for (const app of apps) {
      const platform = normalizePlatform(app.platform);
      if (platform) seen.add(platform);
    }
    return Array.from(seen).sort(platformSort);
  }, [apps]);
  const appsForPlatform = useMemo(
    () => state.platform
      ? apps.filter((a) => normalizePlatform(a.platform) === state.platform)
      : [],
    [apps, state.platform],
  );
  const visibleApps = useMemo(
    () => (requiresEvents ? appsForPlatform.filter((a) => a.haveEvent === 1) : appsForPlatform),
    [appsForPlatform, requiresEvents],
  );
  const appStillVisible = visibleApps.some((a) => a.code === state.app_code);
  const effectiveAppCode = appStillVisible ? state.app_code : "";
  const pageStillVisible = pages.some((page) => page.code === state.page_code);
  const effectivePageCode = pageStillVisible ? state.page_code : "";
  // Track when an agent prefilled code (app/page) survived seedFromSpec but
  // turned out to be inaccessible once the catalog finished loading. We
  // record the flag BEFORE the clearing dispatch so the warning persists
  // after state.app_code has been reset to "".
  const [appPrefillMismatched, setAppPrefillMismatched] = useState(false);
  const [pagePrefillMismatched, setPagePrefillMismatched] = useState(false);
  useEffect(() => {
    if (state.app_code && state.platform && apps.length > 0 && !appStillVisible) {
      setAppPrefillMismatched(true);
      dispatch({ type: "set_field", field: "app_code", value: "" });
    }
  }, [appStillVisible, apps.length, dispatch, state.app_code, state.platform]);
  useEffect(() => {
    if (appStillVisible && state.app_code) setAppPrefillMismatched(false);
  }, [appStillVisible, state.app_code]);
  useEffect(() => {
    if (state.page_code && pages.length > 0 && !pageStillVisible) {
      setPagePrefillMismatched(true);
      dispatch({ type: "set_field", field: "page_code", value: "" });
    }
  }, [dispatch, pageStillVisible, pages.length, state.page_code]);
  useEffect(() => {
    if (pageStillVisible && state.page_code) setPagePrefillMismatched(false);
  }, [pageStillVisible, state.page_code]);
  const handlePlatformChange = (platform: string) => {
    dispatch({ type: "set_field", field: "platform", value: platform });
    if (state.app_code) {
      dispatch({ type: "set_field", field: "app_code", value: "" });
    }
  };
  const handleOptimizationGoalChange = (goal: string) => {
    dispatch({ type: "set_field", field: "optimization_goal", value: goal });
    const selectedApp = apps.find((a) => a.code === state.app_code);
    if (goal !== "APP_INSTALLS" && selectedApp?.haveEvent !== 1) {
      dispatch({ type: "set_field", field: "app_code", value: "" });
    }
  };
  const handleWorkspaceChange = (workspaceCode: string) => {
    dispatch({ type: "set_field", field: "workspace_code", value: workspaceCode });
    if (workspaceCode !== state.workspace_code && state.ad_account_id) {
      // Ad account ownership is workspace-scoped; drop stale selection so
      // submit scope can't accidentally keep the previous workspace account.
      dispatch({ type: "set_field", field: "ad_account_id", value: "" });
    }
  };

  const showWorkspacePicker = Array.isArray(workspaces) && workspaces.length > 0;
  const showAdAccountPicker = Array.isArray(adAccounts);

  return (
    <div className="space-y-2 text-xs">
      {showWorkspacePicker ? (
        <div>
          <Label htmlFor="composer-workspace">Workspace *</Label>
          <select
            id="composer-workspace"
            value={state.workspace_code}
            onChange={(e) => handleWorkspaceChange(e.target.value)}
            className="w-full h-8 rounded-md border px-2 text-sm"
          >
            <option value="">Select workspace…</option>
            {workspaces!.map((w) => (
              <option key={String(w.workspaceCode)} value={String(w.workspaceCode)}>
                {w.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {showAdAccountPicker ? (
        <div>
          <Label htmlFor="composer-adaccount">Ad Account *</Label>
          <select
            id="composer-adaccount"
            value={state.ad_account_id}
            onChange={(e) =>
              dispatch({ type: "set_field", field: "ad_account_id", value: e.target.value })
            }
            disabled={!state.workspace_code || (adAccounts?.length ?? 0) === 0}
            className="w-full h-8 rounded-md border px-2 text-sm disabled:opacity-50"
          >
            <option value="">
              {!state.workspace_code
                ? "Select workspace first"
                : (adAccounts?.length ?? 0) === 0
                  ? "No FB ad account available"
                  : "Select ad account…"}
            </option>
            {(adAccounts ?? []).map((a) => (
              <option key={String(a.id)} value={String(a.id)}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div>
        <Label htmlFor="composer-game">Game</Label>
        <select
          id="composer-game"
          value={state.game_id}
          onChange={(e) => dispatch({ type: "set_field", field: "game_id", value: e.target.value })}
          className="w-full h-8 rounded-md border px-2 text-sm"
        >
          <option value="">Select game…</option>
          {games.map((g) => (
            <option key={String(g.id)} value={String(g.id)}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <Label htmlFor="composer-market">Market</Label>
        <Popover open={openMarketsSelect} onOpenChange={setOpenMarketsSelect}>
          <PopoverTrigger asChild>
            <Button
              id="composer-market"
              type="button"
              variant="outline"
              role="combobox"
              aria-label="Market"
              aria-expanded={openMarketsSelect}
              className="h-8 w-full justify-between px-2 text-left text-sm font-normal"
            >
              <span className="min-w-0 truncate">
                {state.markets.length > 0 ? `${state.markets.length} selected` : "Select markets..."}
              </span>
              <ChevronsUpDownIcon className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent onOpenAutoFocus={(e) => e.preventDefault()} className="w-[320px] p-0" align="start">
            <Command>
              <CommandInput placeholder="Search country..." />
              <CommandList>
                <CommandEmpty>No country found.</CommandEmpty>
                <CommandGroup>
                  {sortedCountries.map((country) => {
                    const selected = state.markets.includes(country.code);
                    return (
                      <CommandItem
                        key={country.code}
                        value={`${country.name} ${country.code}`}
                        onSelect={() => dispatch({ type: "toggle_market", code: country.code })}
                      >
                        <CheckIcon className={cn("h-3.5 w-3.5", selected ? "opacity-100" : "opacity-0")} />
                        <span>{country.name}</span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              </CommandList>
            </Command>
            <div className="border-t p-2">
              <Button
                type="button"
                size="sm"
                className="w-full"
                onClick={() => setOpenMarketsSelect(false)}
              >
                Xong{state.markets.length > 0 ? ` (${state.markets.length})` : ""}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
        {selectedCountries.length > 0 ? (
          <div className="mt-1 flex max-h-16 min-h-7 flex-wrap gap-1 overflow-y-auto">
            {selectedCountries.map((country) => (
              <Badge key={country.code} variant="secondary" className="max-w-full gap-1 text-[11px] font-normal">
                <span className="truncate">
                  {country.name.length > 20
                    ? `${country.name.slice(0, 10)}...${country.name.slice(-10)}`
                    : country.name}
                </span>
                <button
                  type="button"
                  className="rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  onClick={() => dispatch({ type: "remove_market", code: country.code })}
                  aria-label={`Remove ${country.name}`}
                >
                  <XIcon className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        ) : null}
      </div>

      <div>
        <Label htmlFor="composer-platform">Platform *</Label>
        <select
          id="composer-platform"
          value={state.platform}
          onChange={(e) => handlePlatformChange(e.target.value)}
          disabled={platformOptions.length === 0}
          className="w-full h-8 rounded-md border px-2 text-sm disabled:opacity-50"
        >
          <option value="">
            {platformOptions.length === 0 ? "No platforms available" : "Select platform…"}
          </option>
          {platformOptions.map((platform) => (
            <option key={platform} value={platform}>{platform}</option>
          ))}
        </select>
      </div>

      <div>
        <Label htmlFor="composer-app">App *</Label>
        <select
          id="composer-app"
          value={effectiveAppCode}
          onChange={(e) => dispatch({ type: "set_field", field: "app_code", value: e.target.value })}
          disabled={!state.platform || visibleApps.length === 0}
          className="w-full h-8 rounded-md border px-2 text-sm disabled:opacity-50"
        >
          <option value="">
            {!state.platform
              ? "Select platform first"
              : apps.length === 0
              ? "No apps available in this workspace"
              : visibleApps.length === 0 && requiresEvents
                ? "No apps with event tracking for this goal"
                : visibleApps.length === 0
                  ? "No apps available for this platform"
                : "Select app…"}
          </option>
          {visibleApps.map((a) => (
            <option key={a.code} value={a.code}>
              {a.platform ? `${a.name} (${a.platform})` : a.name}
            </option>
          ))}
        </select>
        {appPrefillMismatched ? (
          <p role="alert" className="mt-1 text-[11px] text-destructive">
            Agent đề xuất app này nhưng workspace của bạn không có quyền truy cập. Vui lòng chọn app khác.
          </p>
        ) : null}
      </div>

      <div>
        <Label htmlFor="composer-page">Page *</Label>
        <select
          id="composer-page"
          value={effectivePageCode}
          onChange={(e) => dispatch({ type: "set_field", field: "page_code", value: e.target.value })}
          disabled={pages.length === 0}
          className="w-full h-8 rounded-md border px-2 text-sm disabled:opacity-50"
        >
          <option value="">
            {pages.length === 0 ? "No pages available in this workspace" : "Select page…"}
          </option>
          {pages.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
        </select>
        {pagePrefillMismatched ? (
          <p role="alert" className="mt-1 text-[11px] text-destructive">
            Fanpage được agent đề xuất không khả dụng. Chọn fanpage khác.
          </p>
        ) : null}
      </div>

      <div>
        <Label htmlFor="composer-goal">Optimization goal</Label>
        <select
          id="composer-goal"
          value={state.optimization_goal}
          onChange={(e) => handleOptimizationGoalChange(e.target.value)}
          className="w-full h-8 rounded-md border px-2 text-sm"
        >
          {COMPOSER_OPTIMIZATION_GOALS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <Switch
          checked={state.status === "ACTIVE"}
          onCheckedChange={(active) =>
            dispatch({ type: "set_field", field: "status", value: active ? "ACTIVE" : "PAUSED" })
          }
        />
        <span className="text-sm font-medium">{state.status}</span>
      </div>
    </div>
  );
}

function normalizePlatform(platform: string | undefined): string {
  const raw = (platform ?? "").trim();
  const lower = raw.toLowerCase();
  if (lower === "ios") return "iOS";
  if (lower === "android") return "Android";
  return raw;
}

function platformSort(a: string, b: string): number {
  const order = new Map([
    ["iOS", 0],
    ["Android", 1],
  ]);
  return (order.get(a) ?? 99) - (order.get(b) ?? 99) || a.localeCompare(b);
}
