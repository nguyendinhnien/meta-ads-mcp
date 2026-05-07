"use client";

import type { ComposerState } from "../composer-state";

interface Props {
  state: ComposerState;
  // Catalog lookups so the summary shows human-readable labels instead of
  // raw codes/ids.
  games: Array<{ id: string; name: string }>;
  countries: Array<{ code: string; name: string }>;
  apps: Array<{ code: string; name: string; platform?: string }>;
  pages: Array<{ code: string; name: string }>;
  audiences: Array<{ id: string; name: string }>;
}

export function StepReview({ state, games, countries, apps, pages, audiences }: Props) {
  const M = state.daily_budgets.length;
  const P = state.saved_audience_ids.length;
  const slotsTotal = M * P;
  const totalDailyBudget = state.daily_budgets.reduce((sum, b) => sum + b, 0) * P;

  const adCount = state.share_creatives_across_slots
    ? slotsTotal * state.shared_asset_codes.length
    : Object.values(state.asset_codes_by_slot).reduce(
        (sum, codes) => sum + codes.length,
        0,
      );

  const gameLabel = games.find((g) => g.id === state.game_id)?.name ?? state.game_id ?? "—";
  const marketLabel = state.markets.length > 0
    ? state.markets
        .map((code) => countries.find((c) => c.code === code)?.name ?? code)
        .join(", ")
    : "—";
  const appLabel = apps.find((a) => a.code === state.app_code)?.name ?? state.app_code ?? "—";
  const pageLabel = pages.find((p) => p.code === state.page_code)?.name ?? state.page_code ?? "—";

  return (
    <div className="space-y-2 text-xs">
      <SummaryRow label="Game" value={gameLabel} />
      <SummaryRow label="Market" value={marketLabel} />
      <SummaryRow label="Platform" value={state.platform || "—"} />
      <SummaryRow label="App" value={appLabel} />
      <SummaryRow label="Page" value={pageLabel} />
      <SummaryRow label="Optimization goal" value={state.optimization_goal} />
      <SummaryRow label="Status" value={state.status} />

      <div className="my-2 border-t" />

      <SummaryRow label="Mode" value={modeLabel(state.axis_mode)} />
      <SummaryRow label="Restructure" value={restructureLabel(state.restructure_mode)} />
      <SummaryRow label="Adsets" value={`${slotsTotal} (${M} budget × ${P} audience)`} />
      <SummaryRow label="Total daily budget" value={`$${totalDailyBudget}`} />
      <SummaryRow label="Ads" value={`${adCount}`} />

      <div className="my-2 border-t" />

      <div className="text-[11px] text-muted-foreground">Audiences:</div>
      <ul className="ml-2 list-disc space-y-0.5 text-[11px]">
        {state.saved_audience_ids.map((id, i) => (
          <li key={i}>{audiences.find((a) => a.id === id)?.name ?? id}</li>
        ))}
      </ul>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className="w-32 shrink-0 text-muted-foreground">{label}</span>
      <span className="flex-1 font-medium">{value}</span>
    </div>
  );
}

function modeLabel(mode: ComposerState["axis_mode"]): string {
  switch (mode) {
    case "vary_audience": return "Vary audience";
    case "vary_budget": return "Vary budget";
    case "matrix": return "Matrix";
  }
}

function restructureLabel(mode: ComposerState["restructure_mode"]): string {
  switch (mode) {
    case "A": return "Split by Adset";
    case "B": return "Split by Ad Group";
    default: return "Default";
  }
}
