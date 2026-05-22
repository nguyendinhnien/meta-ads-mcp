"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import type { ComposerSpec } from "../preview/ComposerForm";
import { PanelRightCloseIcon, PanelRightOpenIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
  type ImperativePanelHandle,
} from "@/components/ui/resizable";
import { useIsMobile } from "@/hooks/use-mobile";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { ChatSidebar } from "./ChatSidebar";
import { ChatThread } from "./ChatThread";
import { ChatPreviewPane } from "./ChatPreviewPane";
import { KeyboardHelpModal } from "./KeyboardHelpModal";
import { AgentChip } from "./AgentChip";
import { ScopeChips } from "./ScopeChips";
import type { ChatInputHandle } from "./ChatInput";
import { useAgentScope, reconcile } from "./../lib/use-agent-scope";
import { selectScopeGames } from "./../lib/scope-selectors";
import { useGlobalChat } from "../GlobalChatContext";
import { useGlobalChatSessions, loadGlobalSessionMessages } from "../global-chat-sessions";
import { useGlobalChatMessages } from "../use-global-chat-messages";
import {
  clearStoredPreviewState,
  loadPreviewState,
  savePreviewState,
} from "../preview-persistence";
import { useKeyboardShortcut } from "../lib/use-keyboard-shortcut";
import { useKeys } from "@/providers/keys-provider";
import { getLastActionableUserMessage } from "../chat-commands";
import {
  mergeCampaignManagePreview,
  type CampaignManagePreviewEvent,
} from "../global-chat-contract";
import {
  artifactOutToPayload,
  buildComposerCreateBody,
  buildComposerTurn,
  readComposerEditStructuredError,
  submitComposerCreate,
  submitComposerEdit,
  type ComposerEditRequest,
} from "../preview/composer-submit";
import { useComposerCatalog } from "../preview/use-composer-catalog";
import { mapRedirectPrefillToComposerSpec } from "../preview/composer-redirect-prefill";
import {
  selectComposerCountries,
  selectComposerGames,
} from "../preview/composer/catalog-selectors";
import { mapRedirectToEditSeed, type EditComposerSeed } from "../preview/edit-composer-state";
import { getAuthToken } from "@/lib/utils";
import {
  buildCampaignListActionMessage,
  type CampaignListRowScope,
  type CampaignListRowAction,
} from "../preview/list/campaign-list-actions";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";
import { parseChatBootstrapParams } from "./chat-bootstrap";
import { addChatBreadcrumb } from "@/lib/observability/sentry-chat";
import {
  derivePreviewAutoAction,
  PREVIEW_AUTO_COLLAPSE_WIDTH,
  shouldResetManualPreviewOverride,
} from "./preview-pane-autocollapse";

function isComposerSessionNotFoundError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return message.includes("(404)") && message.includes("session_not_found");
}

function getSessionScopeKey(userKey: string, sessionId: string): string {
  return `globalChat.agentScope:${userKey || "anonymous"}:${sessionId}`;
}

interface SavedSessionScope {
  workspaceCode: string | null;
  adAccountId: string | null;
  gameSlug: string | null;
  adAccountIds: string[];
  campaignIds: string[];
}

function saveSessionScope(
  userKey: string,
  sessionId: string,
  data: SavedSessionScope,
) {
  if (!sessionId) return;
  const key = getSessionScopeKey(userKey, sessionId);
  localStorage.setItem(key, JSON.stringify(data));
}

function loadSessionScope(
  userKey: string,
  sessionId: string,
): SavedSessionScope | null {
  if (!sessionId) return null;
  const key = getSessionScopeKey(userKey, sessionId);
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return {
        workspaceCode: typeof parsed.workspaceCode === "string" ? parsed.workspaceCode : null,
        adAccountId: typeof parsed.adAccountId === "string" ? parsed.adAccountId : null,
        gameSlug: typeof parsed.gameSlug === "string" ? parsed.gameSlug : null,
        adAccountIds: Array.isArray(parsed.adAccountIds) ? parsed.adAccountIds : [],
        campaignIds: Array.isArray(parsed.campaignIds) ? parsed.campaignIds : [],
      };
    }
  } catch {}
  return null;
}

function deleteSessionScope(userKey: string, sessionId: string) {
  if (typeof window === "undefined") return;
  localStorage.removeItem(getSessionScopeKey(userKey, sessionId));
}

