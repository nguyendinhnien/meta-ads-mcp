"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2Icon } from "lucide-react";
import { ChatPreviewEdit } from "../preview/ChatPreviewEdit";
import { ChatPreviewDuplicate } from "../preview/ChatPreviewDuplicate";
import { ChatPreviewCreate } from "../preview/ChatPreviewCreate";
import { ComposerForm, type ComposerSpec } from "../preview/ComposerForm";
import { PreviewPublishedCard } from "../preview/shared/PreviewPublishedCard";
import { PreviewActionBar } from "./PreviewActionBar";
import { PublishConfirmModal } from "./PublishConfirmModal";
import { EMPTY_WORKSPACE_ASSETS, type WorkspaceAssets } from "../preview/shared/preview-types";
import { RED_REASONS } from "../preview/shared/risk-severity";
import type { PreviewConfirmState } from "../preview/shared/PreviewConfirmButton";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";
import { AgentContextCard, type AgentContext } from "../preview/shared/AgentContextCard";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  isConfirming: boolean;
  confirmErrorMessage?: string;
  queueGroupId?: number;
  lastAssistantMessage?: string;
  agentContext?: AgentContext;
  workspaceAssets?: WorkspaceAssets;
  composerOpen: boolean;
  composerSubmitting: boolean;
  composerAudiencesLoading?: boolean;
  composerCreativesLoading?: boolean;
  agentActive?: boolean;
  games: Array<{ id: string; name: string }>;
  countries: Array<{ code: string; name: string }>;
  apps: Array<{ code: string; name: string; platform?: string }>;
  pages: Array<{ code: string; name: string }>;
  audiences: Array<{ id: string; name: string }>;
  creatives: Array<{ code: string; name: string }>;
  onComposerSubmit: (payload: ComposerSpec) => void;
  onComposerClose: () => void;
  onConfirm: (previewId: string) => void;
  onRebuild: () => void;
  onDiscard: () => void;
}

function deriveConfirmState(
  bundle: CampaignManagePreviewPayload | null,
  isConfirming: boolean,
  errorMessage: string | undefined,
  queueGroupId: number | undefined,
): PreviewConfirmState {
  if (queueGroupId !== undefined) return "published";
  if (errorMessage) return "failed";
  if (isConfirming) return "confirming";
  if (!bundle) return "validating";
  const reasons = bundle.riskSummary?.blocked_reasons ?? [];
  if (reasons.some((r) => RED_REASONS.has(r))) return "blocked";
  if (!bundle.riskSummary || !bundle.executionPlan) return "validating";
  const isCreate = bundle.artifact_kind === "create_preview";
  if (!isCreate && !bundle.campaignDiff) return "validating";
  return "ready";
}

