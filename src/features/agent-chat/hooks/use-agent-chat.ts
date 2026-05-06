"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useSearchParams } from "next/navigation";

import { getListAssetsApi } from "@/lib/api";
import { getAuthToken } from "@/lib/utils";

import { useKeys } from "@/providers/keys-provider";

import type { ChatMessage, SubAgent } from "../agent-chat-types";

import { loadSessionMessages, saveSessionMessages } from "./use-agent-chat-sessions";

const MAX_MESSAGES = 20;

/** Drop the oldest messages when over the cap */
function trimMessages(messages: ChatMessage[]): ChatMessage[] {
  if (messages.length <= MAX_MESSAGES) return messages;
  return messages.slice(messages.length - MAX_MESSAGES);
}

interface UseAgentChatOptions {
  sessionId: string;
  onTitleUpdate?: (id: string, title: string) => void;
  onTimestampUpdate?: (id: string) => void;
}

export function useAgentChat({ sessionId, onTitleUpdate, onTimestampUpdate }: UseAgentChatOptions) {
  const searchParams = useSearchParams();
  const { keys } = useKeys();

  // Ad account from URL param or first managed account in workspace. Empty
  // query params (`adAccountId=`) should behave like missing params so deep
  // links still recover from the workspace defaults.
  const adAccountId = searchParams.get("adAccountId")?.trim() || keys.workspace?.manageAdAccounts?.[0]?.id || "";
  const workspaceCode = searchParams.get("workspaceCode")?.trim() || keys.workspace?.workspaceCode || "";

  // Load top 20 recent assets for current ad account
  const [recentAssets, setRecentAssets] = useState<Array<{ code: string; name: string; type: string }>>([]);
  useEffect(() => {
    if (!workspaceCode || !adAccountId) return;
    getListAssetsApi({ workspaceCode, adAccountId, limit: 20, view: "shared" })
      .then((res) => {
        const items = res?.data?.records ?? res?.data?.items ?? res?.items ?? [];
        setRecentAssets(
          items.map((a: any) => ({
            code: a.asset_code ?? a.assetCode ?? "",
            name: a.asset_name ?? a.assetName ?? "",
            type: a.asset_type ?? a.assetType ?? "",
          })),
        );
      })
      .catch(() => setRecentAssets([]));
  }, [workspaceCode, adAccountId]);

  // Build workspace context from keys-provider (pre-loaded at login)
  const workspaceContext = {
    games: (keys.games ?? []).map((g) => ({ id: g.appNameID, name: g.appName })),
    apps: (keys.apps ?? []).map((a) => ({
      code: a.appCode,
      name: a.name,
      platform: a.platform,
      application_id: a.applicationId,
      have_event: a.haveEvent,
    })),
    pages: (keys.pages ?? []).map((p) => ({
      code: p.pageCode,
      name: p.name,
      page_id: p.pageId,
      instagram_user_id: p.instagramUserId,
    })),
    countries: (keys.countries ?? []).map((c) => ({ code: c.code, name: c.name })),
    limits: keys.limits ?? [],
    ad_accounts: (keys.workspace?.manageAdAccounts ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
    })),
    assets: recentAssets,
  };

  const [messages, setMessages] = useState<ChatMessage[]>(() => loadSessionMessages(sessionId));
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const agentSessionRef = useRef<string | null>(null); // Claude Agent SDK session ID for resume

  // Reload messages when sessionId changes
  useEffect(() => {
    setMessages(loadSessionMessages(sessionId));
    agentSessionRef.current = null; // reset agent session for new chat
  }, [sessionId]);

  // Persist messages to localStorage when streaming finishes
  useEffect(() => {
    if (!isStreaming && messages.length > 0) {
      saveSessionMessages(sessionId, messages);
    }
  }, [isStreaming, sessionId, messages]);

  const clearSession = useCallback(() => {
    saveSessionMessages(sessionId, []);
    setMessages([]);
  }, [sessionId]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (isStreaming) return;

      const userMsg: ChatMessage = { role: "user", content: text };
      if (!workspaceCode || !adAccountId) {
        const history = trimMessages([
          ...messages,
          userMsg,
          {
            role: "assistant",
            content: "Composer cần workspace và ad account hợp lệ. Vui lòng chọn ad account rồi thử lại.",
          },
        ]);
        setMessages(history);
        if (messages.length === 0 && onTitleUpdate) {
          onTitleUpdate(sessionId, text.slice(0, 40));
        }
        onTimestampUpdate?.(sessionId);
        return;
      }

      const history = trimMessages([...messages, userMsg]);
      setMessages(history);
      setIsStreaming(true);

      // Auto-title from first user message
      const isFirstMessage = messages.length === 0;
      if (isFirstMessage && onTitleUpdate) {
        onTitleUpdate(sessionId, text.slice(0, 40));
      }

      const outgoing = history.slice(0, -1).map(({ role, content }) => ({ role, content }));

      setMessages([
        ...history,
        {
          role: "assistant",
          content: "",
          toolCalls: [],
          thinkingBlocks: [],
          subAgents: [],
          isStreaming: true,
        },
      ]);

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
            ...{ ad_account_id: adAccountId, workspace_code: workspaceCode },
            workspace_context: workspaceContext,
            ...(agentSessionRef.current ? { session_id: agentSessionRef.current } : {}),
          }),
          signal: abortRef.current.signal,
        });

        if (!res.ok) {
          throw new Error(`Server error (${res.status}).`);
        }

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
            try {
              event = JSON.parse(jsonStr);
            } catch {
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
                  // Skip if the chunk is a full re-send of already-accumulated content
                  // (backend may send complete content as a final text event)
                  if (chunk.length > 0 && last.content.length > 0 && chunk.startsWith(last.content)) {
                    return [...rest, { ...last, content: chunk }];
                  }
                  return [...rest, { ...last, content: last.content + chunk }];
                }

                case "thinking":
                  return [
                    ...rest,
                    { ...last, thinkingBlocks: [...(last.thinkingBlocks ?? []), event.content as string] },
                  ];

                case "tool_use":
                  return [
                    ...rest,
                    {
                      ...last,
                      toolCalls: [
                        ...(last.toolCalls ?? []),
                        {
                          name: event.name as string,
                          input: event.input as Record<string, unknown> | undefined,
                          isRunning: true,
                        },
                      ],
                    },
                  ];

                case "tool_result":
                case "tool_result_user": {
                  const tools = [...(last.toolCalls ?? [])];
                  const runningIdx = tools.findLastIndex((t) => t.isRunning);
                  if (runningIdx !== -1) {
                    const raw = event.type === "tool_result_user" ? event.data : event.content;
                    tools[runningIdx] = {
                      ...tools[runningIdx],
                      result: typeof raw === "string" ? raw : JSON.stringify(raw),
                      isRunning: false,
                    };
                  }
                  return [...rest, { ...last, toolCalls: tools }];
                }

                case "task_started":
                  return [
                    ...rest,
                    {
                      ...last,
                      subAgents: [
                        ...(last.subAgents ?? []),
                        {
                          taskId: event.task_id as string,
                          description: event.description as string | undefined,
                          status: "running" as const,
                        },
                      ],
                    },
                  ];

                case "task_progress": {
                  const agents = [...(last.subAgents ?? [])];
                  const idx = agents.findIndex((a) => a.taskId === event.task_id);
                  if (idx !== -1) {
                    agents[idx] = {
                      ...agents[idx],
                      lastTool: event.last_tool as string | undefined,
                      tokens: event.tokens as number | undefined,
                    };
                  }
                  return [...rest, { ...last, subAgents: agents }];
                }

                case "task_done": {
                  const agents = [...(last.subAgents ?? [])];
                  const idx = agents.findIndex((a) => a.taskId === event.task_id);
                  if (idx !== -1) {
                    agents[idx] = {
                      ...agents[idx],
                      status: event.status as SubAgent["status"],
                      summary: event.summary as string | undefined,
                    };
                  }
                  return [...rest, { ...last, subAgents: agents }];
                }

                case "error":
                  return [
                    ...rest,
                    { ...last, content: (event.message as string) ?? "An error occurred.", isStreaming: false },
                  ];

                case "result": {
                  // Capture agent session ID for resume on next message
                  if (event.session_id) {
                    agentSessionRef.current = event.session_id as string;
                  }
                  // Mark all remaining running tools as done
                  const finalTools = last.toolCalls?.map((t) => (t.isRunning ? { ...t, isRunning: false } : t));
                  const completed = {
                    ...last,
                    isStreaming: false,
                    toolCalls: finalTools,
                    resultMeta: {
                      costUsd: event.cost_usd as number | undefined,
                      turns: event.turns as number | undefined,
                      durationMs: event.duration_ms as number | undefined,
                      isError: event.is_error as boolean | undefined,
                      sessionId: event.session_id as string | undefined,
                    },
                  };
                  const final = [...rest, completed];
                  onTimestampUpdate?.(sessionId);
                  return final;
                }

                default:
                  return prev;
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
    },
    [isStreaming, messages, sessionId, onTitleUpdate, onTimestampUpdate, adAccountId, workspaceCode],
  );

  return { messages, isStreaming, sendMessage, clearSession };
}
