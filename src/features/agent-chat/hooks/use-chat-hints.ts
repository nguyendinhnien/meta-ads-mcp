import { useCallback, useState } from "react";

import axiosInstance from "@/lib/axios-instance";
import { generateBaseApiTrackingUrl } from "@/lib/utils";

import type { AgentInfo, ChatHintsData } from "../types/agent-capabilities";

interface AgentCapabilitiesResponse {
  agent_info: {
    model: string;
    available_models: string[];
    max_turns: number;
    max_budget_usd: number;
    permission_mode: string;
  };
  agents: { name: string; description: string; model: string }[];
  skills: { name: string; description: string }[];
  mcp_servers: { name: string; type: string; description: string }[];
}

const EMPTY: ChatHintsData = {
  agentInfo: null,
  agents: [],
  commands: [],
  skills: [],
  mcpServers: [],
  isLoading: false,
};

export function useChatHints(): ChatHintsData & {
  refetch: () => Promise<void>;
} {
  const [data, setData] = useState<ChatHintsData>(EMPTY);

  const refetch = useCallback(async () => {
    setData((prev) => ({ ...prev, isLoading: true }));
    try {
      const url = `${generateBaseApiTrackingUrl()}/agent/capabilities`;
      const res =
        await axiosInstance.get<AgentCapabilitiesResponse>(url);
      const { agent_info, agents, skills, mcp_servers } = res.data;

      const agentInfo: AgentInfo = {
        model: agent_info.model,
        availableModels: agent_info.available_models,
        maxTurns: agent_info.max_turns,
        maxBudgetUsd: agent_info.max_budget_usd,
        permissionMode: agent_info.permission_mode,
      };

      setData({
        agentInfo,
        agents: agents ?? [],
        commands: [],
        skills: skills ?? [],
        mcpServers: mcp_servers ?? [],
        isLoading: false,
      });
    } catch {
      setData(EMPTY);
    }
  }, []);

  return { ...data, refetch };
}
