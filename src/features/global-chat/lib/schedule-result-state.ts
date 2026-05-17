import type { ScheduleDescriptor } from "@/lib/types/schedule";
import type { ScheduleInboxMessage } from "./schedule-inbox-api";

export type ScheduleRunResultStatus =
  | "idle"
  | "running"
  | "waiting_inbox"
  | "loading_messages"
  | "ready"
  | "empty"
  | "missing_assistant"
  | "session_not_found"
  | "error";

export interface ScheduleRunResultState {
  status: ScheduleRunResultStatus;
  requestId?: number;
  startedAt?: number;
  schedule?: ScheduleDescriptor;
  inboxSessionId?: string | null;
  messages?: ScheduleInboxMessage[];
  latestAssistantMessage?: ScheduleInboxMessage | null;
  latestUserMessage?: ScheduleInboxMessage | null;
  warning?: string | null;
  error?: string | null;
}

function messageTime(message: ScheduleInboxMessage): number {
  const value = new Date(message.created_at).getTime();
  return Number.isFinite(value) ? value : 0;
}

export function newestMessageByRole(
  messages: readonly ScheduleInboxMessage[],
  role: ScheduleInboxMessage["role"],
): ScheduleInboxMessage | null {
  return messages
    .filter((message) => message.role === role)
    .sort((a, b) => messageTime(b) - messageTime(a))[0] ?? null;
}

function hasFailureSignal(message: ScheduleInboxMessage | null): boolean {
  if (!message) return false;
  const haystack = `${message.content} ${JSON.stringify(message.metadata ?? {})}`.toLowerCase();
  return (
    haystack.includes("max_rounds") ||
    haystack.includes("max rounds") ||
    haystack.includes("error") ||
    haystack.includes("forbidden")
  );
}

export function deriveScheduleRunResult(
  messages: readonly ScheduleInboxMessage[],
): Pick<
  ScheduleRunResultState,
  "status" | "latestAssistantMessage" | "latestUserMessage" | "warning"
> {
  if (messages.length === 0) {
    return {
      status: "empty",
      latestAssistantMessage: null,
      latestUserMessage: null,
      warning: "Run completed but returned no messages.",
    };
  }

  const latestAssistantMessage = newestMessageByRole(messages, "assistant");
  const latestUserMessage = newestMessageByRole(messages, "user");
  if (!latestAssistantMessage) {
    return {
      status: "missing_assistant",
      latestAssistantMessage: null,
      latestUserMessage,
      warning: "Run completed but no assistant output.",
    };
  }

  const shortOutput = latestAssistantMessage.content.trim().length < 80;
  const failed = hasFailureSignal(latestAssistantMessage);
  return {
    status: "ready",
    latestAssistantMessage,
    latestUserMessage,
    warning: shortOutput || failed
      ? "Agent run ended early; result may be incomplete."
      : null,
  };
}
