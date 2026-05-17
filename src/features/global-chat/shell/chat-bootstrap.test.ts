import { describe, expect, it } from "vitest";

import { parseChatBootstrapParams } from "./chat-bootstrap";

describe("parseChatBootstrapParams", () => {
  it("parses newChat and agent query", () => {
    const params = new URLSearchParams("newChat=1&agent=daily_ua_manager");
    expect(parseChatBootstrapParams(params)).toEqual({
      newChat: true,
      agentId: "daily_ua_manager",
      sessionId: null,
    });
  });

  it("handles missing agent", () => {
    const params = new URLSearchParams("newChat=1");
    expect(parseChatBootstrapParams(params)).toEqual({
      newChat: true,
      agentId: null,
      sessionId: null,
    });
  });

  it("parses session query", () => {
    const params = new URLSearchParams("session=9795ba59-a486-4e9d-8b1f-01f02310986a");
    expect(parseChatBootstrapParams(params)).toEqual({
      newChat: false,
      agentId: null,
      sessionId: "9795ba59-a486-4e9d-8b1f-01f02310986a",
    });
  });
});