export function ChatPreviewPane({
  bundle, isConfirming, confirmErrorMessage, queueGroupId,
  lastAssistantMessage, agentContext, workspaceAssets = EMPTY_WORKSPACE_ASSETS,
  composerOpen, composerSubmitting, composerAudiencesLoading, composerCreativesLoading, agentActive, games, countries, apps, pages, audiences, creatives,
  onComposerSubmit, onComposerClose, onConfirm, onRebuild, onDiscard,
}: Props) {
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const action = bundle?.executionPlan?.data.action ?? bundle?.artifact_kind;
  const confirmState = deriveConfirmState(bundle, isConfirming, confirmErrorMessage, queueGroupId);

  const handleCopy = () => {
    if (!bundle) return;
    navigator.clipboard.writeText(JSON.stringify(bundle, null, 2));
    toast.success("Đã copy artifact JSON");
  };

  const handlePublishConfirm = () => {
    if (bundle?.previewId) onConfirm(bundle.previewId);
    setPublishModalOpen(false);
  };

  const variantNode = useMemo(() => {
    if (composerOpen && !bundle) {
      return (
        <ComposerForm
          games={games}
          countries={countries}
          apps={apps}
          pages={pages}
          audiences={audiences}
          creatives={creatives}
          submitting={composerSubmitting}
          audiencesLoading={composerAudiencesLoading}
          creativesLoading={composerCreativesLoading}
          onSubmit={onComposerSubmit}
          onCancel={onComposerClose}
        />
      );
    }
    if (!bundle) {
      return (
        <div className="flex h-full items-center justify-center">
          <div className="max-w-sm space-y-3 text-center">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Preview</div>
            {agentActive ? (
              <>
                <div className="flex items-center justify-center gap-2 text-lg font-semibold">
                  <Loader2Icon className="h-4 w-4 animate-spin" />
                  <span>Agent đang làm việc…</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Preview sẽ hiện khi artifact sẵn sàng.
                </p>
              </>
            ) : (
              <>
                <div className="text-lg font-semibold">📋 Preview sẽ hiện ở đây</div>
                <p className="text-sm text-muted-foreground">
                  Gửi message đầu tiên để em draft artifact preview.
                </p>
              </>
            )}
          </div>
        </div>
      );
    }
    // Once the queue accepts the preview, the workspace is done — swap to a
    // published confirmation card instead of keeping the pre-publish field
    // list in view. The chat thread continues to carry any follow-up.
    if (queueGroupId !== undefined) {
      return (
        <PreviewPublishedCard
          bundle={bundle}
          queueGroupId={queueGroupId}
          approvalState={bundle.queueResult?.approval_state}
        />
      );
    }
    const sharedProps = {
      bundle,
      confirmState,
      queueGroupId,
      approvalState: bundle.queueResult?.approval_state,
      errorMessage: confirmErrorMessage,
      workspaceAssets,
      onConfirm: () => setPublishModalOpen(true),
      onRebuild,
      onRetry: onRebuild,
    };
    if (action === "edit" || bundle.artifact_kind === "edit_preview") return <ChatPreviewEdit {...sharedProps} />;
    if (action === "copy" || bundle.artifact_kind === "duplicate_preview") return <ChatPreviewDuplicate {...sharedProps} />;
    return <ChatPreviewCreate {...sharedProps} lastAssistantMessage={lastAssistantMessage} />;
  }, [bundle, action, confirmState, queueGroupId, confirmErrorMessage, workspaceAssets, lastAssistantMessage, agentContext, onRebuild, composerOpen, games, countries, apps, pages, audiences, creatives, composerSubmitting, composerAudiencesLoading, composerCreativesLoading, agentActive, onComposerSubmit, onComposerClose]);

  // Context card is pinned top — independent of artifact state so it keeps
  // updating while the agent is still in a clarification loop and no bundle
  // exists yet. Hidden during the composer-form-only state (composer open +
  // no bundle) because the composer is a form, not an agent interaction.
  const hasContextContent =
    Boolean(bundle?.agent_intent) ||
    (agentContext?.tools?.length ?? 0) > 0 ||
    (agentContext?.thinkingBlocks?.length ?? 0) > 0;
  const showContextCard = !(composerOpen && !bundle) && (hasContextContent || Boolean(agentActive));

  return (
    <div className="flex flex-col h-full border-l bg-background/95">
      {showContextCard ? (
        <div className="border-b p-2 shrink-0">
          <AgentContextCard intent={bundle?.agent_intent} context={agentContext} />
        </div>
      ) : null}
      <div className="flex-1 overflow-hidden">{variantNode}</div>
      <div className="border-t p-3 shrink-0 space-y-2">
        <div className="text-[10px] text-muted-foreground">Readonly · Edit qua chat để agent rebuild version mới</div>
        <PreviewActionBar
          confirmState={confirmState}
          onCopy={handleCopy}
          onRebuild={onRebuild}
          onPublishClick={() => setPublishModalOpen(true)}
          onDiscard={onDiscard}
        />
      </div>
      <PublishConfirmModal
        bundle={bundle}
        open={publishModalOpen}
        onConfirm={handlePublishConfirm}
        onCancel={() => setPublishModalOpen(false)}
      />
    </div>
  );
}
