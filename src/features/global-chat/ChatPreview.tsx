"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCwIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGlobalChat } from "./GlobalChatContext";
import { ChatPreviewEdit } from "./preview/ChatPreviewEdit";
import { ChatPreviewDuplicate } from "./preview/ChatPreviewDuplicate";
import { ChatPreviewCreate } from "./preview/ChatPreviewCreate";
import { type PreviewConfirmState } from "./preview/shared/PreviewConfirmButton";
import { RED_REASONS } from "./preview/shared/risk-severity";
import { EMPTY_WORKSPACE_ASSETS, type WorkspaceAssets } from "./preview/shared/preview-types";
import type {
  CampaignManagePreviewPayload,
  PreviewPayload,
} from "./global-chat-contract";

// How long the preview pane may stay in "validating" before we render a
// stale warning. Empirically the agent's worst-case bundle assembly is ~12s
// on Sprint 6 builds; 30s leaves a comfortable margin while still surfacing
// the failure within an attention span if SSE truly hangs.
const VALIDATING_STALE_TIMEOUT_MS = 30_000;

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
  onSendChatMessage?: (text: string) => void;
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
  workspaceAssets = EMPTY_WORKSPACE_ASSETS,
  isConfirming = false,
  confirmErrorMessage,
  queueGroupId,
  lastAssistantMessage,
  onConfirm,
  onRebuild,
  onRetry,
  onSendChatMessage,
}: ChatPreviewProps) {
  const { activePreviewId, previewArtifacts } = useGlobalChat();

  const bundle: CampaignManagePreviewPayload | null = useMemo(() => {
    if (activePreviewId && previewArtifacts[activePreviewId]) return previewArtifacts[activePreviewId];
    if (content && content.type === "campaign_manage") return content;
    return null;
  }, [activePreviewId, previewArtifacts, content]);

  const action = bundle?.executionPlan?.data.action;
  const confirmState = deriveConfirmState(bundle, isConfirming, confirmErrorMessage, queueGroupId);

  // Track how long we've been stuck in validating — when SSE hangs (network
  // drop, BE never finalizes the bundle) the inner component otherwise spins
  // a "Validating..." skeleton forever.
  const [staleAt, setStaleAt] = useState<number | null>(null);
  useEffect(() => {
    if (confirmState !== "validating") {
      setStaleAt(null);
      return;
    }
    const timer = setTimeout(() => setStaleAt(Date.now()), VALIDATING_STALE_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [confirmState, activePreviewId]);
  const isStale = confirmState === "validating" && staleAt !== null;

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
        {isStale ? (
          <StalePreviewWarning onRefresh={onRebuild} />
        ) : !bundle && !isLegacy ? (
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
            onSendChatMessage={onSendChatMessage}
          />
        ) : action === "copy" ? (
          <ChatPreviewDuplicate
            bundle={bundle}
            confirmState={confirmState}
            queueGroupId={queueGroupId}
            errorMessage={confirmErrorMessage}
            workspaceAssets={workspaceAssets}
            onConfirm={handleConfirm}
            onRetry={onRetry}
            onRebuild={onRebuild}
          />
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

function StalePreviewWarning({ onRefresh }: { onRefresh?: () => void }) {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="max-w-sm space-y-3 text-center">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-400">
          Preview load chậm
        </div>
        <div className="text-base font-semibold">Agent chưa hoàn thiện bundle này</div>
        <p className="text-sm text-muted-foreground">
          Stream có thể bị gián đoạn. Anh thử refresh hoặc gửi lại yêu cầu nhé.
        </p>
        {onRefresh ? (
          <Button variant="outline" size="sm" onClick={onRefresh} className="mt-1">
            <RefreshCwIcon className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
        ) : null}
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