export function ChatShell() {
  const { keys } = useKeys();
  const isMobile = useIsMobile();
  const [helpOpen, setHelpOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerSubmitting, setComposerSubmitting] = useState(false);
  // C1: Default preview collapsed on mobile so ChatThread renders full-width
  // until the operator explicitly toggles preview. Saves the unreadable 93px
  // panel on a 375px-viewport phone.
  const [previewCollapsed, setPreviewCollapsed] = useState(false);
  const [chatContainerWidth, setChatContainerWidth] = useState(0);
  const previewMobileDefaultedRef = useRef(false);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);
  const autoCollapsedByWidthRef = useRef(false);
  const manualPreviewExpandedRef = useRef(false);
  const autoPanelTransitionRef = useRef<"collapse" | "expand" | null>(null);
  useEffect(() => {
    if (previewMobileDefaultedRef.current) return;
    if (isMobile) {
      setPreviewCollapsed(true);
      autoCollapsedByWidthRef.current = false;
      manualPreviewExpandedRef.current = false;
      previewMobileDefaultedRef.current = true;
    }
  }, [isMobile]);
  const inputRef = useRef<ChatInputHandle | null>(null);
  const previewPanelRef = useRef<ImperativePanelHandle | null>(null);

  const togglePreviewPane = useCallback(() => {
    const panel = previewPanelRef.current;
    if (!panel) return;
    autoCollapsedByWidthRef.current = false;
    if (panel.isCollapsed()) {
      manualPreviewExpandedRef.current = chatContainerWidth <= PREVIEW_AUTO_COLLAPSE_WIDTH;
      panel.expand();
      return;
    }
    manualPreviewExpandedRef.current = false;
    panel.collapse();
  }, [chatContainerWidth]);

  useEffect(() => {
    const container = chatContainerRef.current;
    if (!container) return;
    const syncWidth = () => setChatContainerWidth(container.clientWidth);
    syncWidth();
    const ro = new ResizeObserver(syncWidth);
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (isMobile) return;
    if (shouldResetManualPreviewOverride(chatContainerWidth)) {
      manualPreviewExpandedRef.current = false;
    }
    const panel = previewPanelRef.current;
    if (!panel) return;
    const action = derivePreviewAutoAction({
      containerWidth: chatContainerWidth,
      isMobile,
      isPreviewCollapsed: previewCollapsed,
      autoCollapsedByWidth: autoCollapsedByWidthRef.current,
      manualExpandedOverride: manualPreviewExpandedRef.current,
    });
    if (action === "collapse") {
      autoCollapsedByWidthRef.current = true;
      manualPreviewExpandedRef.current = false;
      autoPanelTransitionRef.current = "collapse";
      panel.collapse();
      return;
    }
    if (action === "expand") {
      autoCollapsedByWidthRef.current = false;
      autoPanelTransitionRef.current = "expand";
      panel.expand();
    }
  }, [chatContainerWidth, isMobile, previewCollapsed]);

  const { scope, setScope, clearAgent, setActiveAgent } = useAgentScope();
  const searchParams = useSearchParams();
  const {
    selectedWorkspaceCode: workspaceCode,
    selectedAdAccountId: adAccountId,
    workspaceOptions,
    adAccountOptionsByWorkspace,
    gameOptions,
    hasCrossWorkspaceScope,
    clearScope: clearV2Scope,
    setScope: setV2Scope,
  } = useV2Scope();

  useEffect(() => {
    if (!workspaceCode) return;
    if (scope.workspaceCode === workspaceCode) return;
    setScope({ workspaceCode });
  }, [workspaceCode, scope.workspaceCode, setScope]);

  useEffect(() => {
    if (!workspaceCode) return;
    if (scope.workspaceCode !== workspaceCode) return;
    // workspace.manageGames holds GameConfig.appNameID — resolve via
    // keys.games to get the slug (appName) the BE accepts on the wire.
    const gameSlugs = hasCrossWorkspaceScope
      ? gameOptions.map((g) => g.app_name)
      : (keys.games ?? []).map((g) => g.appName);
    const manageAdAccounts = hasCrossWorkspaceScope
      ? (adAccountOptionsByWorkspace[workspaceCode] ?? []).map((a) => ({
          id: a.adAccountId,
          name: a.label,
          type: "facebook" as const,
        }))
      : (keys.workspace?.manageAdAccounts ?? []);
    const repaired = reconcile(scope, {
      workspaceCode,
      gameSlugs,
      manageAdAccounts,
    });
    const drifted =
      repaired.gameSlug !== scope.gameSlug ||
      repaired.adAccountIds.join(",") !== scope.adAccountIds.join(",") ||
      repaired.campaignIds.join(",") !== scope.campaignIds.join(",");
    if (drifted) {
      setScope({
        gameSlug: repaired.gameSlug,
        adAccountIds: repaired.adAccountIds,
        campaignIds: repaired.campaignIds,
      });
      toast("Một phần scope đã được reset do quyền workspace thay đổi.");
    }
    // Keep agent scope aligned with the current /v2 workspace permissions.
  }, [
    workspaceCode,
    keys.workspace,
    keys.games,
    scope,
    setScope,
    hasCrossWorkspaceScope,
    gameOptions,
    adAccountOptionsByWorkspace,
  ]);

  const {
    upsertPreviewArtifact,
    activePreviewId,
    previewArtifacts,
    clarificationRequest,
    setClarificationRequest,
    clearPreviewState,
    setActivePreviewId,
    composerRedirect,
    setComposerRedirect,
  } = useGlobalChat();
  const [composerPrefill, setComposerPrefill] = useState<Partial<ComposerSpec> | null>(null);
  // EDIT-mode composer: opens parallel to CREATE composer but with a different
  // form (EditComposerForm) and a different submit path (/api/v2/preview/edit).
  // Only one of (composerPrefill, editComposerSeed) is non-null at a time.
  const [editComposerSeed, setEditComposerSeed] = useState<EditComposerSeed | null>(null);
  const [editComposerError, setEditComposerError] = useState<string | undefined>(undefined);

  const router = useRouter();

  // Namespace localStorage by the signed-in user so switching accounts in the
  // same browser doesn't leak the previous user's session list/messages.
  const userKey = keys.userInfo?.email ?? "";

  const {
    sessions,
    activeSessionId,
    setActiveSessionId,
    createSession,
    deleteSession,
    updateSessionTitle,
    updateSessionTimestamp,
    pinSession,
  } = useGlobalChatSessions(userKey);

  const lastLoadedSessionIdRef = useRef<string | null>(null);

  // Load scope when activeSessionId changes
  useEffect(() => {
    if (!activeSessionId) return;

    const loaded = loadSessionScope(userKey, activeSessionId);
    if (loaded) {
      lastLoadedSessionIdRef.current = activeSessionId;
      if (loaded.workspaceCode) {
        setV2Scope(loaded.workspaceCode, loaded.adAccountId || undefined);
      } else {
        clearV2Scope();
      }
      setScope({
        workspaceCode: loaded.workspaceCode,
        gameSlug: loaded.gameSlug,
        adAccountIds: loaded.adAccountIds,
        campaignIds: loaded.campaignIds,
      });
    } else {
      lastLoadedSessionIdRef.current = activeSessionId;
      const defaultWorkspace = workspaceOptions[0]?.workspaceCode;
      const defaultAdAccount = defaultWorkspace
        ? adAccountOptionsByWorkspace[defaultWorkspace]?.[0]?.adAccountId
        : undefined;

      if (defaultWorkspace) {
        setV2Scope(defaultWorkspace, defaultAdAccount);
        setScope({
          workspaceCode: defaultWorkspace,
          gameSlug: null,
          adAccountIds: defaultAdAccount ? [defaultAdAccount] : [],
          campaignIds: [],
        });
      } else {
        clearV2Scope();
        setScope({
          workspaceCode: null,
          gameSlug: null,
          adAccountIds: [],
          campaignIds: [],
        });
      }
    }
  }, [
    activeSessionId,
    userKey,
    setScope,
    setV2Scope,
    clearV2Scope,
    workspaceOptions,
    adAccountOptionsByWorkspace,
  ]);

  // Save scope whenever it changes
  useEffect(() => {
    if (!activeSessionId) return;
    if (lastLoadedSessionIdRef.current !== activeSessionId) {
      // Guard against saving intermediate states during session switch
      return;
    }
    saveSessionScope(userKey, activeSessionId, {
      workspaceCode: scope.workspaceCode,
      adAccountId: adAccountId || null,
      gameSlug: scope.gameSlug,
      adAccountIds: scope.adAccountIds,
      campaignIds: scope.campaignIds,
    });
  }, [
    userKey,
    activeSessionId,
    scope.workspaceCode,
    scope.gameSlug,
    scope.adAccountIds,
    scope.campaignIds,
    adAccountId,
  ]);

  // ?newChat=1 is set by the Agents page "Use in chat" button so we land on
  // a fresh session (not the previously active one). We also allow
  // ?agent=<slug> and ?session=<id> bootstrap so external routes can force a
  // specialist or open a specific inbox thread before normal chat rendering.
  useEffect(() => {
    const bootstrap = parseChatBootstrapParams(new URLSearchParams(searchParams.toString()));
    if (!bootstrap.newChat && !bootstrap.agentId && !bootstrap.sessionId) return;

    if (bootstrap.agentId) {
      setActiveAgent(bootstrap.agentId);
    }
    if (bootstrap.sessionId) {
      setActiveSessionId(bootstrap.sessionId);
    } else if (bootstrap.newChat) {
      createSession();
    }
    router.replace("/v2/chat");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Updater form (not value form): an in-flight SSE stream captures this
  // callback at sendMessage call time and reuses it for every preview event
  // in the bundle. With the value form `previewArtifacts[id]` would be the
  // closure-captured snapshot from when streaming started — so a 2nd event
  // for the same preview_id (e.g. artifact_meta after list_preview) would
  // merge against null and wipe what the 1st event just wrote. The updater
  // closes over `prev` from the React setter, which is always fresh.
  const handlePreviewEvent = useCallback(
    (payload: CampaignManagePreviewEvent) => {
      upsertPreviewArtifact(payload.preview_id, (existing) =>
        mergeCampaignManagePreview(existing, payload),
      );
    },
    [upsertPreviewArtifact],
  );

  // Chat + composer now share the current thread id directly (activeSessionId)
  // so all preview/create/edit/publish actions stay on one session.
  const {
    messages,
    isStreaming,
    sendMessage,
    sendConfirmMessage,
    sendClarificationResponse,
    clearSession,
    abort,
    appendMessages,
    ensureAgentSession,
  } = useGlobalChatMessages({
    sessionId: activeSessionId,
    userKey,
    onTitleUpdate: updateSessionTitle,
    onTimestampUpdate: updateSessionTimestamp,
    onPreview: handlePreviewEvent,
  });

  // Preview state survives F5 per-session. On session switch / mount, hydrate
  // from localStorage (or reset to empty if none stored). justSwitchedRef
  // suppresses the save effect on the commit that follows a hydration so we
  // don't overwrite a session's storage with the previous session's state.
  const justSwitchedPreviewRef = useRef(true);
  useEffect(() => {
    const stored = loadPreviewState(userKey, activeSessionId);
    clearPreviewState();
    if (stored) {
      for (const [id, artifact] of Object.entries(stored.artifacts)) {
        upsertPreviewArtifact(id, artifact);
      }
      setActivePreviewId(stored.activeId);
    }
    justSwitchedPreviewRef.current = true;
  }, [activeSessionId, userKey, clearPreviewState, upsertPreviewArtifact, setActivePreviewId]);

  useEffect(() => {
    if (justSwitchedPreviewRef.current) {
      justSwitchedPreviewRef.current = false;
      return;
    }
    savePreviewState(userKey, activeSessionId, {
      artifacts: previewArtifacts,
      activeId: activePreviewId,
    });
  }, [previewArtifacts, activePreviewId, userKey, activeSessionId]);

  // Reset composer UI state when the user switches localStorage session
  // (new chat thread). Also clear the chat
  // input — a quick-action prefill left hanging in the old session
  // would otherwise bleed into the new one.
  useEffect(() => {
    setComposerOpen(false);
    setComposerPrefill(null);
    inputRef.current?.prefill("");
  }, [activeSessionId]);

  // Auto-focus the chat input on route mount and whenever a stream ends so
  // the operator can keep typing without re-clicking the textarea. Mirrors
  // C4 in handleNewChat — skip on mobile to avoid an uninvited soft-keyboard
  // popup.
  useEffect(() => {
    if (isMobile) return;
    if (isStreaming) return;
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [isStreaming, isMobile]);

  // Composer (structured form) and chat (agent brief-parse) are two
  // mutually exclusive entry paths. Once the user sends the first message
  // the agent is source of truth — collapse the composer so the preview
  // pane can render the agent's artifact / clarification thread.
  // Exception: when composer was opened from a composer_redirect CTA,
  // composerPrefill is set; the tool_result that emitted the CTA also
  // appends a message, which would otherwise auto-close the composer the
  // same frame it opens.
  useEffect(() => {
    if (messages.length > 0 && composerPrefill === null && editComposerSeed === null)
      setComposerOpen(false);
  }, [messages.length, composerPrefill, editComposerSeed]);

  const handleCreateComposer = (prefilled?: Partial<ComposerSpec>) => {
    clearPreviewState();
    setComposerPrefill(prefilled ?? null);
    setEditComposerSeed(null);
    setEditComposerError(undefined);
    setComposerOpen(true);
  };

  const handleEditComposer = (seed: EditComposerSeed) => {
    clearPreviewState();
    setComposerPrefill(null);
    setEditComposerSeed(seed);
    setEditComposerError(undefined);
    setComposerOpen(true);
  };

  const handleEditSubmit = async (body: Omit<ComposerEditRequest, "session_id" | "intent">) => {
    if (!editComposerSeed) return;
    // Prefer workspace/ad account from the redirect seed (cross-workspace EDIT)
    // and fall back to URL query params for same-workspace edits.
    const editWs = editComposerSeed.workspaceCode || workspaceCode;
    const editAd = editComposerSeed.adAccountId || adAccountId;
    if (!editWs || !editAd) {
      toast.error("Composer cần workspace + ad account trong scope /v2.");
      return;
    }
    let editSessionIdForTelemetry: string | null = null;
    let campaignPlatformIdForTelemetry: string | null = null;
    setComposerSubmitting(true);
    setEditComposerError(undefined);
    try {
      const accessToken = getAuthToken();
      let composerSessionId = await ensureAgentSession({
        workspaceCode: editWs,
        adAccountId: editAd,
      });
      if (composerSessionId !== activeSessionId) {
        addChatBreadcrumb("chat.composer_edit", "composer_edit.session_id_mismatch_override", {
          ui_session_id: activeSessionId,
          be_session_id: composerSessionId,
        });
      }
      const fullBody: ComposerEditRequest = {
        session_id: composerSessionId,
        intent: { summary: editComposerSeed.intent.summary, assumptions: [] },
        ...body,
        workspace_code: editWs,
        ad_account_id: editAd,
      };
      editSessionIdForTelemetry = fullBody.session_id;
      campaignPlatformIdForTelemetry = fullBody.campaign_ref.campaign_platform_id;
      let raw: unknown;
      try {
        raw = await submitComposerEdit(fullBody, { accessToken });
      } catch (err) {
        if (!isComposerSessionNotFoundError(err)) throw err;
        addChatBreadcrumb("chat.composer_edit", "composer_edit.session_recover_retry", {
          stale_session_id: fullBody.session_id,
          ui_session_id: activeSessionId,
          workspace_code: editWs,
          ad_account_id: editAd,
        });
        composerSessionId = await ensureAgentSession({
          workspaceCode: editWs,
          adAccountId: editAd,
          force: true,
        });
        fullBody.session_id = composerSessionId;
        editSessionIdForTelemetry = composerSessionId;
        raw = await submitComposerEdit(fullBody, { accessToken });
      }
      const payload = artifactOutToPayload(raw);
      if (!payload) {
        toast.error("Preview response không hợp lệ — BE trả sai shape.");
        return;
      }
      upsertPreviewArtifact(payload.previewId, payload);
      setActivePreviewId(payload.previewId);
      setComposerOpen(false);
      setEditComposerSeed(null);
    } catch (err) {
      const structured = readComposerEditStructuredError(err);
      if (structured?.code === "campaign_not_in_ad_account") {
        const campaignOwnerScope = structured.scope?.campaign_owner;
        const effectiveScope = structured.scope?.effective ?? {
          workspace_code: editWs,
          ad_account_id: editAd,
        };
        const ownerScopeLabel =
          campaignOwnerScope?.workspace_code || campaignOwnerScope?.ad_account_id
            ? `${campaignOwnerScope.workspace_code ?? "?"}/${campaignOwnerScope.ad_account_id ?? "?"}`
            : "scope của campaign";
        const effectiveScopeLabel =
          effectiveScope.workspace_code || effectiveScope.ad_account_id
            ? `${effectiveScope.workspace_code ?? "?"}/${effectiveScope.ad_account_id ?? "?"}`
            : `${editWs}/${editAd}`;
        const reasonSuffix =
          structured.reason === "campaign_owner_scope_mismatch"
            ? " (scope mismatch)"
            : structured.reason === "campaign_lookup_error"
              ? " (campaign lookup error)"
              : "";
        const message =
          `Campaign không thuộc ad account hiện tại${reasonSuffix}. ` +
          `Đang dùng ${effectiveScopeLabel}, campaign thuộc ${ownerScopeLabel}. ` +
          "Anh switch đúng workspace/ad account của campaign rồi submit lại nhé.";
        setEditComposerError(message);
        addChatBreadcrumb("chat.composer_edit", "composer_edit.scope_mismatch", {
          session_id: editSessionIdForTelemetry,
          campaign_platform_id: campaignPlatformIdForTelemetry,
          detail_code: structured.code,
          detail_reason: structured.reason,
          effective_scope: effectiveScope,
          campaign_owner_scope: campaignOwnerScope ?? null,
          session_scope: structured.scope?.session ?? null,
          body_scope: structured.scope?.body ?? null,
        });
        toast.error(message);
        return;
      }
      const message = err instanceof Error ? err.message : String(err);
      setEditComposerError(message);
      toast.error(`Composer edit failed: ${message}`);
    } finally {
      setComposerSubmitting(false);
    }
  };

  const handleComposerSubmit = async (spec: ComposerSpec) => {
    // Scope source of truth for composer submit:
    // 1) explicit values chosen in Composer Step 1 (spec.*),
    // 2) live composer scope state (onScopeChange),
    // 3) active /v2 scope as last fallback.
    // This prevents false-negative "missing scope" when /v2 chips are empty
    // but composer already has a valid cross-workspace selection.
    const submitWorkspaceCode = spec.workspace_code || composerScopeWs || workspaceCode;
    const hasExplicitComposerWorkspace = Boolean(spec.workspace_code || composerScope.workspace_code);
    const fallbackAdAccountId = hasExplicitComposerWorkspace ? "" : adAccountId;
    const submitAdAccountId = spec.ad_account_id || composerScopeAd || fallbackAdAccountId;
    if (!submitWorkspaceCode || !submitAdAccountId) {
      toast.error("Composer cần workspace + ad account trong scope /v2.");
      return;
    }
    setComposerSubmitting(true);
    try {
      const accessToken = getAuthToken();
      let composerSessionId = await ensureAgentSession({
        workspaceCode: submitWorkspaceCode,
        adAccountId: submitAdAccountId,
      });
      if (composerSessionId !== activeSessionId) {
        addChatBreadcrumb("chat.composer_create", "composer_create.session_id_mismatch_override", {
          ui_session_id: activeSessionId,
          be_session_id: composerSessionId,
        });
      }
      const labels = {
        gameName:
          keys.games?.find((g) => String(g.appNameID) === String(spec.game_id))?.appName ??
          gameOptions.find((g) => String(g.game_id) === String(spec.game_id))?.app_name,
        countryName: keys.countries
          ?.filter((c) => spec.country_codes.includes(c.code))
          .map((c) => c.name)
          .join(", "),
        appName: keys.apps?.find((a) => String(a.appCode) === String(spec.app_code))?.name,
        pageName: keys.pages?.find((p) => p.pageCode === spec.page_code)?.name,
        audienceNames: spec.saved_audience_ids.map(
          (id) => composerAudiences.find((a) => a.id === id)?.name ?? id,
        ),
      };
      let body = buildComposerCreateBody(
        composerSessionId,
        {
          ...spec,
          workspace_code: submitWorkspaceCode,
          ad_account_id: submitAdAccountId,
        },
        labels,
      );
      let raw: unknown;
      try {
        raw = await submitComposerCreate(body, { accessToken });
      } catch (err) {
        if (!isComposerSessionNotFoundError(err)) throw err;
        addChatBreadcrumb("chat.composer_create", "composer_create.session_recover_retry", {
          stale_session_id: body.session_id,
          ui_session_id: activeSessionId,
          workspace_code: submitWorkspaceCode,
          ad_account_id: submitAdAccountId,
        });
        composerSessionId = await ensureAgentSession({
          workspaceCode: submitWorkspaceCode,
          adAccountId: submitAdAccountId,
          force: true,
        });
        body = buildComposerCreateBody(
          composerSessionId,
          {
            ...spec,
            workspace_code: submitWorkspaceCode,
            ad_account_id: submitAdAccountId,
          },
          labels,
        );
        raw = await submitComposerCreate(body, { accessToken });
      }
      const payload = artifactOutToPayload(raw);
      if (!payload) {
        toast.error("Preview response không hợp lệ — BE trả sai shape.");
        return;
      }
      upsertPreviewArtifact(payload.previewId, payload);
      setActivePreviewId(payload.previewId);
      const turn = buildComposerTurn(spec, labels, payload.previewId);
      appendMessages([turn.user, turn.assistant]);
      setComposerOpen(false);
      setComposerPrefill(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(`Composer submit failed: ${message}`);
    } finally {
      setComposerSubmitting(false);
    }
  };

  // On session switch:
  //   - If previous session has ZERO messages → it's an abandoned draft,
  //     delete it (title doesn't matter; "+ New Chat" starts with the
  //     default "New chat" label but any empty slot is a draft).
  //   - If previous session still carries the default "New chat" label but
  //     has messages, backfill the title from the first user message so
  //     the sidebar doesn't show a row full of indistinguishable "New chat".
  // Both mutations defer with queueMicrotask so the sidebar re-renders
  // AFTER the active-session switch commit is flushed, otherwise React
  // visibly interleaves the removal with the active row swap and the
  // deleted slot briefly paints the neighbor's content.
  // Sweep leftover empty "New chat" drafts once, after sessions finish
  // hydrating from localStorage for the current user. Using a ref-guarded
  // flag instead of depending only on [userKey] avoids the previous bug
  // where the effect fired before `sessions` was populated and the sweep
  // saw an empty list.
  const sweptForUserRef = useRef<string>("");
  useEffect(() => {
    if (!userKey) return;
    if (sweptForUserRef.current === userKey) return;
    if (sessions.length === 0) return;
    sweptForUserRef.current = userKey;
    for (const s of sessions) {
      if (s.id === activeSessionId) continue;
      if (s.title !== "New chat") continue;
      if (loadGlobalSessionMessages(userKey, s.id).length > 0) continue;
      queueMicrotask(() => {
        deleteSession(s.id);
        deleteSessionScope(userKey, s.id);
      });
    }
  }, [userKey, sessions, activeSessionId, deleteSession]);

  const prevActiveRef = useRef(activeSessionId);
  useEffect(() => {
    const prev = prevActiveRef.current;
    prevActiveRef.current = activeSessionId;
    if (prev === activeSessionId) return;
    const prevSession = sessions.find((s) => s.id === prev);
    if (!prevSession) return;
    const prevMessages = loadGlobalSessionMessages(userKey, prev);
    if (prevMessages.length === 0) {
      queueMicrotask(() => {
        deleteSession(prev);
        deleteSessionScope(userKey, prev);
      });
      return;
    }
    if (prevSession.title === "New chat") {
      const firstUser = prevMessages.find((m) => m.role === "user");
      if (firstUser?.content) {
        const firstLine = firstUser.content.split("\n", 1)[0];
        queueMicrotask(() => updateSessionTitle(prev, firstLine.slice(0, 40)));
      }
    }
  }, [activeSessionId, sessions, userKey, deleteSession, updateSessionTitle]);

  const handleNewChat = () => {
    // Kill any in-flight stream bound to the old session before we switch —
    // otherwise the SSE loop keeps mutating messages after the new chat
    // renders, bleeding old chat's state into the one we just started.
    abort();
    clearAgent();
    createSession();
    clearPreviewState();
    requestAnimationFrame(() => {
      inputRef.current?.prefill("");
      // C4 — skip auto-focus on mobile so the soft keyboard doesn't pop up
      // unexpectedly when the operator just wanted a fresh chat surface.
      // Desktop still autofocuses for the keyboard-first flow.
      if (!isMobile) inputRef.current?.focus();
    });
  };

  const handleDeleteSession = (id: string) => {
    // If deleting the active session, jump to another session first so the
    // messages hook doesn't briefly load a ghost sessionId. Fall back to a
    // fresh session when the deleted one was the only row left.
    if (id === activeSessionId) {
      const next = sessions.find((s) => s.id !== id);
      if (next) setActiveSessionId(next.id);
      else createSession();
      clearPreviewState();
    }
    clearStoredPreviewState(userKey, id);
    deleteSessionScope(userKey, id);
    queueMicrotask(() => deleteSession(id));
  };

  const handleStop = () => abort();

  const handleConfirm = async (previewId: string) => {
    setIsConfirming(true);
    try {
      await sendConfirmMessage(previewId);
    } finally {
      setIsConfirming(false);
    }
  };

  // Walk messages once; aggregate every assistant turn's tool calls +
  // thinking blocks so the preview pane's IntentReceipt keeps the fields it
  // resolved in earlier turns (game/market/platform picked several
  // clarifications ago would otherwise disappear the moment the agent
  // emits a new turn with tool inputs that don't re-carry them).
  // AgentContextCard dedupes tools by name so the concatenation doesn't
  // make its chips noisy.
  const { lastAssistantMessage, agentContext, lastUserMessage } = useMemo(() => {
    const allTools: NonNullable<(typeof messages)[number]["toolCalls"]> = [];
    const allThinking: string[] = [];
    const allPrinciples: NonNullable<(typeof messages)[number]["citedPrinciples"]> = [];
    const allCases: NonNullable<(typeof messages)[number]["citedCases"]> = [];
    const allMemoryRecalls: NonNullable<(typeof messages)[number]["memoryRecalls"]> = [];
    let lastAssistant: (typeof messages)[number] | undefined;
    let lastUser: (typeof messages)[number] | undefined;
    for (const m of messages) {
      if (m.role === "assistant") {
        if (m.toolCalls?.length) allTools.push(...m.toolCalls);
        if (m.thinkingBlocks?.length) allThinking.push(...m.thinkingBlocks);
        if (m.citedPrinciples?.length) allPrinciples.push(...m.citedPrinciples);
        if (m.citedCases?.length) allCases.push(...m.citedCases);
        if (m.memoryRecalls?.length) allMemoryRecalls.push(...m.memoryRecalls);
        lastAssistant = m;
      } else if (m.role === "user") {
        lastUser = m;
      }
    }
    return {
      lastAssistantMessage: lastAssistant?.content,
      agentContext: {
        tools: allTools,
        thinkingBlocks: allThinking,
        principles: allPrinciples,
        cases: allCases,
        memoryRecalls: allMemoryRecalls,
      },
      lastUserMessage: lastUser?.content ?? "",
    };
  }, [messages]);

  const lastActionableUserMessage = useMemo(
    () => getLastActionableUserMessage(messages),
    [messages],
  );

  const handleRebuild = () => {
    if (lastActionableUserMessage) sendMessage(lastActionableUserMessage);
  };

  const handleClearChat = () => {
    clearSession();
    clearPreviewState();
    setComposerOpen(false);
    setComposerPrefill(null);
    setEditComposerSeed(null);
    setEditComposerError(undefined);
  };

  // Pagination Prev/Next buttons in ChatPreviewList send these exact phrases
  // back through the agent — agent prompt rule 2 in the BE spec parses them,
  // looks up the most recent list_preview bundle's filters + offset, and
  // re-calls chat_first_list_campaigns with the new offset. Phrases are
  // fixed (vs free-form "trang sau") to avoid intent ambiguity from button
  // clicks; user typing other phrasings still works because the agent prompt
  // accepts the variants too.
  const handlePageNav = useCallback(
    (direction: "next" | "prev") => {
      sendMessage(direction === "next" ? "Show next page" : "Show previous page");
    },
    [sendMessage],
  );

  // Dispatched by ChatPreviewList row actions. Edit/Duplicate/Pause go back
  // through the agent (sendMessage) so the chat thread carries the audit
  // trail and the agent reuses its existing tool flow. View on FB is a pure
  // browser hop — no agent work, no chat side-effect.
  const handleListRowAction = useCallback(
    (campaignId: string, action: CampaignListRowAction, scope?: CampaignListRowScope) => {
      const scopeAdAccountId = scope?.ad_account_id || adAccountId;
      switch (action) {
        case "edit":
          sendMessage(buildCampaignListActionMessage(campaignId, action, scope));
          return;
        case "duplicate":
          sendMessage(buildCampaignListActionMessage(campaignId, action, scope));
          return;
        case "pause":
        case "use_as_target":
          sendMessage(buildCampaignListActionMessage(campaignId, action, scope));
          return;
        case "view_fb": {
          const businessId = process.env.NEXT_PUBLIC_BUSINESS_ID ?? "";
          if (!scopeAdAccountId) return;
          const url =
            `https://adsmanager.facebook.com/adsmanager/manage/campaigns` +
            `?act=${scopeAdAccountId}&business_id=${businessId}&global_scope_id=${businessId}` +
            `&selected_campaign_ids=${campaignId}`;
          window.open(url, "_blank", "noopener,noreferrer");
          return;
        }
      }
    },
    [sendMessage, adAccountId],
  );

  const bundle = activePreviewId ? (previewArtifacts[activePreviewId] ?? null) : null;
  // BE emits queue_group_id: 0 when queue creation fails. Treat it as
  // undefined so the published-card gate / confirm-state derivation don't
  // mistake the failure for a successful publish.
  const rawQueueGroupId = bundle?.queueResult?.queue_group_id;
  const queueGroupId = rawQueueGroupId && rawQueueGroupId > 0 ? rawQueueGroupId : undefined;
  const lastErrorMeta = useMemo(() => {
    const last = messages[messages.length - 1];
    return last?.role === "assistant" ? last.errorMeta : undefined;
  }, [messages]);

  // Filter by workspace.manageGames / manageCountries to match tool-mode
  // campaign-creator (src/components/layout/pages/campaign-creator/home.tsx
  // lines 164-181). Fall back to unfiltered lists if workspace hasn't
  // hydrated yet so the user sees *something* instead of a blank list.
  const composerGames = useMemo(
    () =>
      hasCrossWorkspaceScope && gameOptions.length > 0
        ? gameOptions.map((g) => ({ id: String(g.game_id), name: g.app_name }))
        : selectComposerGames(keys).map((g) => ({ id: String(g.id), name: g.name })),
    [hasCrossWorkspaceScope, gameOptions, keys],
  );
  const composerCountries = useMemo(() => selectComposerCountries(keys), [keys]);
  const composerAdsetBudgetLimit = useMemo(() => {
    const raw = keys.limits?.find((limit) => limit.code === "adset_budget")?.maxValue;
    const cents = Number(raw ?? 300_00);
    return Number.isFinite(cents) && cents > 0 ? cents / 100 : 300;
  }, [keys.limits]);
  // Composer-driven scope. Initialized from the session defaults but can be
  // overridden by the user via the Step 1 picker (Sprint 6 W3 cross-
  // workspace flow). useComposerCatalog re-runs when this state changes,
  // so apps/pages/games/countries/audiences refresh for the picked scope.
  const [composerScope, setComposerScope] = useState<{
    workspace_code: string;
    ad_account_id: string;
  }>(() => ({ workspace_code: workspaceCode || "", ad_account_id: adAccountId || "" }));
  const composerHasWorkspaceOverride = Boolean(composerScope.workspace_code);
  const composerScopeWs = composerScope.workspace_code || workspaceCode;
  const composerScopeAd = composerScope.ad_account_id || (composerHasWorkspaceOverride ? "" : adAccountId);
  const {
    audiences: composerAudiences,
    games: composerScopedGames,
    apps: composerApps,
    pages: composerPages,
    audiencesLoading: composerAudiencesLoading,
    adAccounts: composerAdAccounts,
    workspaces: composerWorkspaces,
  } = useComposerCatalog(composerScopeWs, composerScopeAd);
  const resolvedComposerGames = useMemo(
    () => (composerScopedGames.length > 0 ? composerScopedGames : composerGames),
    [composerGames, composerScopedGames],
  );
  const handleComposerScopeChange = useCallback(
    (next: { workspace_code: string; ad_account_id: string }) => {
      setComposerScope((prev) =>
        prev.workspace_code === next.workspace_code && prev.ad_account_id === next.ad_account_id
          ? prev
          : next,
      );
    },
    [],
  );

  useKeyboardShortcut({ key: "k", meta: true }, handleNewChat);
  useKeyboardShortcut({ key: "/", meta: true }, () => setHelpOpen((v) => !v));

  return (
    <SidebarProvider>
      <ChatSidebar
        sessions={sessions}
        activeId={activeSessionId}
        onSelect={setActiveSessionId}
        onNew={handleNewChat}
        onDelete={handleDeleteSession}
        onTogglePin={pinSession}
        onRename={updateSessionTitle}
      />
      <SidebarInset className="h-svh overflow-hidden">
        <div ref={chatContainerRef} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <ResizablePanelGroup direction="horizontal" className="flex-1 min-h-0">
            <ResizablePanel
              defaultSize={isMobile ? 100 : 70}
              minSize={isMobile ? 60 : 40}
              className="min-h-0"
            >
              <ChatThread
                title={sessions.find((s) => s.id === activeSessionId)?.title ?? "New chat"}
                messages={messages}
                sessionId={activeSessionId}
                isStreaming={isStreaming}
                clarification={clarificationRequest}
                composerRedirect={composerRedirect}
                lastUserMessage={lastUserMessage}
                onSend={sendMessage}
                onStop={handleStop}
                onNewChat={handleNewChat}
                onClearSession={handleClearChat}
                onOpenHelp={() => setHelpOpen(true)}
                onClarificationSubmit={(rid, label, value) => {
                  setClarificationRequest(null);
                  sendClarificationResponse(rid, label, value);
                }}
                onClarificationCancel={() => setClarificationRequest(null)}
                onComposerRedirectOpen={(redirect) => {
                  setComposerRedirect(null);
                  if (redirect.mode === "EDIT") {
                    const seed = mapRedirectToEditSeed(redirect);
                    if (!seed) {
                      toast.error("Không lấy được state campaign — anh thử lại nhé.");
                      return;
                    }
                    handleEditComposer(seed);
                    return;
                  }
                  handleCreateComposer(mapRedirectPrefillToComposerSpec(redirect.prefilled));
                }}
                onRetry={handleRebuild}
                inputRef={inputRef}
                onOpenComposer={() => handleCreateComposer()}
                chipArea={
                  <div className="flex flex-wrap items-center gap-2 px-3 py-2">
                    <AgentChip />
                    <ScopeChips
                      hasActiveSession={messages.length > 0}
                      onSessionReset={handleNewChat}
                    />
                  </div>
                }
                headerExtras={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={togglePreviewPane}
                    aria-label={previewCollapsed ? "Show preview pane" : "Hide preview pane"}
                    title={previewCollapsed ? "Show preview pane" : "Hide preview pane"}
                  >
                    {previewCollapsed ? <PanelRightOpenIcon /> : <PanelRightCloseIcon />}
                  </Button>
                }
              />
            </ResizablePanel>
            <ResizableHandle
              withHandle
              className={previewCollapsed || isMobile ? "hidden" : undefined}
            />
            <ResizablePanel
              ref={previewPanelRef}
              defaultSize={isMobile ? 0 : 30}
              minSize={isMobile ? 40 : 20}
              maxSize={isMobile ? 100 : 55}
              collapsible
              collapsedSize={0}
              onCollapse={() => {
                setPreviewCollapsed(true);
                if (autoPanelTransitionRef.current === "collapse") {
                  autoPanelTransitionRef.current = null;
                  return;
                }
                autoCollapsedByWidthRef.current = false;
                manualPreviewExpandedRef.current = false;
              }}
              onExpand={() => {
                setPreviewCollapsed(false);
                if (autoPanelTransitionRef.current === "expand") {
                  autoPanelTransitionRef.current = null;
                  return;
                }
                autoCollapsedByWidthRef.current = false;
                manualPreviewExpandedRef.current =
                  chatContainerWidth <= PREVIEW_AUTO_COLLAPSE_WIDTH;
              }}
              className="min-h-0"
            >
              <ChatPreviewPane
                bundle={bundle}
                isConfirming={isConfirming}
                confirmErrorMessage={lastErrorMeta?.rawMessage}
                queueGroupId={queueGroupId}
                workspaceCode={workspaceCode}
                adAccountId={adAccountId}
                lastAssistantMessage={lastAssistantMessage}
                agentContext={agentContext}
                composerOpen={composerOpen}
                composerSubmitting={composerSubmitting}
                composerAudiencesLoading={composerAudiencesLoading}
                agentActive={isStreaming && !clarificationRequest}
                games={resolvedComposerGames}
                countries={composerCountries}
                apps={composerApps}
                pages={composerPages}
                audiences={composerAudiences}
                composerAdsetBudgetLimit={composerAdsetBudgetLimit}
                composerPersistenceKey={
                  userKey && activeSessionId ? `${userKey}:${activeSessionId}` : undefined
                }
                composerWorkspaces={composerWorkspaces}
                composerAdAccounts={composerAdAccounts}
                onComposerScopeChange={handleComposerScopeChange}
                composerPrefill={composerPrefill}
                editComposerSeed={editComposerSeed}
                editComposerError={editComposerError}
                onComposerSubmit={handleComposerSubmit}
                onEditComposerSubmit={handleEditSubmit}
                onComposerClose={() => {
                  setComposerOpen(false);
                  setComposerPrefill(null);
                  setEditComposerSeed(null);
                  setEditComposerError(undefined);
                }}
                onConfirm={handleConfirm}
                onRebuild={handleRebuild}
                onDiscard={clearPreviewState}
                onListRowAction={handleListRowAction}
                onPageNav={handlePageNav}
                onSendChatMessage={sendMessage}
              />
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </SidebarInset>

      <KeyboardHelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </SidebarProvider>
  );
}
