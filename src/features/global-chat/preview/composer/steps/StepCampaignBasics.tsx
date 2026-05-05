"use client";

import { useMemo } from "react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { COMPOSER_OPTIMIZATION_GOALS } from "../../composer-field-registry";
import type { ComposerAction, ComposerState } from "../composer-state";

interface Props {
  state: ComposerState;
  dispatch: (action: ComposerAction) => void;
  games: Array<{ id: string; name: string }>;
  countries: Array<{ code: string; name: string }>;
  apps: Array<{ code: string; name: string; platform?: string; haveEvent?: number }>;
  pages: Array<{ code: string; name: string }>;
}

export function StepCampaignBasics({ state, dispatch, games, countries, apps, pages }: Props) {
  // Non-MAI goals require event tracking — same rule as legacy
  // campaign-creator/update-campaign.tsx (line 811).
  const requiresEvents = state.optimization_goal !== "APP_INSTALLS";
  const visibleApps = useMemo(
    () => (requiresEvents ? apps.filter((a) => a.haveEvent === 1) : apps),
    [apps, requiresEvents],
  );
  const appStillVisible = visibleApps.some((a) => a.code === state.app_code);
  const effectiveAppCode = appStillVisible ? state.app_code : "";

  return (
    <div className="space-y-2 text-xs">
      <div>
        <Label htmlFor="composer-game">Game</Label>
        <select
          id="composer-game"
          value={state.game_id}
          onChange={(e) => dispatch({ type: "set_field", field: "game_id", value: e.target.value })}
          className="w-full h-8 rounded-md border px-2 text-sm"
        >
          <option value="">Select game…</option>
          {games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </div>

      <div>
        <Label htmlFor="composer-market">Market</Label>
        <select
          id="composer-market"
          value={state.market}
          onChange={(e) => dispatch({ type: "set_field", field: "market", value: e.target.value })}
          className="w-full h-8 rounded-md border px-2 text-sm"
        >
          <option value="">Select market…</option>
          {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
      </div>

      <div>
        <Label htmlFor="composer-app">App *</Label>
        <select
          id="composer-app"
          value={effectiveAppCode}
          onChange={(e) => dispatch({ type: "set_field", field: "app_code", value: e.target.value })}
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
        <Label htmlFor="composer-page">Page *</Label>
        <select
          id="composer-page"
          value={state.page_code}
          onChange={(e) => dispatch({ type: "set_field", field: "page_code", value: e.target.value })}
          disabled={pages.length === 0}
          className="w-full h-8 rounded-md border px-2 text-sm disabled:opacity-50"
        >
          <option value="">
            {pages.length === 0 ? "No pages available in this workspace" : "Select page…"}
          </option>
          {pages.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
        </select>
      </div>

      <div>
        <Label htmlFor="composer-goal">Optimization goal</Label>
        <select
          id="composer-goal"
          value={state.optimization_goal}
          onChange={(e) =>
            dispatch({ type: "set_field", field: "optimization_goal", value: e.target.value })
          }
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
