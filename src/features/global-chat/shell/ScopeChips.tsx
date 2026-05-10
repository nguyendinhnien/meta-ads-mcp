"use client";

import { AdAccountChip, CampaignChip, GameChip } from "./ScopeChipPopovers";

/**
 * Composer scope strip — three chip-only popover editors. No drawer, no
 * aggregated picker. Each chip owns its own state + autocomplete (see
 * ScopeChipPopovers). Workspace chip is intentionally not rendered: the
 * active workspace is taken from keys-provider and shipped on the body
 * automatically (team-wide / cross-workspace usage).
 */
export function ScopeChips() {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <GameChip />
      <AdAccountChip />
      <CampaignChip />
    </div>
  );
}
