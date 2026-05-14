"use client";

import { useEffect, useRef } from "react";

import { useV2Scope } from "@/features/v2-scope/use-v2-scope";

import { useAgentScope } from "../lib/use-agent-scope";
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
 * derived options from useV2Scope. This component also owns the cascade
 * bridge: when V2 workspace changes, the dependent agentScope fields
 * (gameSlug, adAccountIds, campaignIds) are cleared so chip UI cannot
 * leak stale state from the previous workspace.
 */
export function ScopeChips({ hasActiveSession, onSessionReset }: Props) {
  const { selectedWorkspaceCode } = useV2Scope();
  const { setScope: setAgentScope } = useAgentScope();
  const prevWorkspaceRef = useRef(selectedWorkspaceCode);

  useEffect(() => {
    if (
      prevWorkspaceRef.current &&
      prevWorkspaceRef.current !== selectedWorkspaceCode
    ) {
      setAgentScope({ gameSlug: null, adAccountIds: [], campaignIds: [] });
    }
    prevWorkspaceRef.current = selectedWorkspaceCode;
  }, [selectedWorkspaceCode, setAgentScope]);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <WorkspaceChip hasActiveSession={hasActiveSession} onSessionReset={onSessionReset} />
      <GameChip />
      <AdAccountChip />
      <CampaignChip />
    </div>
  );
}
