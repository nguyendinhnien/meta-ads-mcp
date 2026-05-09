// Agent V2 MCP tools wiki — read-only catalog surfaced under
// /knowledge/mcp-tools. Scope: analysis + metric groups only (other groups
// will follow in later sprints). BE contract drafted in
// docs/be-contracts/mcp-tools-wiki.md; FE runs against a fixture until BE
// ships GET /api/v2/agent/mcp-tools.

export type McpToolGroup = "analysis" | "metric";

export type McpToolParamSchema = {
  type?: string;
  description?: string;
  enum?: unknown[];
  default?: unknown;
  items?: McpToolParamSchema;
};

export type McpToolInputSchema = {
  type?: string;
  required?: string[];
  properties?: Record<string, McpToolParamSchema>;
};

export type McpToolOutputSchemaProperty = {
  type?: string;
  description?: string;
  title?: string;
  $ref?: string;
  items?: McpToolOutputSchemaProperty;
};

export type McpToolOutputSchema = {
  type?: string;
  title?: string;
  description?: string;
  required?: string[];
  properties?: Record<string, McpToolOutputSchemaProperty>;
  $defs?: Record<string, unknown>;
  examples?: unknown[];
};

export type McpTool = {
  name: string;
  description: string;
  group: McpToolGroup;
  version?: string | null;
  inputSchema: McpToolInputSchema;
  outputSchema?: McpToolOutputSchema;
};

export type McpToolListFilters = {
  group?: McpToolGroup;
  q?: string;
};
