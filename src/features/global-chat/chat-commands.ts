import type { ChatMessage } from "./chat-types";

export const CONFIRM_PUBLISH_MESSAGE = "Xác nhận publish preview";

const NON_REBUILDABLE_USER_MESSAGES = new Set([
  CONFIRM_PUBLISH_MESSAGE,
  "Show next page",
  "Show previous page",
]);

export function getLastActionableUserMessage(messages: ChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message.role !== "user") continue;
    const content = message.content.trim();
    if (!content) continue;
    if (NON_REBUILDABLE_USER_MESSAGES.has(content)) continue;
    return content;
  }
  return "";
}
