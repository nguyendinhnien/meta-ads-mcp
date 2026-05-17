"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ChatPreviewEdit } from "../preview/ChatPreviewEdit";
import { ChatPreviewDuplicate } from "../preview/ChatPreviewDuplicate";
import { ChatPreviewCreate } from "../preview/ChatPreviewCreate";
import { ChatPreviewList } from "../preview/ChatPreviewList";
import type { CampaignListRowAction, CampaignListRowScope } from "../preview/list/campaign-list-actions";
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
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";
import { AgentContextCard, type AgentContext } from "../preview/shared/AgentContextCard";
import { isCampaignIntentTool } from "../preview-tool-contract";
import { derivePreviewPaneState } from "./derive-preview-pane-state";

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
  composerAdsetBudgetLimit?: number;
  // Opaque key threaded into ComposerForm so close → re-open within the
  // same chat session restores the user's creative thumbnails.
  composerPersistenceKey?: string;
  // Cross-workspace pickers + scope-change callback (Sprint 6 W3). When
  // the user picks a different workspace / ad account in Step 1, the
  // callback bubbles up to ChatShell which re-feeds useComposerCatalog.
  composerWorkspaces?: Array<{ workspaceCode: string; name: string }>;
  composerAdAccounts?: Array<{ id: string; name: string }>;
  onComposerScopeChange?: (scope: { workspace_code: string; ad_account_id: string }) => void;
  onComposerSubmit: (payload: ComposerSpec) => void;
  onEditComposerSubmit?: (body: Omit<ComposerEditRequest, "session_id" | "intent">) => void;
  onComposerClose: () => void;
  onConfirm: (previewId: string) => void;
  onRebuild: () => void;
  onDiscard: () => void;
  // Triggered when a row action (Edit / Duplicate / Pause / View on FB) is
  // chosen from inside a list_preview artifact. Only required for list bundles.
  onListRowAction?: (campaignId: string, action: CampaignListRowAction, scope?: CampaignListRowScope) => void;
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
  composerOpen, composerSubmitting, composerAudiencesLoading, composerPrefill, editComposerSeed, editComposerError, agentActive, games, countries, apps, pages, audiences, composerAdsetBudgetLimit, composerPersistenceKey,
  composerWorkspaces, composerAdAccounts, onComposerScopeChange,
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
  const { resolveScope } = useV2Scope();
  const currentListId = bundle?.artifact_kind === "list_preview" ? bundle.previewId : null;
  // Resolve the (workspace, ad_account) for list_preview deeplinks from the
  // bundle's own filters_applied — a cross-workspace list may have rows in a
  // workspace different from the user's active one. Resolver falls back to
  // active when filters are missing or invalid. Returns null only when the
  // user has no scope at all (legacy login / no provider) — in that case we
  // keep the active-scope props as a defensive fallback.
  const resolvedListScope = useMemo(() => {
    if (bundle?.artifact_kind !== "list_preview") return null;
    return resolveScope({
      workspace_code: bundle.list_filters_applied?.workspace_code,
      ad_account_id: bundle.list_filters_applied?.ad_account_id,
    });
  }, [bundle?.artifact_kind, bundle?.list_filters_applied?.workspace_code, bundle?.list_filters_applied?.ad_account_id, resolveScope]);
  useEffect(() => {
    if (
      resolvedListScope?.fallback_used &&
      resolvedListScope.fallback_fields.length > 0 &&
      process.env.NODE_ENV !== "production"
    ) {
      console.warn(
        "[deeplink] list_preview filters_applied missing/invalid — resolver fell back",
        {
          hint_ws: bundle?.list_filters_applied?.workspace_code,
          hint_ad: bundle?.list_filters_applied?.ad_account_id,
          resolved_ws: resolvedListScope.workspace_code,
          resolved_ad: resolvedListScope.ad_account_id,
          fallback_fields: resolvedListScope.fallback_fields,
        },
      );
    }
  }, [resolvedListScope, bundle?.list_filters_applied?.workspace_code, bundle?.list_filters_applied?.ad_account_id]);
  const listActionBarWs = resolvedListScope?.workspace_code ?? workspaceCode;
  const listActionBarAd = resolvedListScope?.ad_account_id ?? adAccountId;
  const listScopeHasCanonicalFilters =
    bundle?.artifact_kind === "list_preview" &&
    Boolean(bundle.list_filters_applied?.workspace_code) &&
    Boolean(bundle.list_filters_applied?.ad_account_id);
  const listScopeFellBackOnTenant =
    resolvedListScope?.fallback_used === true &&
    resolvedListScope.fallback_fields.some((f) => f === "workspace" || f === "ad_account");
  const shouldShowListManageLink =
    listScopeHasCanonicalFilters &&
    !listScopeFellBackOnTenant;
  useEffect(() => {
    if (Object.keys(previewArtifacts).length === 0) {
      setSelectionByListId(new Map());
    }
  }, [previewArtifacts]);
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
  const hasCampaignIntent = (agentContext?.tools ?? []).some((t) => isCampaignIntentTool(t.name));
  const toolRows = hasCampaignIntent && agentActive ? deriveIntentFields(agentContext?.tools) : [];
  const clarRows = hasCampaignIntent && agentActive
    ? deriveIntentRowsFromClarifications(clarificationAnswers.values())
    : [];
  const intentRows = mergeIntentRows(toolRows, clarRows);
  const paneState = derivePreviewPaneState({
    bundle,
    composerOpen,
    editComposerSeedPresent: Boolean(editComposerSeed),
    agentActive,
    hasCampaignIntent,
    intentRowsCount: intentRows.length,
    queueGroupId,
    isConfirming,
    confirmErrorMessage,
  });
  const hasOpenDuplicateAdsetWizardAction = bundle?.ui_action?.type === "open_duplicate_adset_wizard";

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
    (id: string, action: CampaignListRowAction, scope?: CampaignListRowScope) => {
      if (
        action !== "view_fb" &&
        action !== "use_as_target" &&
        bundle?.artifact_kind === "list_preview" &&
        bundle.previewId
      ) {
        setActiveListId(bundle.previewId);
      }
      onListRowAction?.(id, action, scope);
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
    bundle.previewId !== activeListId &&
    paneState.kind !== "published";

  const variantNode = useMemo(() => {
    if (paneState.kind === "composer_edit" && editComposerSeed) {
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
    if (paneState.kind === "composer_create") {
      return (
        <ComposerForm
          games={games}
          countries={countries}
          apps={apps}
          pages={pages}
          audiences={audiences}
          workspaces={composerWorkspaces}
          adAccounts={composerAdAccounts}
          onScopeChange={onComposerScopeChange}
          adsetBudgetLimit={composerAdsetBudgetLimit}
          submitting={composerSubmitting}
          audiencesLoading={composerAudiencesLoading}
          initialValues={composerPrefill ?? undefined}
          persistenceKey={composerPersistenceKey}
          onSubmit={onComposerSubmit}
          onCancel={onComposerClose}
        />
      );
    }
    if (paneState.kind === "idle" || paneState.kind === "resolving") {
      if (paneState.kind === "resolving" && paneState.display === "receipt") {
        return <IntentReceipt rows={intentRows} agentActive={agentActive} />;
      }
      if (paneState.kind === "resolving") {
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
    if (!bundle) return null;
    // Once the queue accepts the preview, the workspace is done — swap to a
    // published confirmation card instead of keeping the pre-publish field
    // list in view. The chat thread continues to carry any follow-up.
    if (paneState.kind === "published") {
      return (
        <PreviewPublishedCard
          bundle={bundle}
          queueGroupId={paneState.queueGroupId}
          approvalState={bundle.queueResult?.approval_state}
          workspaceCode={workspaceCode}
          adAccountId={adAccountId}
          onSendChatMessage={onSendChatMessage}
        />
      );
    }
    // List preview dispatch sits BEFORE manage-preview branches because list
    // bundles never carry executionPlan / risk_summary, so the create/edit/
    // duplicate dispatch below would render an empty receipt for them.
    if (paneState.kind === "list") {
      return (
        <ChatPreviewList
          bundle={bundle}
          selectedIds={selectedListRowIds}
          onToggleSelect={toggleListRowSelection}
          onRowAction={handleRowActionWithStash}
          onPageNav={onPageNav}
          resolveScope={resolveScope}
          games={games}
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
    if (action === "edit" || bundle.artifact_kind === "edit_preview" || hasOpenDuplicateAdsetWizardAction) {
      return <ChatPreviewEdit {...sharedProps} />;
    }
    if (action === "copy" || bundle.artifact_kind === "duplicate_preview") return <ChatPreviewDuplicate {...sharedProps} />;
    return <ChatPreviewCreate {...sharedProps} lastAssistantMessage={lastAssistantMessage} />;
  }, [paneState, bundle, action, hasOpenDuplicateAdsetWizardAction, confirmState, queueGroupId, workspaceCode, adAccountId, confirmErrorMessage, workspaceAssets, lastAssistantMessage, onRebuild, games, countries, apps, pages, audiences, composerSubmitting, composerAudiencesLoading, composerPrefill, editComposerSeed, editComposerError, agentActive, agentContext, onComposerSubmit, onEditComposerSubmit, onComposerClose, intentRows, selectedListRowIds, toggleListRowSelection, handleRowActionWithStash, onPageNav, onSendChatMessage, resolveScope]);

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
              onAction={(actionKind, ids, scope) => {
                for (const id of ids) handleRowActionWithStash(id, actionKind, ids.length === 1 ? scope : undefined);
              }}
              onClear={clearListRowSelection}
              workspaceCode={listActionBarWs}
              adAccountId={listActionBarAd}
              showManageLink={shouldShowListManageLink}
              resolveScope={resolveScope}
            />
          </div>
        ) : null
      ) : bundle && paneState.kind !== "published" && !hasOpenDuplicateAdsetWizardAction ? (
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
