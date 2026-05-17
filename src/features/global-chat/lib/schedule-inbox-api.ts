import { generateBaseAgentApiUrl, getAuthToken } from "@/lib/utils";

export type ScheduleInboxRole = "system" | "user" | "assistant";

export interface ScheduleInboxMessage {
  message_id: string;
  role: ScheduleInboxRole;
  content: string;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}

export type ScheduleInboxFetchResult =
  | {
      status: "ok";
      messages: ScheduleInboxMessage[];
      next_cursor?: string | null;
      has_more?: boolean;
    }
  | {
      status: "session_not_found";
      messages: [];
      next_cursor: null;
      has_more: false;
    };

export interface FetchScheduleInboxMessagesOptions {
  limit?: number;
  signal?: AbortSignal;
}

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function fetchScheduleInboxMessages(
  inboxSessionId: string,
  options: FetchScheduleInboxMessagesOptions = {},
): Promise<ScheduleInboxFetchResult> {
  const limit = options.limit ?? 50;
  const params = new URLSearchParams({ limit: String(limit) });
  const url = `${generateBaseAgentApiUrl()}/sessions/${encodeURIComponent(inboxSessionId)}/messages?${params.toString()}`;
  const res = await fetch(url, {
    method: "GET",
    headers: buildHeaders(),
    signal: options.signal,
  });

  if (res.status === 404) {
    return {
      status: "session_not_found",
      messages: [],
      next_cursor: null,
      has_more: false,
    };
  }
  if (!res.ok) {
    throw new Error(`Fetch schedule inbox failed (${res.status}).`);
  }

  const payload = await res.json();
  const messages = Array.isArray(payload?.messages)
    ? payload.messages.filter((m: Partial<ScheduleInboxMessage>) =>
        typeof m.message_id === "string" &&
        (m.role === "system" || m.role === "user" || m.role === "assistant"),
      ) as ScheduleInboxMessage[]
    : [];

  return {
    status: "ok",
    messages,
    next_cursor: payload?.next_cursor ?? null,
    has_more: Boolean(payload?.has_more),
  };
}
