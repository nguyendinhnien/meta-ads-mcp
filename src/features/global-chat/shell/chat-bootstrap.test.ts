import { describe, expect, it } from "vitest";

import { parseChatBootstrapParams } from "./chat-bootstrap";

describe("parseChatBootstrapParams", () => {
  it("parses newChat and agent query", () => {
    const params = new URLSearchParams("newChat=1&agent=daily_ua_manager");
    expect(parseChatBootstrapParams(params)).toEqual({
      newChat: true,
      agentId: "daily_ua_manager",
    });
  });

  it("handles missing agent", () => {
    const params = new URLSearchParams("newChat=1");
    expect(parseChatBootstrapParams(params)).toEqual({
      newChat: true,
      agentId: null,
    });
  });
});
