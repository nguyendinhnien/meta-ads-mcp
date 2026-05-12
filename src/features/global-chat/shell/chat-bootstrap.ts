export type ChatBootstrapParams = {
  newChat: boolean;
  agentId: string | null;
};

export function parseChatBootstrapParams(searchParams: URLSearchParams): ChatBootstrapParams {
  const rawAgentId = searchParams.get("agent")?.trim();
  return {
    newChat: searchParams.get("newChat") === "1",
    agentId: rawAgentId && rawAgentId.length > 0 ? rawAgentId : null,
  };
}
