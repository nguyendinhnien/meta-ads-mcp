import { describe, expect, it } from "vitest";
import { CONFIRM_PUBLISH_MESSAGE, getLastActionableUserMessage } from "./chat-commands";
import type { ChatMessage } from "./chat-types";

function user(content: string): ChatMessage {
  return { role: "user", content };
}

describe("getLastActionableUserMessage", () => {
  it("skips publish confirmation and pagination commands", () => {
    const messages: ChatMessage[] = [
      user("Create campaign for Brazil"),
      user("Show next page"),
      user(CONFIRM_PUBLISH_MESSAGE),
    ];

    expect(getLastActionableUserMessage(messages)).toBe("Create campaign for Brazil");
  });

  it("returns an empty string when no actionable user message exists", () => {
    expect(getLastActionableUserMessage([user(CONFIRM_PUBLISH_MESSAGE), user("Show previous page")])).toBe("");
  });
});
