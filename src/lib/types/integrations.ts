// BE: GET /api/v1/integrations/claude-desktop/config

export type ClaudeDesktopMcpServer = {
  name: string;
  icon?: string | null;
  tools: string[];
};

export type ClaudeDesktopOs = "mac" | "windows" | "linux";

export type ClaudeDesktopInstructions = {
  config_path: Record<ClaudeDesktopOs, string>;
};

export type ClaudeDesktopConfigResponse = {
  config_text: string;
  token_expires_in_seconds: number;
  mcp_servers: ClaudeDesktopMcpServer[];
  instructions: ClaudeDesktopInstructions;
};
