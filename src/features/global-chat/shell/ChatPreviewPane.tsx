"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { ChatPreviewEdit } from "../preview/ChatPreviewEdit";
import { ChatPreviewDuplicate } from "../preview/ChatPreviewDuplicate";
import { ChatPreviewCreate } from "../preview/ChatPreviewCreate";
import { ChatPreviewList } from "../preview/ChatPreviewList";
import type { CampaignListRowAction } from "../preview/list/CampaignListRow";
import { BackToListBanner } from "../preview/list/BackToListBanner";
import { describeListFilters } from "../preview/list/format-list-filters";
import { ComposerForm, type ComposerSpec } from "../preview/ComposerForm";
import { EditComposerForm } from "../preview/EditComposerForm";
import type { ComposerEditRequest } from "../preview/composer-submit";
import type { EditComposerSeed } from "../preview/edit-composer-state";
import { PreviewPublishedCard } from "../preview/shared/PreviewPublishedCard";
import { PreviewActionBar } from "./PreviewActionBar";
import { PreviewListActionBar } from "./PreviewListActionBar";
import { PublishConfirmModal } from "./PublishConfirmModal";
import { EMPTY_WORKSPACE_ASSETS, type WorkspaceAssets } from "../preview/shared/preview-types";
import { deriveConfirmState } from "./derive-confirm-state";
import {
  deriveIntentFields,
  deriveIntentRowsFromClarifications,
  mergeIntentRows,
} from "../preview/shared/derive-intent-fields";
import { IntentReceipt } from "../preview/shared/IntentReceipt";
import { PreviewProgressSkeleton } from "../preview/shared/PreviewProgressSkeleton";
import { useGlobalChat } from "../GlobalChatContext";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";
import { AgentContextCard, type AgentContext } from "../preview/shared/AgentContextCard";

// Wake gate: pane chỉ rời onboarding khi agent thực sự đang xử lý campaign work.
// MUST mirror PREVIEW_EMITTING_TOOLS in ../use-global-chat-messages.ts — nếu BE
// thêm tool chat_first_* / build_campaign_* mới, update cả 2 nơi.
const CAMPAIGN_INTENT_TOOLS = new Set<string>([
  "mcp__campaign__chat_first_create_campaign",
  "mcp__campaign__chat_first_edit_campaign",
  "mcp__campaign__chat_first_duplicate_campaign",
  "mcp__campaign__chat_first_list_campaigns",
  "mcp__campaign__build_campaign_manage_preview",
  "mcp__campaign__build_campaign_preview",
]);

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  isConfirming: boolean;
  confirmErrorMessage?: string;
  queueGroupId?: number;
  // Forwarded to PreviewPublishedCard so the "Xem queue" CTA can build an
  // approval-workflow URL (page filters by workspace + ad account).
  workspaceCode?: string;
  adAccountId?: string;
  lastAssistantMessage?: string;
  agentContext?: AgentContext;
  workspaceAssets?: WorkspaceAssets;
  composerOpen: boolean;
  composerSubmitting: boolean;
  composerAudiencesLoading?: boolean;
  // Pre-fills ComposerForm when the user enters via the composer_redirect
  // CTA. Null for the manual "Create" entry path so the form starts blank.
  composerPrefill?: Partial<ComposerSpec> | null;
  // EDIT-mode composer seed. When non-null the pane renders EditComposerForm
  // instead of ComposerForm. CREATE and EDIT are mutually exclusive — only one
  // of (composerPrefill, editComposerSeed) is non-null at a time.
  editComposerSeed?: EditComposerSeed | null;
  editComposerError?: string;
  agentActive?: boolean;
  games: Array<{ id: string; name: string }>;
  countries: Array<{ code: string; name: string }>;
  apps: Array<{ code: string; name: string; platform?: string }>;
  pages: Array<{ code: string; name: string }>;
  audiences: Array<{ id: string; name: string }>;
  onComposerSubmit: (payload: ComposerSpec) => void;
  onEditComposerSubmit?: (body: Omit<ComposerEditRequest, "session_id" | "intent">) => void;
  onComposerClose: () => void;
  onConfirm: (previewId: string) => void;
  onRebuild: () => void;
  onDiscard: () => void;
  // Triggered when a row action (Edit / Duplicate / Pause / View on FB) is
  // chosen from inside a list_preview artifact. Only required for list bundles.
  onListRowAction?: (campaignId: string, action: CampaignListRowAction) => void;
  // Triggered by Prev/Next pagination buttons inside ChatPreviewList. Wired
  // to sendMessage with phrases the agent prompt knows ("Show next page" /
  // "Show previous page") so the agent re-calls the list tool with new offset.
  onPageNav?: (direction: "next" | "prev") => void;
  // Generic chat message dispatcher used by inline-edit affordances inside
  // the preview pane (e.g. EditableAutoNameRow's "Save" → push a Vietnamese
  // instruction asking the agent to rename the campaign).
  onSendChatMessage?: (text: string) => void;
}


