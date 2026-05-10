// Sprint 7 PRD bundle 2026-05-10 — central types for agent object chat.
// Lives outside features/global-chat per memory `project_types_convention`.

export type AgentId =
  | "daily_ua_manager"
  | "budget_autopilot"
  | "creative_testing"
  | "generalist";

export type MetricWindowPreset = "yesterday" | "last_7d" | "last_14d" | "last_30d";

export interface MetricWindow {
  preset: MetricWindowPreset;
  /** IANA timezone name. Default 'Asia/Ho_Chi_Minh'. */
  timezone: string;
}

export interface AgentScope {
  activeAgentId: AgentId;
  workspaceCode: string | null;
  /**
   * App slug (e.g. "cacheta_br"). Per Sprint 7 follow-up 2026-05-10:
   * we save the slug rather than the opaque numeric application id
   * because the BE analytics tools accept slug, future external-agent
   * integrations stay readable, and prompt_builder already exposes
   * get_app_slug. Resolved from keys.apps in the picker.
   */
  gameSlug: string | null;
  adAccountIds: string[];
  campaignIds: string[];
  metricWindow: MetricWindow;
}

export type AgentNeedField = "workspace" | "game" | "adAccount" | "campaign" | "metricWindow";

export type AgentCategory = "Daily Operations" | "Budget" | "Creative" | "General";

export interface AgentDescriptor {
  id: AgentId;
  displayName: string;
  purpose: string;
  goodFor: string[];
  needs: AgentNeedField[];
  boundary: string;
  primaryCta: string;
  category: AgentCategory;
  schedulable: boolean;
}

export interface ScheduleSpec {
  agentId: AgentId;
  name: string;
  description?: string;
  active: boolean;
  scope: AgentScope;
  frequency: "daily" | "weekly";
  /** HH:mm 24-hour. */
  runTime: string;
  timezone: string;
}

export const DEFAULT_METRIC_WINDOW: MetricWindow = {
  preset: "yesterday",
  timezone: "Asia/Ho_Chi_Minh",
};

export const DEFAULT_AGENT_SCOPE: AgentScope = {
  activeAgentId: "generalist",
  workspaceCode: null,
  gameSlug: null,
  adAccountIds: [],
  campaignIds: [],
  metricWindow: DEFAULT_METRIC_WINDOW,
};
