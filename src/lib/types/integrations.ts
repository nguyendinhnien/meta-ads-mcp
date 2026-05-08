// BE: GET /api/v1/integrations/claude-desktop/config

export type ClaudeDesktopMcpServer = {
  name: string;
  title?: string;
  url?: string;
  description?: string;
};

export type ClaudeDesktopOs = "macos" | "windows" | "linux";

export type ClaudeDesktopInstructions = {
  config_path: Record<ClaudeDesktopOs, string>;
  restart_required?: boolean;
  refresh_note?: string;
};

export type ClaudeDesktopConfigResponse = {
  config_text: string;
  token_expires_in_seconds: number;
  token_expires_at?: number;
  mcp_servers: ClaudeDesktopMcpServer[];
  instructions: ClaudeDesktopInstructions;
};
