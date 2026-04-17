"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getListAssetsApi } from "@/lib/api";
import { getAuthToken } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { resolveErrorMessage } from "@/lib/agent/error-messages";
import type { ChatMessage, SubAgent } from "./chat-types";
import type { CampaignManagePreviewEvent, ClarificationRequest, GlobalChatAgentContext } from "./global-chat-contract";
import { useGlobalChat } from "./GlobalChatContext";
import { loadGlobalSessionMessages, saveGlobalSessionMessages } from "./global-chat-sessions";

const MAX_MESSAGES = 20;
const CONFIRM_PUBLISH_MESSAGE = "Xác nhận publish preview";

function trimMessages(messages: ChatMessage[]): ChatMessage[] {
  if (messages.length <= MAX_MESSAGES) return messages;
  return messages.slice(messages.length - MAX_MESSAGES);
}

interface UseGlobalChatMessagesOptions {
  sessionId: string;
  onTitleUpdate?: (id: string, title: string) => void;
  onTimestampUpdate?: (id: string) => void;
  agentContext?: GlobalChatAgentContext | null;
  onPreview?: (payload: CampaignManagePreviewEvent) => void;
}

export function useGlobalChatMessages({
  sessionId,
  onTitleUpdate,
  onTimestampUpdate,
  agentContext,
  onPreview,
}: UseGlobalChatMessagesOptions) {
  const searchParams = useSearchParams();
  const { keys } = useKeys();
  const {
    setActivePreviewId,
    setClarificationRequest,
  } = useGlobalChat();

  const adAccountId = searchParams.get("adAccountId") ?? keys.workspace?.manageAdAccounts?.[0]?.id ?? "";
  const workspaceCode = searchParams.get("workspaceCode") ?? keys.workspace?.workspaceCode ?? "";

  const [recentAssets, setRecentAssets] = useState<Array<{ code: string; name: string; type: string }>>([]);
  useEffect(() => {
    if (!workspaceCode || !adAccountId) return;
    getListAssetsApi({ workspaceCode, adAccountId, limit: 20, view: "shared" })
      .then((res) => {
        const items = res?.data?.records ?? res?.data?.items ?? res?.items ?? [];
        setRecentAssets(items.map((a: any) => ({
          code: a.asset_code ?? a.assetCode ?? "",
          name: a.asset_name ?? a.assetName ?? "",
          type: a.asset_type ?? a.assetType ?? "",
        })));
      })
      .catch(() => setRecentAssets([]));
  }, [workspaceCode, adAccountId]);

  const workspaceContext = useMemo(() => ({
    games: (keys.games ?? []).map((g) => ({ id: g.appNameID, name: g.appName })),
    apps: (keys.apps ?? []).map((a) => ({
      code: a.appCode, name: a.name, platform: a.platform,
      application_id: a.applicationId, have_event: a.haveEvent,
    })),
    pages: (keys.pages ?? []).map((p) => ({
      code: p.pageCode, name: p.name, page_id: p.pageId, instagram_user_id: p.instagramUserId,
    })),
    countries: (keys.countries ?? []).map((c) => ({ code: c.code, name: c.name })),
    limits: keys.limits ?? [],
    ad_accounts: (keys.workspace?.manageAdAccounts ?? []).map((a) => ({ id: a.id, name: a.name, type: a.type })),
    assets: recentAssets,
  }), [keys.apps, keys.countries, keys.games, keys.limits, keys.pages, keys.workspace?.manageAdAccounts, recentAssets]);

  const [messages, setMessages] = useState<ChatMessage[]>(() => loadGlobalSessionMessages(sessionId));
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const agentSessionRef = useRef<string | null>(null);

  useEffect(() => {
    setMessages(loadGlobalSessionMessages(sessionId));
    agentSessionRef.current = null;
  }, [sessionId]);

  useEffect(() => {
    if (!isStreaming && messages.length > 0) {
      saveGlobalSessionMessages(sessionId, messages);
    }
  }, [isStreaming, sessionId, messages]);

  const clearSession = useCallback(() => {
    saveGlobalSessionMessages(sessionId, []);
    setMessages([]);
  }, [sessionId]);

  const sendMessage = useCallback(async (
    text: string,
    options?: {
      lastPreviewId?: string;
      clarificationResponse?: { request_id: string; choice: string };
    },
  ) => {
    const lastPreviewId = options?.lastPreviewId;
    const clarificationResponse = options?.clarificationResponse;
    if (isStreaming) return;

    const userMsg: ChatMessage = { role: "user", content: text };
    const history = trimMessages([...messages, userMsg]);
    setMessages(history);
    setIsStreaming(true);

    const isFirstMessage = messages.length === 0;
    if (isFirstMessage && onTitleUpdate) {
      onTitleUpdate(sessionId, text.slice(0, 40));
    }

    const outgoing = history.slice(0, -1).map(({ role, content }) => ({ role, content }));

    setMessages([...history, {
      role: "assistant", content: "", toolCalls: [], thinkingBlocks: [], subAgents: [], isStreaming: true,
    }]);

    abortRef.current = new AbortController();

    try {
      const accessToken = getAuthToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

      const res = await fetch(`${process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API}/api/v1/agent/chat`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          message: text,
          messages: outgoing,
          game: null,
          ad_account_id: adAccountId,
          workspace_code: workspaceCode,
          workspace_context: workspaceContext,
          ...(lastPreviewId ? { last_preview_id: lastPreviewId } : {}),
          ...(clarificationResponse ? { clarification_response: clarificationResponse } : {}),
          ...(agentContext?.pageContext
            ? {
                agent_context: {
                  domain: "campaign_manage" as const,
                  version: "v1" as const,
                  page: agentContext.pageContext,
                  ...(agentContext.pageContext.dirty && agentContext.draftContext
                    ? { draft: agentContext.draftContext }
                    : {}),
                },
              }
            : {}),
          ...(agentSessionRef.current ? { session_id: agentSessionRef.current } : {}),
        }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) throw new Error(`Server error (${res.status}).`);

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("No response stream.");

      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;
          let event: Record<string, any>;
          try { event = JSON.parse(jsonStr); } catch { continue; }

          if (event.type === "preview" && event.preview?.kind) {
            const previewEvent = event.preview as CampaignManagePreviewEvent;
            setActivePreviewId(previewEvent.preview_id);
            onPreview?.(previewEvent);
            continue;
          }

          if (event.type === "clarification_request" && event.request) {
            setClarificationRequest(event.request as ClarificationRequest);
            continue;
          }

          setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (!last || last.role !== "assistant") return prev;
            const rest = prev.slice(0, -1);

            switch (event.type) {
              case "text":
              case "stream_delta": {
                const chunk = (event.content ?? "") as string;
                if (chunk.length > 0 && last.content.length > 0 && chunk.startsWith(last.content)) {
                  return [...rest, { ...last, content: chunk }];
                }
                return [...rest, { ...last, content: last.content + chunk }];
              }
              case "thinking":
                return [...rest, { ...last, thinkingBlocks: [...(last.thinkingBlocks ?? []), event.content as string] }];
              case "tool_use":
                return [...rest, { ...last, toolCalls: [...(last.toolCalls ?? []), { name: event.name as string, input: event.input as Record<string, unknown> | undefined, isRunning: true }] }];
              case "tool_result":
              case "tool_result_user": {
                const tools = [...(last.toolCalls ?? [])];
                const runningIdx = tools.findLastIndex((t) => t.isRunning);
                if (runningIdx !== -1) {
                  const raw = event.type === "tool_result_user" ? event.data : event.content;
                  tools[runningIdx] = { ...tools[runningIdx], result: typeof raw === "string" ? raw : JSON.stringify(raw), isRunning: false };
                }
                return [...rest, { ...last, toolCalls: tools }];
              }
              case "task_started":
                return [...rest, { ...last, subAgents: [...(last.subAgents ?? []), { taskId: event.task_id as string, description: event.description as string | undefined, status: "running" as const }] }];
              case "task_progress": {
                const agents = [...(last.subAgents ?? [])];
                const idx = agents.findIndex((a) => a.taskId === event.task_id);
                if (idx !== -1) agents[idx] = { ...agents[idx], lastTool: event.last_tool as string | undefined, tokens: event.tokens as number | undefined };
                return [...rest, { ...last, subAgents: agents }];
              }
              case "task_done": {
                const agents = [...(last.subAgents ?? [])];
                const idx = agents.findIndex((a) => a.taskId === event.task_id);
                if (idx !== -1) agents[idx] = { ...agents[idx], status: event.status as SubAgent["status"], summary: event.summary as string | undefined };
                return [...rest, { ...last, subAgents: agents }];
              }
              case "error": {
                const code = event.code as string | undefined;
                const rawMessage = event.message as string | undefined;
                const resolved = code
                  ? resolveErrorMessage(code, rawMessage)
                  : { message: rawMessage ?? "An error occurred.", retryable: false };
                return [...rest, {
                  ...last,
                  content: resolved.message,
                  errorMeta: { code, hint: resolved.hint, retryable: resolved.retryable, rawMessage },
                  isStreaming: false,
                }];
              }
              case "result": {
                if (event.session_id) agentSessionRef.current = event.session_id as string;
                const finalTools = last.toolCalls?.map((t) => (t.isRunning ? { ...t, isRunning: false } : t));
                const completed = { ...last, isStreaming: false, toolCalls: finalTools, resultMeta: { costUsd: event.cost_usd as number | undefined, turns: event.turns as number | undefined, durationMs: event.duration_ms as number | undefined, isError: event.is_error as boolean | undefined, sessionId: event.session_id as string | undefined } };
                onTimestampUpdate?.(sessionId);
                return [...rest, completed];
              }
              default: return prev;
            }
          });
        }
      }
    } catch (err: unknown) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      if (isAbort) return;
      const message = err instanceof Error ? err.message : "Connection failed. Please try again.";
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant" && last.isStreaming) {
          return [...prev.slice(0, -1), { role: "assistant", content: message, isStreaming: false }];
        }
        return [...prev, { role: "assistant", content: message }];
      });
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }, [isStreaming, messages, sessionId, onTitleUpdate, onTimestampUpdate, adAccountId, agentContext, onPreview, workspaceCode, workspaceContext, setActivePreviewId, setClarificationRequest]);

  const sendConfirmMessage = useCallback(
    (previewId: string) => sendMessage(CONFIRM_PUBLISH_MESSAGE, { lastPreviewId: previewId }),
    [sendMessage],
  );

  const sendClarificationResponse = useCallback(
    (requestId: string, choiceLabel: string, choiceId: string) =>
      sendMessage(choiceLabel, { clarificationResponse: { request_id: requestId, choice: choiceId } }),
    [sendMessage],
  );

  return { messages, isStreaming, sendMessage, sendConfirmMessage, sendClarificationResponse, clearSession };
}
