import { useState } from "react";
import { listMcpToolsApi } from "@/lib/api";
import { MCP_TOOLS_FIXTURE } from "@/lib/fixtures/mcp-tools-mock";
import type { McpTool, McpToolGroup } from "@/lib/types/mcp-tool";

function unwrapList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object") {
    const obj = payload as { data?: unknown; records?: unknown };
    if (Array.isArray(obj.data)) return obj.data as T[];
    if (Array.isArray(obj.records)) return obj.records as T[];
  }
  return [];
}

function readError(e: unknown): string {
  if (e && typeof e === "object" && "response" in e) {
    const r = (e as { response?: { data?: { detail?: unknown } } }).response;
    const detail = r?.data?.detail;
    if (typeof detail === "string") return detail;
    if (detail && typeof detail === "object") {
      const m = (detail as { message?: unknown }).message;
      if (typeof m === "string") return m;
    }
  }
  return e instanceof Error ? e.message : "Network error";
}

function isMockEnabled(): boolean {
  return process.env.NEXT_PUBLIC_MCP_TOOLS_MOCK === "1";
}

export const useApiMcpTools = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const listMcpTools = async (group?: McpToolGroup) => {
    setIsLoading(true);
    setIsError(false);
    try {
      if (isMockEnabled()) {
        const all = MCP_TOOLS_FIXTURE;
        const tools = group ? all.filter((t) => t.group === group) : all;
        return { tools };
      }
      const response = await listMcpToolsApi(group);
      return { tools: unwrapList<McpTool>(response) };
    } catch (e) {
      setIsError(true);
      return { error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  return { isLoading, isError, listMcpTools };
};
