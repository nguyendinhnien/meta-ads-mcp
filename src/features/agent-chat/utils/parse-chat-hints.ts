import type { ClaudeFileEntry } from "@/features/dashboard/claude-files/utils/parse-claude-files-tree";
import { parseFrontmatter, parseToolsList } from "./parse-frontmatter";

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
  package: string;
};

export type McpServerHint = {
  name: string;
  command: string;
};

export type ChatHintsData = {
  agents: AgentHint[];
  commands: CommandHint[];
  skills: SkillHint[];
  mcpServers: McpServerHint[];
  isLoading: boolean;
};

export function filterAgentFiles(files: ClaudeFileEntry[]): ClaudeFileEntry[] {
  return files.filter(
    (f) =>
      f.path.startsWith("agents/") &&
      f.path.endsWith(".md") &&
      !f.path.slice("agents/".length).includes("/"),
  );
}

export function filterCommandFiles(
  files: ClaudeFileEntry[],
): ClaudeFileEntry[] {
  return files.filter(
    (f) =>
      f.path.startsWith("commands/") &&
      f.path.endsWith(".md") &&
      !f.path.slice("commands/".length).includes("/"),
  );
}

export function filterSkillFiles(files: ClaudeFileEntry[]): ClaudeFileEntry[] {
  return files.filter(
    (f) => f.path.startsWith("skills/") && f.path.endsWith("/SKILL.md"),
  );
}

export function filterMcpSettingsFiles(
  files: ClaudeFileEntry[],
): ClaudeFileEntry[] {
  return files.filter(
    (f) => f.path === "settings.local.json" || f.path === "settings.json",
  );
}

function nameFromPath(filePath: string): string {
  const parts = filePath.split("/");
  const filename = parts[parts.length - 1];
  return filename.replace(/\.md$/, "");
}

export function parseAgentHint(
  file: ClaudeFileEntry,
  content: string,
): AgentHint | null {
  try {
    const fm = parseFrontmatter(content);
    return {
      name: String(fm.name ?? nameFromPath(file.path)),
      description: String(fm.description ?? ""),
      model: String(fm.model ?? ""),
    };
  } catch {
    return null;
  }
}

export function parseCommandHint(
  file: ClaudeFileEntry,
  content: string,
): CommandHint | null {
  try {
    const fm = parseFrontmatter(content);
    return {
      name: nameFromPath(file.path),
      description: String(fm.description ?? ""),
      argumentHint: String(fm["argument-hint"] ?? ""),
    };
  } catch {
    return null;
  }
}

export function parseSkillHint(
  file: ClaudeFileEntry,
  content: string,
): SkillHint | null {
  try {
    const fm = parseFrontmatter(content);
    const segments = file.path.split("/");
    const pkg = segments.length >= 2 ? segments[1] : "";
    return {
      name: String(fm.name ?? nameFromPath(file.path)),
      description: String(fm.description ?? ""),
      package: pkg,
    };
  } catch {
    return null;
  }
}

export function parseMcpServers(content: string): McpServerHint[] {
  try {
    const json = JSON.parse(content);
    const servers: Record<string, { command?: string }> =
      json.mcpServers ?? {};
    return Object.entries(servers).map(([name, cfg]) => ({
      name,
      command: String(cfg.command ?? ""),
    }));
  } catch {
    return [];
  }
}
