import type { AgentId } from "@/lib/types/agent-objects";
import type {
  ChatMessage,
  ServerChatMessage,
  ServerSessionHistoryResponse,
} from "../chat-types";
import { fetchWithRetry } from "./network-errors";

/**
 * Map a single BE message into the client `ChatMessage` shape. Optional fields
 * are dropped (not emitted as empty arrays) so the renderer's existence checks
 * stay clean.
 */
export function serverToClientMessage(m: ServerChatMessage): ChatMessage {
  const out: ChatMessage = {
    role: m.role,
    content: m.content ?? "",
    createdAt: m.created_at,
  };
  if (m.tool_calls && m.tool_calls.length > 0) {
    out.toolCalls = m.tool_calls.map((t) => ({
      name: t.name,
      input: t.input,
      result: t.result,
    }));
  }
  if (m.thinking_blocks && m.thinking_blocks.length > 0) {
    out.thinkingBlocks = [...m.thinking_blocks];
  }
  // BE stores agent attribution in metadata.agent_id (PRD-06 SSE parity).
  // Surface it as respondedByAgentId so the "replied by X" badge restores.
  if (m.metadata?.agent_id) {
    out.respondedByAgentId = m.metadata.agent_id as AgentId;
  }
  if (m.metadata && (m.metadata.queue_ref || m.metadata.campaign_manage_url)) {
    out.metadata = {
      queue_ref: m.metadata.queue_ref,
      campaign_manage_url: m.metadata.campaign_manage_url,
    };
  }
  return out;
}

export type FetchSessionHistoryParams = {
  baseUrl: string;
  sessionId: string;
  accessToken: string;
  signal?: AbortSignal;
};

/**
 * GET /api/v2/sessions/{id}/messages — server-side chat history. Returns `[]`
 * for 404 (BE doesn't know this session → treat as fresh). Throws for other
 * non-OK responses so the caller can decide whether to surface auth UX or
 * stay silent.
 */
export async function fetchSessionHistory(
  params: FetchSessionHistoryParams,
): Promise<ChatMessage[]> {
  const { baseUrl, sessionId, accessToken, signal } = params;
  const url = `${baseUrl}/sessions/${encodeURIComponent(sessionId)}/messages`;
  const res = await fetchWithRetry(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
    signal,
  });
  if (res.status === 404) return [];
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const payload = (await res.json()) as ServerSessionHistoryResponse;
  if (!payload?.messages || !Array.isArray(payload.messages)) return [];
  return payload.messages.map(serverToClientMessage);
}
