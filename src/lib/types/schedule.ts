// Schedule types — BE-04 contract (`/api/v2/agent/schedules`, singular agent/).
// FE shape uses camelCase; serializer converts to/from snake_case BE shape.

import type { AgentId } from "@/lib/types/agent-objects";

export type ScheduleFrequency = "daily" | "weekly";

export type MetricWindowPreset = "yesterday" | "last_7_days" | "last_30_days";

export const METRIC_WINDOW_PRESETS: ReadonlyArray<{
  value: MetricWindowPreset;
  label: string;
}> = [
  { value: "yesterday", label: "Hôm qua" },
  { value: "last_7_days", label: "7 ngày gần nhất" },
  { value: "last_30_days", label: "30 ngày gần nhất" },
];

export const DEFAULT_METRIC_PRESET_BY_AGENT: Record<string, MetricWindowPreset> = {
  daily_ua_manager: "yesterday",
  budget_autopilot: "last_7_days",
};

export const DEFAULT_PROMPT_BY_AGENT: Record<string, string> = {
  daily_ua_manager:
    "Tóm tắt performance UA của ngày hôm qua, focus spend / install / ROAS / cost-per-install. Highlight 3 ad set top + 3 ad set kém nhất, đề xuất action cho hôm nay.",
  budget_autopilot:
    "Review budget pacing 7 ngày qua. Highlight ad set / campaign chạy lệch budget plan trên 20%, đề xuất tăng/giảm budget cho tuần tới.",
};

export const FALLBACK_DEFAULT_PROMPT =
  "Phân tích dữ liệu của scope này theo tần suất đã cấu hình và tóm tắt những điểm cần action.";

export interface ScheduleScopeBackend {
  workspace_code: string;
  ad_account_id: string;
  game_name: string | null;
  campaign_ids: string[];
  metric_window: { preset: MetricWindowPreset; timezone: string };
  snapshot_workspaces?: string[];
  snapshot_ad_accounts?: string[];
}

export interface ScheduleOut {
  id: string;
  user_id: string;
  agent_id: AgentId;
  name: string;
  description: string | null;
  active: boolean;
  prompt: string;
  scope: ScheduleScopeBackend;
  frequency: ScheduleFrequency;
  run_time: string;
  timezone: string;
  created_at: string;
  updated_at: string;
  last_run_at: string | null;
  next_run_at: string;
  inbox_session_id: string | null;
}

export interface ScheduleCreate {
  agent_id: AgentId;
  name: string;
  description?: string;
  active: boolean;
  prompt: string;
  scope: ScheduleScopeBackend;
  frequency: ScheduleFrequency;
  run_time: string;
  timezone: string;
}

export type SchedulePatch = Partial<
  Pick<
    ScheduleCreate,
    | "name"
    | "description"
    | "active"
    | "prompt"
    | "frequency"
    | "run_time"
    | "timezone"
  >
>;

export interface ScheduleDescriptor {
  id: string;
  agentId: AgentId;
  name: string;
  description: string | null;
  active: boolean;
  prompt: string;
  scope: {
    workspaceCode: string;
    adAccountId: string;
    gameName: string | null;
    campaignIds: string[];
    metricWindow: { preset: MetricWindowPreset; timezone: string };
  };
  frequency: ScheduleFrequency;
  runTime: string;
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
  lastRunAt: Date | null;
  nextRunAt: Date;
  inboxSessionId: string | null;
}
