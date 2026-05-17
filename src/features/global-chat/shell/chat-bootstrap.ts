export type ChatBootstrapParams = {
  newChat: boolean;
  agentId: string | null;
  sessionId: string | null;
};

export function parseChatBootstrapParams(searchParams: URLSearchParams): ChatBootstrapParams {
  const rawAgentId = searchParams.get("agent")?.trim();
  const rawSessionId = searchParams.get("session")?.trim();
  return {
    newChat: searchParams.get("newChat") === "1",
    agentId: rawAgentId && rawAgentId.length > 0 ? rawAgentId : null,
    sessionId: rawSessionId && rawSessionId.length > 0 ? rawSessionId : null,
  };
}
