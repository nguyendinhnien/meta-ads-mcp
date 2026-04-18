"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ChatPreviewEdit } from "../preview/ChatPreviewEdit";
import { ChatPreviewDuplicate } from "../preview/ChatPreviewDuplicate";
import { ChatPreviewCreate } from "../preview/ChatPreviewCreate";
import { ContextBlock } from "./ContextBlock";
import { PreviewActionBar } from "./PreviewActionBar";
import { PublishConfirmModal } from "./PublishConfirmModal";
import { EMPTY_WORKSPACE_ASSETS, type WorkspaceAssets } from "../preview/shared/preview-types";
import { RED_REASONS } from "../preview/shared/risk-severity";
import type { PreviewConfirmState } from "../preview/shared/PreviewConfirmButton";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  isStreaming: boolean;
  isConfirming: boolean;
  confirmErrorMessage?: string;
  queueGroupId?: number;
  lastAssistantMessage?: string;
  workspaceAssets?: WorkspaceAssets;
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
  if (!bundle.riskSummary || !bundle.campaignDiff || !bundle.executionPlan) return "validating";
  return "ready";
}

export function ChatPreviewPane({
  bundle, isStreaming, isConfirming, confirmErrorMessage, queueGroupId,
  lastAssistantMessage, workspaceAssets = EMPTY_WORKSPACE_ASSETS,
  onConfirm, onRebuild, onDiscard,
}: Props) {
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const action = bundle?.executionPlan?.data.action;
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
    if (!bundle) {
      return (
        <div className="flex h-full items-center justify-center">
          <div className="max-w-sm space-y-3 text-center">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Preview</div>
            <div className="text-lg font-semibold">📋 Preview sẽ hiện ở đây</div>
            <p className="text-sm text-muted-foreground">
              Gửi message đầu tiên để em draft artifact preview.
            </p>
          </div>
        </div>
      );
    }
    const sharedProps = {
      bundle,
      confirmState,
      queueGroupId,
      errorMessage: confirmErrorMessage,
      workspaceAssets,
      onConfirm: () => setPublishModalOpen(true),
      onRebuild,
      onRetry: onRebuild,
    };
    if (action === "edit") return <ChatPreviewEdit {...sharedProps} />;
    if (action === "copy") return <ChatPreviewDuplicate {...sharedProps} />;
    return <ChatPreviewCreate {...sharedProps} lastAssistantMessage={lastAssistantMessage} />;
  }, [bundle, action, confirmState, queueGroupId, confirmErrorMessage, workspaceAssets, lastAssistantMessage, onRebuild]);

  return (
    <div className="flex flex-col h-full border-l bg-background/95">
      <div className="p-3 border-b shrink-0">
        <ContextBlock isStreaming={isStreaming} />
      </div>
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
