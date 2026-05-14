"use client";

import {
  AdAccountChip,
  CampaignChip,
  GameChip,
  WorkspaceChip,
} from "./ScopeChipPopovers";

/**
 * Composer scope strip — four chip-only popover editors arranged in the
 * data hierarchy: workspace → game → ad-account → campaign. Each chip
 * owns its own state + autocomplete (see ScopeChipPopovers). Workspace
 * is the source-of-truth chip driving useV2Scope.setScope; the rest
 * read derived options from useV2Scope.
 */
export function ScopeChips() {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <WorkspaceChip />
      <GameChip />
      <AdAccountChip />
      <CampaignChip />
    </div>
  );
}
