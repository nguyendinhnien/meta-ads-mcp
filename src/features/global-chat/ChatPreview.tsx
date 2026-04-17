"use client";

import { useMemo } from "react";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGlobalChat } from "./GlobalChatContext";
import { ChatPreviewEdit } from "./preview/ChatPreviewEdit";
import { ChatPreviewDuplicate } from "./preview/ChatPreviewDuplicate";
import { ChatPreviewCreate } from "./preview/ChatPreviewCreate";
import { type PreviewConfirmState } from "./preview/shared/PreviewConfirmButton";
import type {
  CampaignManagePreviewPayload,
  PreviewPayload,
} from "./global-chat-contract";

const RED_REASONS = new Set([
  "objective_change",
  "validation_failed",
  "structural_change",
  "audience_change",
  "cross_account_copy",
  "tenant_mismatch",
  "asset_not_ready",
  "unsafe_drift",
  "single_operation_required",
]);

type WorkspaceAssets = Array<{ code: string; name: string; type: string }>;

interface ChatPreviewProps {
  content: PreviewPayload | null;
  onClose: () => void;
  workspaceAssets?: WorkspaceAssets;
  isConfirming?: boolean;
  confirmErrorMessage?: string;
  queueGroupId?: number;
  lastAssistantMessage?: string;
  onConfirm?: (previewId: string) => void;
  onRebuild?: () => void;
  onRetry?: () => void;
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

export function ChatPreview({
  content,
  onClose,
  workspaceAssets = [],
  isConfirming = false,
  confirmErrorMessage,
  queueGroupId,
  lastAssistantMessage,
  onConfirm,
  onRebuild,
  onRetry,
}: ChatPreviewProps) {
  const { agentContext, activePreviewId, previewArtifacts } = useGlobalChat();

  const bundle: CampaignManagePreviewPayload | null = useMemo(() => {
    if (activePreviewId && previewArtifacts[activePreviewId]) return previewArtifacts[activePreviewId];
    if (content && content.type === "campaign_manage") return content;
    return null;
  }, [activePreviewId, previewArtifacts, content]);

  const action = agentContext?.pageContext?.action;
  const confirmState = deriveConfirmState(bundle, isConfirming, confirmErrorMessage, queueGroupId);

  const handleConfirm = () => {
    if (bundle?.previewId && onConfirm) onConfirm(bundle.previewId);
  };

  const isLegacy = content && content.type !== "campaign_manage";

  return (
    <div className="flex flex-col h-full border-l border-primary/30 bg-background/95">
      <div className="flex items-center justify-between px-4 py-2.5 border-b shrink-0">
        <span className="text-xs font-semibold text-primary uppercase tracking-wide">Preview</span>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
          <XIcon className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex-1 overflow-hidden">
        {!bundle && !isLegacy ? (
          <EmptyPreviewWorkspace />
        ) : isLegacy ? (
          <LegacyPreview content={content!} />
        ) : action === "edit" ? (
          <ChatPreviewEdit
            bundle={bundle}
            confirmState={confirmState}
            queueGroupId={queueGroupId}
            errorMessage={confirmErrorMessage}
            workspaceAssets={workspaceAssets}
            onConfirm={handleConfirm}
            onRetry={onRetry}
            onRebuild={onRebuild}
          />
        ) : action === "copy" ? (
          agentContext?.pageContext ? (
            <ChatPreviewDuplicate
              bundle={bundle}
              page={agentContext.pageContext}
              confirmState={confirmState}
              queueGroupId={queueGroupId}
              errorMessage={confirmErrorMessage}
              workspaceAssets={workspaceAssets}
              onConfirm={handleConfirm}
              onRetry={onRetry}
              onRebuild={onRebuild}
            />
          ) : null
        ) : (
          <ChatPreviewCreate
            bundle={bundle}
            confirmState={confirmState}
            queueGroupId={queueGroupId}
            errorMessage={confirmErrorMessage}
            workspaceAssets={workspaceAssets}
            lastAssistantMessage={lastAssistantMessage}
            onConfirm={handleConfirm}
            onRetry={onRetry}
            onRebuild={onRebuild}
          />
        )}
      </div>
    </div>
  );
}

function EmptyPreviewWorkspace() {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="max-w-sm space-y-3 text-center">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Preview Workspace</div>
        <div className="text-lg font-semibold">Agent sẽ hiển thị preview tại đây</div>
        <p className="text-sm text-muted-foreground">
          Diff, risk summary, execution plan và queue result sẽ xuất hiện trong khung này khi agent có artifact để review.
        </p>
      </div>
    </div>
  );
}

function LegacyPreview({ content }: { content: PreviewPayload }) {
  if (content.type === "html" && typeof content.data === "string") {
    return (
      <div className="flex flex-col h-full p-4">
        <div className="text-xs text-muted-foreground uppercase tracking-wide">Type: html</div>
        <div className="mt-3 flex-1 overflow-hidden border rounded">
          <iframe
            title="chat-html-preview"
            srcDoc={content.data as string}
            sandbox=""
            className="w-full h-full"
            style={{ border: "none" }}
          />
        </div>
      </div>
    );
  }
  // Any other legacy shape (campaign/queue/report/json) → pre formatted block
  if (content.type !== "campaign_manage") {
    return (
      <div className="p-4 space-y-3">
        <div className="text-xs text-muted-foreground uppercase tracking-wide">Type: {content.type}</div>
        <pre className="bg-muted rounded-md p-3 text-xs overflow-auto whitespace-pre-wrap break-all">
          {JSON.stringify(content.data, null, 2)}
        </pre>
      </div>
    );
  }
  return null;
}
