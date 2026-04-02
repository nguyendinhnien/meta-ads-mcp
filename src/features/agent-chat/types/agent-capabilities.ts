export type AgentInfo = {
  model: string;
  availableModels: string[];
  maxTurns: number;
  maxBudgetUsd: number;
  permissionMode: string;
};

export type AgentHint = {
  name: string;
  description: string;
  model: string;
};

export type CommandHint = {
  name: string;
  description: string;
  argumentHint: string;
};

export type SkillHint = {
  name: string;
  description: string;
};

export type McpServerHint = {
  name: string;
  type: string;
  description: string;
};

export type ChatHintsData = {
  agentInfo: AgentInfo | null;
  agents: AgentHint[];
  commands: CommandHint[];
  skills: SkillHint[];
  mcpServers: McpServerHint[];
  isLoading: boolean;
};
