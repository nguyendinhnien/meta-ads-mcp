import { useCallback, useState } from "react";
import axiosInstance from "@/lib/axios-instance";
import { generateBaseApiTrackingUrl } from "@/lib/utils";
import type { ClaudeFileEntry } from "@/features/dashboard/claude-files/utils/parse-claude-files-tree";
import {
  filterAgentFiles,
  filterCommandFiles,
  filterSkillFiles,
  filterMcpSettingsFiles,
  parseAgentHint,
  parseCommandHint,
  parseSkillHint,
  parseMcpServers,
} from "../utils/parse-chat-hints";
import type {
  AgentHint,
  CommandHint,
  SkillHint,
  McpServerHint,
  ChatHintsData,
} from "../utils/parse-chat-hints";

async function fetchFileContent(path: string): Promise<string> {
  const url = `${generateBaseApiTrackingUrl()}/claude-files/files/${encodeURIComponent(path)}`;
  const res = await axiosInstance.get<string>(url, {
    transformResponse: (data) => data,
  });
  return res.data;
}

async function mapWithConcurrency<T, R>(
  items: T[],
  fn: (item: T) => Promise<R>,
  limit: number,
): Promise<R[]> {
  const results: R[] = [];
  let idx = 0;

  async function next(): Promise<void> {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i]);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, next);
  await Promise.all(workers);
  return results;
}

const EMPTY: ChatHintsData = {
  agents: [],
  commands: [],
  skills: [],
  mcpServers: [],
  isLoading: false,
};

export function useChatHints(): ChatHintsData & { refetch: () => Promise<void> } {
  const [data, setData] = useState<ChatHintsData>(EMPTY);

  const refetch = useCallback(async () => {
    setData((prev) => ({ ...prev, isLoading: true }));
    try {
      const url = `${generateBaseApiTrackingUrl()}/claude-files/files`;
      const res = await axiosInstance.get<{
        total: number;
        files: ClaudeFileEntry[];
      }>(url);
      const allFiles = res.data.files;

      const agentFiles = filterAgentFiles(allFiles);
      const commandFiles = filterCommandFiles(allFiles);
      const skillFiles = filterSkillFiles(allFiles);
      const mcpFiles = filterMcpSettingsFiles(allFiles);

      const configFiles = [
        ...agentFiles,
        ...commandFiles,
        ...skillFiles,
        ...mcpFiles,
      ];
      const contents = await mapWithConcurrency(
        configFiles,
        (f) => fetchFileContent(f.path),
        5,
      );

      const contentMap = new Map<string, string>();
      configFiles.forEach((f, i) => contentMap.set(f.path, contents[i]));

      const agents = agentFiles
        .map((f) => parseAgentHint(f, contentMap.get(f.path) ?? ""))
        .filter((a): a is AgentHint => a !== null);

      const commands = commandFiles
        .map((f) => parseCommandHint(f, contentMap.get(f.path) ?? ""))
        .filter((c): c is CommandHint => c !== null);

      const skills = skillFiles
        .map((f) => parseSkillHint(f, contentMap.get(f.path) ?? ""))
        .filter((s): s is SkillHint => s !== null);

      const mcpServers: McpServerHint[] = [];
      const seenServers = new Set<string>();
      for (const f of mcpFiles.sort((a) =>
        a.path === "settings.local.json" ? -1 : 1,
      )) {
        for (const s of parseMcpServers(contentMap.get(f.path) ?? "")) {
          if (!seenServers.has(s.name)) {
            seenServers.add(s.name);
            mcpServers.push(s);
          }
        }
      }

      setData({ agents, commands, skills, mcpServers, isLoading: false });
    } catch {
      setData((prev) => ({ ...prev, isLoading: false }));
    }
  }, []);

  return { ...data, refetch };
}
