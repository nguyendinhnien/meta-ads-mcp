import {
  collectErrorLog,
  generateBaseApiTrackingUrl,
  generateBaseApiUrl,
  generateBaseOptimizerUrl,
  getAuthToken,
} from "@/lib/utils";
import axiosInstance from "@/lib/axios-instance";
import axios from "axios";
import qs from "qs";
import { toast } from "sonner";

// Wrap console_error locally so every error logged in this file
// will also be sent to `collectErrorLog`. This ensures we don't
// miss adding manual calls in every catch block.
const console_error = (...args: any[]) => {
  try {
    const message =  typeof args[1] === "object" ? JSON.stringify(args[1], Object.getOwnPropertyNames(args[1])) : JSON.stringify(args);
    const title = args[0];
    collectErrorLog({ title, message });
  } catch (e) {
    // ignore
  }
};

export interface AgentAction {
  id: string;
  label: string;
  data: string;
}

export async function streamAgentChat(
  workspaceCode: string,
  adAccountId: string,
  message: string,
  onChunk: (content: string) => void,
  signal?: AbortSignal,
  onActions?: (actions: AgentAction[]) => void,
  chatId?: string
): Promise<string | undefined> {
  const url = `${generateBaseApiUrl()}/v1/agent/chat`;
  const accessToken = getAuthToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Cache-Control": "no-cache",
    "Pragma": "no-cache",
    "Expires": "0",
  };
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  const body: Record<string, any> = { message, stream_type: "sse" };
  if (chatId) {
    body.chat_id = chatId;
  }
  body.workspace_code = workspaceCode;
  body.ad_account_id = adAccountId;

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok || !response.body) {
    const errorBody = await response.json().catch(() => null);
    if (errorBody && errorBody.success === false) {
      toast.error(errorBody.message || errorBody.error || "Đã xảy ra lỗi");
    }
    throw new Error(errorBody?.message || `HTTP ${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const json = await response.json();
    if (json.success === false) {
      toast.error(json.message || json.error || "Đã xảy ra lỗi");
      throw new Error(json.message || json.error);
    }
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let responseChatId: string | undefined;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (!trimmedLine || !trimmedLine.startsWith("data: ")) continue;

      const data = trimmedLine.slice(6);
      if (data === "[DONE]") return responseChatId;

      try {
        const parsed = JSON.parse(data);
        if (parsed?.id && !responseChatId) {
          responseChatId = parsed.id;
        }
        const content = parsed?.choices?.[0]?.delta?.content;
        if (content) {
          onChunk(content);
        }
        const finishReason = parsed?.choices?.[0]?.finish_reason;
        if (finishReason === "stop" && parsed?.actions?.length) {
          onActions?.(parsed.actions);
        }
      } catch {
        // skip malformed JSON chunks
      }
    }
  }

  return responseChatId;
}
