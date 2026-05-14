"use client";

import {
  AdAccountChip,
  CampaignChip,
  GameChip,
  WorkspaceChip,
} from "./ScopeChipPopovers";

interface Props {
  hasActiveSession?: boolean;
  onSessionReset?: () => void;
}

/**
 * Composer scope strip — four chip-only popover editors arranged in the
 * data hierarchy: workspace → game → ad-account → campaign. WorkspaceChip
 * is the source-of-truth chip driving useV2Scope.setScope; the rest read
 * derived options from useV2Scope. Cascade-clear of stale agentScope
 * fields lives in this component (see Task 4).
 */
export function ScopeChips({ hasActiveSession, onSessionReset }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <WorkspaceChip hasActiveSession={hasActiveSession} onSessionReset={onSessionReset} />
      <GameChip />
      <AdAccountChip />
      <CampaignChip />
    </div>
  );
}
