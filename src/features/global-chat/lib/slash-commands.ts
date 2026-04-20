import type { QuickActionId } from "./quick-actions";

export type SlashAction =
  | { action: "new_session" }
  | { action: "prefill"; templateId: QuickActionId }
  | { action: "prefill_with_arg"; templateId: QuickActionId; argAt: string }
  | { action: "clear_confirm" }
  | { action: "open_help_modal" };

export type SlashCommand = {
  cmd: string;
  desc: string;
} & SlashAction;

export const SLASH_COMMANDS: readonly SlashCommand[] = [
  { cmd: "/new", desc: "Start new session", action: "new_session" },
  { cmd: "/edit", desc: "Edit existing campaign", action: "prefill", templateId: "edit" },
  { cmd: "/dup", desc: "Duplicate campaign (short)", action: "prefill_with_arg", templateId: "duplicate", argAt: "[campaign_id]" },
  { cmd: "/duplicate", desc: "Duplicate campaign", action: "prefill_with_arg", templateId: "duplicate", argAt: "[campaign_id]" },
  { cmd: "/clear", desc: "Clear current thread", action: "clear_confirm" },
  { cmd: "/help", desc: "Show shortcuts", action: "open_help_modal" },
];

export function parseSlashInput(input: string): { cmd: string; arg: string } | null {
  if (!input.startsWith("/")) return null;
  const parts = input.trim().split(/\s+/);
  const cmd = parts[0];
  const arg = parts.slice(1).join(" ").trim();
  return { cmd, arg };
}

export function filterSlashCommands(prefix: string): SlashCommand[] {
  if (!prefix.startsWith("/")) return [];
  if (prefix === "/") return [...SLASH_COMMANDS];
  return SLASH_COMMANDS.filter((c) => c.cmd.startsWith(prefix));
}
