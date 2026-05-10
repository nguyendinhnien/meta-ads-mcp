// Schedule types — BE-04 contract (`/api/v2/agent/schedules`, singular agent/).
// FE shape uses camelCase; serializer converts to/from snake_case BE shape.

import type { AgentId } from "@/lib/types/agent-objects";

export type ScheduleFrequency = "daily" | "weekly";

export interface ScheduleScopeBackend {
  workspace_code: string;
  ad_account_id: string;
  game_name: string | null;
  campaign_ids: string[];
  metric_window: { preset: string; timezone: string };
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
  scope: ScheduleScopeBackend;
  frequency: ScheduleFrequency;
  run_time: string;
  timezone: string;
}

export type SchedulePatch = Partial<
  Pick<
    ScheduleCreate,
    "name" | "description" | "active" | "frequency" | "run_time" | "timezone"
  >
>;

export interface ScheduleDescriptor {
  id: string;
  agentId: AgentId;
  name: string;
  description: string | null;
  active: boolean;
  scope: {
    workspaceCode: string;
    adAccountId: string;
    gameName: string | null;
    campaignIds: string[];
    metricWindow: { preset: string; timezone: string };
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