export function ChatPreviewPane({
  bundle, isConfirming, confirmErrorMessage, queueGroupId, workspaceCode, adAccountId,
  lastAssistantMessage, agentContext, workspaceAssets = EMPTY_WORKSPACE_ASSETS,
  composerOpen, composerSubmitting, composerAudiencesLoading, composerPrefill, editComposerSeed, editComposerError, agentActive, games, countries, apps, pages, audiences,
  onComposerSubmit, onEditComposerSubmit, onComposerClose, onConfirm, onRebuild, onDiscard, onListRowAction, onPageNav, onSendChatMessage,
}: Props) {
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  // Selection state per list_preview id. Stored as Map (vs single Set) so
  // that going list X → edit_preview → back to list X via BackToListBanner
  // restores the user's earlier picks instead of resetting them. Map only
  // ever grows for list bundles seen in this pane mount; clearPreviewState
  // collapses everything via the bundle.previewId in `previewArtifacts` going
  // empty (next bundle.previewId hits an absent key, returning empty Set).
  const [selectionByListId, setSelectionByListId] = useState<Map<string, Set<string>>>(() => new Map());
  const {
    clarificationAnswers,
    activeListId,
    setActiveListId,
    setActivePreviewId,
    previewArtifacts,
  } = useGlobalChat();
  const currentListId = bundle?.artifact_kind === "list_preview" ? bundle.previewId : null;
  const selectedListRowIds = useMemo(() => {
    if (!currentListId) return new Set<string>();
    return selectionByListId.get(currentListId) ?? new Set<string>();
  }, [currentListId, selectionByListId]);
  const toggleListRowSelection = useCallback((id: string) => {
    if (!currentListId) return;
    setSelectionByListId((prev) => {
      const next = new Map(prev);
      const current = new Set(next.get(currentListId) ?? []);
      if (current.has(id)) current.delete(id);
      else current.add(id);
      next.set(currentListId, current);
      return next;
    });
  }, [currentListId]);
  const clearListRowSelection = useCallback(() => {
    if (!currentListId) return;
    setSelectionByListId((prev) => {
      const next = new Map(prev);
      next.set(currentListId, new Set());
      return next;
    });
  }, [currentListId]);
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

  // Wrap row actions to stash the current list id for the BackToListBanner.
  // Skip view_fb (no agent flow, no artifact swap, so no point coming back
  // from somewhere). Pause is included even though it doesn't swap to a new
  // artifact today — harmless because the banner condition is "active
  // artifact is non-list AND stashed list still exists".
  const handleRowActionWithStash = useCallback(
    (id: string, action: CampaignListRowAction) => {
      if (
        action !== "view_fb" &&
        bundle?.artifact_kind === "list_preview" &&
        bundle.previewId
      ) {
        setActiveListId(bundle.previewId);
      }
      onListRowAction?.(id, action);
    },
    [bundle, setActiveListId, onListRowAction],
  );

  const stashedList =
    activeListId && previewArtifacts[activeListId]?.artifact_kind === "list_preview"
      ? previewArtifacts[activeListId]
      : null;
  const showBackBanner =
    Boolean(stashedList) &&
    bundle !== null &&
    bundle.artifact_kind !== "list_preview" &&
    bundle.previewId !== activeListId;

  const variantNode = useMemo(() => {
    if (composerOpen && !bundle && editComposerSeed) {
      return (
        <EditComposerForm
          seed={editComposerSeed}
          audiences={audiences}
          audiencesLoading={composerAudiencesLoading}
          submitting={composerSubmitting}
          errorMessage={editComposerError}
          onSubmit={onEditComposerSubmit ?? (() => undefined)}
          onCancel={onComposerClose}
        />
      );
    }
    if (composerOpen && !bundle) {
      return (
        <ComposerForm
          games={games}
          countries={countries}
          apps={apps}
          pages={pages}
          audiences={audiences}
          submitting={composerSubmitting}
          audiencesLoading={composerAudiencesLoading}
          initialValues={composerPrefill ?? undefined}
          onSubmit={onComposerSubmit}
          onCancel={onComposerClose}
        />
      );
    }
    if (!bundle) {
      // Wake gate: pane chỉ rời onboarding khi agent đã/đang gọi tool có ý
      // định campaign (CAMPAIGN_INTENT_TOOLS). Chat thuần — kể cả lúc agent
      // streaming hoặc gọi read tools (get_workspace_context, …) — sẽ giữ
      // onboarding để không phân tâm user.
      const hasCampaignIntent = (agentContext?.tools ?? []).some(
        (t) => CAMPAIGN_INTENT_TOOLS.has(t.name),
      );
      // While the agent is still resolving fields (before the final preview
      // tool fires), synthesize a receipt from tool-call inputs so the pane
      // fills progressively instead of stalling on a spinner. When no known
      // keys have been observed yet but the agent IS active, fall through
      // to the skeleton — shows the shape of the receipt-to-come plus a
      // humanized status line for the current tool. Idle (no agent work)
      // keeps the original onboarding copy.
      // Two sources feed the receipt: (1) agent tool inputs (spec keys as
      // they land) and (2) user-confirmed clarification answers. Merge so
      // clarification wins on label clash — the user's pick is more
      // authoritative than anything the agent inferred.
      const toolRows = hasCampaignIntent && agentActive ? deriveIntentFields(agentContext?.tools) : [];
      const clarRows = hasCampaignIntent && agentActive
        ? deriveIntentRowsFromClarifications(clarificationAnswers.values())
        : [];
      const intentRows = mergeIntentRows(toolRows, clarRows);
      if (intentRows.length > 0) {
        return <IntentReceipt rows={intentRows} agentActive={agentActive} />;
      }
      if (hasCampaignIntent && agentActive) {
        // Most recent tool still running wins; else just the most recent
        // tool fires as the status line. `isRunning` is only set while the
        // stream is mid-call, so it's a good "what is the agent doing right
        // now" signal.
        const tools = agentContext?.tools ?? [];
        const running = [...tools].reverse().find((t) => t.isRunning);
        const currentTool = running?.name ?? tools[tools.length - 1]?.name ?? null;
        return <PreviewProgressSkeleton currentTool={currentTool} />;
      }
      // Onboarding/idle: keep the pane empty rather than show a placeholder.
      // The chat thread already has the WelcomeState quick-actions; a second
      // "preview will appear here" message in the side pane is just chrome
      // that adds visual noise without telling the user anything new.
      return null;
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
          workspaceCode={workspaceCode}
          adAccountId={adAccountId}
        />
      );
    }
    // List preview dispatch sits BEFORE manage-preview branches because list
    // bundles never carry executionPlan / risk_summary, so the create/edit/
    // duplicate dispatch below would render an empty receipt for them.
    if (bundle.artifact_kind === "list_preview") {
      return (
        <ChatPreviewList
          bundle={bundle}
          selectedIds={selectedListRowIds}
          onToggleSelect={toggleListRowSelection}
          onRowAction={handleRowActionWithStash}
          onPageNav={onPageNav}
        />
      );
    }
    // Intent gate removed: landing on a bundle — regardless of
    // agent_intent.source — shows the full preview receipt directly.
    // Users explicitly didn't want a second form pass after submitting
    // the composer (or after the agent finished parsing a chat brief).
    const sharedProps = {
      bundle,
      confirmState,
      queueGroupId,
      approvalState: bundle.queueResult?.approval_state,
      errorMessage: confirmErrorMessage,
      workspaceAssets,
      audiences,
      onSendChatMessage,
      onConfirm: () => setPublishModalOpen(true),
      onRebuild,
      onRetry: onRebuild,
    };
    if (action === "edit" || bundle.artifact_kind === "edit_preview") return <ChatPreviewEdit {...sharedProps} />;
    if (action === "copy" || bundle.artifact_kind === "duplicate_preview") return <ChatPreviewDuplicate {...sharedProps} />;
    return <ChatPreviewCreate {...sharedProps} lastAssistantMessage={lastAssistantMessage} />;
  }, [bundle, action, confirmState, queueGroupId, workspaceCode, adAccountId, confirmErrorMessage, workspaceAssets, lastAssistantMessage, onRebuild, composerOpen, games, countries, apps, pages, audiences, composerSubmitting, composerAudiencesLoading, composerPrefill, editComposerSeed, editComposerError, agentActive, agentContext, onComposerSubmit, onEditComposerSubmit, onComposerClose, clarificationAnswers, selectedListRowIds, toggleListRowSelection, handleRowActionWithStash, onPageNav]);

  // Context card is pinned top — independent of artifact state so it keeps
  // updating while the agent is still in a clarification loop and no bundle
  // exists yet. Stays visible when composer is open too: if entry came via
  // composer_redirect, the agent's prior assumptions / tools / clarifications
  // are still relevant context for filling the form. The hasContextContent
  // guard hides the card naturally when there's nothing to show.
  const hasContextContent =
    Boolean(bundle?.agent_intent) ||
    (agentContext?.tools?.length ?? 0) > 0 ||
    (agentContext?.thinkingBlocks?.length ?? 0) > 0;
  const showContextCard = hasContextContent || Boolean(agentActive);

  return (
    <div className="flex flex-col h-full border-l bg-background/95">
      {showContextCard ? (
        <div className="border-b p-2 shrink-0">
          <AgentContextCard intent={bundle?.agent_intent} context={agentContext} />
        </div>
      ) : null}
      {/* Banner appears when the active artifact is non-list AND a list was
          stashed (user navigated here from a row action). One-click swap
          back to the list. Sits between context card and scrolling body so
          it stays visible while the edit/duplicate preview scrolls. */}
      {showBackBanner && stashedList ? (
        <BackToListBanner
          rowCount={stashedList.list_rows?.length ?? 0}
          filterLabel={describeListFilters(stashedList)}
          onBack={() => {
            setActivePreviewId(activeListId);
            setActiveListId(null);
          }}
        />
      ) : null}
      {/* overflow-auto lets tall content (notably the ComposerForm, whose
          Build-preview button sits at the very bottom) scroll inside the
          pane instead of being hidden behind the action bar. */}
      <div className="flex-1 min-h-0 overflow-auto">{variantNode}</div>
      {/* Footer dispatch:
          - Single-campaign artifacts → existing PreviewActionBar (publish bar).
          - list_preview WITH selection → PreviewListActionBar two-tier.
          - list_preview without selection / pre-bundle states → no footer.
          Hidden during intent receipt / skeleton / composer form because
          Publish/Rebuild are no-ops there. */}
      {bundle && bundle.artifact_kind === "list_preview" ? (
        selectedListRowIds.size > 0 ? (
          <div className="border-t p-3 shrink-0">
            <PreviewListActionBar
              selectedRows={(bundle.list_rows ?? []).filter((r) => selectedListRowIds.has(r.id))}
              onAction={(actionKind, ids) => {
                for (const id of ids) handleRowActionWithStash(id, actionKind);
              }}
              onClear={clearListRowSelection}
            />
          </div>
        ) : null
      ) : bundle ? (
        <div className="border-t p-3 shrink-0">
          <PreviewActionBar
            confirmState={confirmState}
            onCopy={handleCopy}
            onRebuild={onRebuild}
            onPublishClick={() => setPublishModalOpen(true)}
            onDiscard={onDiscard}
          />
        </div>
      ) : null}
      <PublishConfirmModal
        bundle={bundle}
        open={publishModalOpen}
        onConfirm={handlePublishConfirm}
        onCancel={() => setPublishModalOpen(false)}
      />
    </div>
  );
}
