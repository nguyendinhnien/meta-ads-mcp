"use client";

import { Loader2Icon } from "lucide-react";

interface Props {
  // The most recent still-running tool, or the most recent tool if none are
  // marked running. Pass undefined/null when the agent isn't actively doing
  // anything — the skeleton just shows the bars without the "Đang làm" line.
  currentTool?: string | null;
}

// Hybrid empty-state: a receipt-shaped skeleton so the user can already see
// the SHAPE of the preview that's coming, plus a humanized status line for
// what the agent is doing right now. Renders when ChatPreviewPane has no
// bundle AND no IntentReceipt rows yet, but agentActive is true.
export function PreviewProgressSkeleton({ currentTool }: Props) {
  const status = humanizeToolName(currentTool ?? null);
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-2">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Preview
        </div>
        <Loader2Icon className="h-3.5 w-3.5 animate-spin text-muted-foreground" aria-hidden />
      </div>

      {status ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span aria-hidden>⚡</span>
          <span>{status}</span>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Em đang xử lý…</p>
      )}

      <div className="rounded-md border border-border/60 bg-card divide-y divide-border/60">
        {SKELETON_ROWS.map((label) => (
          <div key={label} className="flex items-center gap-3 px-3 py-2">
            <div className="w-28 shrink-0 text-xs uppercase tracking-[0.08em] text-muted-foreground/70">
              {label}
            </div>
            <div className="flex-1 h-3 rounded bg-muted/60 animate-pulse" aria-hidden />
          </div>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Các field sẽ fill dần khi agent parse xong brief.
      </p>
    </div>
  );
}

const SKELETON_ROWS = [
  "Game",
  "Market",
  "Platform",
  "Audience",
  "Budget",
  "Creative",
] as const;

// MCP tool names → short Vietnamese verbs so the progress line reads like
// natural status instead of an internal identifier. Unknown tools fall
// back to a generic label with the bare tool name.
const TOOL_LABELS: Record<string, string> = {
  mcp__campaign__list_workspace_apps: "Đang tra apps",
  mcp__campaign__list_workspace_pages: "Đang tra fanpages",
  mcp__campaign__list_workspace_games: "Đang tra games",
  mcp__campaign__get_country_list: "Đang tra countries",
  mcp__campaign__get_workspace_limits: "Đang tra hạn mức",
  mcp__campaign__get_campaign_manage_context: "Đang tra context campaign",
  mcp__campaign__get_campaigns_list: "Đang lấy danh sách campaign",
  mcp__campaign__get_saved_audience_catalog: "Đang tra danh sách audience",
  mcp__campaign__get_asset_catalog: "Đang tra creative assets",
  mcp__campaign__raise_clarification: "Đang chờ anh trả lời clarification",
  mcp__campaign__chat_first_create_campaign: "Đang dựng preview campaign",
  mcp__campaign__chat_first_edit_campaign: "Đang dựng preview edit",
  mcp__campaign__chat_first_duplicate_campaign: "Đang dựng preview duplicate",
  mcp__campaign__build_campaign_manage_preview: "Đang build preview",
  mcp__campaign__build_campaign_preview: "Đang build preview",
  mcp__campaign__emit_agent_interpretation: "Đang ghi lại intent",
  mcp__campaign__emit_reasoning_bundle: "Đang ghi lại reasoning",
  mcp__campaign__enrich_ad_group_text: "Đang enrich ad copy",
  mcp__campaign__inspect_campaign_manage_result: "Đang inspect kết quả",
  mcp__campaign__inspect_publish_result: "Đang inspect publish",
  mcp__campaign__create_campaign_manage_queue: "Đang xếp queue campaign",
  mcp__campaign__create_publish_queue: "Đang xếp queue publish",
};

export function humanizeToolName(name: string | null): string | null {
  if (!name) return null;
  const mapped = TOOL_LABELS[name];
  if (mapped) return mapped;
  // Strip the MCP prefix for unknown tools so the bare function name shows
  // instead of the full namespaced path.
  const parts = name.split("__");
  const bare = parts[parts.length - 1] || name;
  return `Đang gọi ${bare}`;
}
