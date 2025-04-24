export interface RuleCondition {
  metric: string;
  operator: string;
  value: number;
  window_days?: number;
  aggregation?: string;
}

export interface RuleAction {
  type: string;
  value: number | string | null;
  params: IncreaseBudgetParams | DecreaseBudgetParams | Record<string, any> | null;
  action_frequency: number | null;
}

export interface Campaign {
  product_name: string;
  product_code: string;
  plan_code: string;
  platform: string;
  campaign_type: string;
  app_code: string;
  target_code: string;
  date_created: string;
  is_youtube: boolean;
  country_code: string;
  is_appsflyer: boolean;
  is_active: boolean;
  is_campaign_budget: boolean;
  daily_budget: number;
  note: string;
  id: string;
  created_at: string;
  updated_at: string;
}

export interface Rule {
  id: string;
  name: string;
  description: string | null;
  conditions: RuleCondition[];
  actions: RuleAction[];
  enabled: boolean;
  version?: number;
  created_at: string;
  updated_at: string | null;

  frequency: number;
  target: string;
  execution_type: string;
  schedule_config: {
    [key: string]: number[];
  } | null;

  campaign_filter_mode: string;
  campaign_filter_config: RuleCampaignFilterConfig | null;

  campaign_filter_include: string[] | null;
  campaign_filter_exclude: string[] | null;

  campaigns?: RuleCampaign[];
}

export interface RuleToggle {
  id: string;
  enabled: boolean;
}

export interface RuleCampaign {
  id: string;
  rule_id: string;
  campaign_id: string;
  enabled: boolean;
  priority: number;
  created_at: string;
  updated_at: string;
}

export interface RuleExecuteHistoryChange {
  value: any;
  status: string;
  target: string;
  details: string;
  action_type: string;
  action_request_id: string;
}

export interface RuleExecuteHistory {
  id: string;
  rule_id: string;
  campaign_id: string;
  mapping_id: string | null;
  triggered_at: string;
  changes: RuleExecuteHistoryChange[];
  status: string;
  execution_type: string;
  trigger_context: {
    [key: string]: any;
  };
  error_message: string | null;
  execution_time: number;
}

export interface RuleHistory {
  id: string;
  rule_id: string;
  time: string;
  user: string;
  action: string;
  rules: string;
  action_content: string;
}

export interface RuleStats {
  total_rules: number;
  active_rules: number;
  rules_created_today: number;
  total_actions_today: number;
  unique_users_today: number;
}

export interface RuleCreateInput {
  name: string;
  description: string | null;
  conditions: RuleCondition[];
  actions: RuleAction[];
  enabled: boolean;

  frequency: number;
  target: string;
  execution_type: string;
  schedule_config: Record<string, number[]> | null;

  campaign_filter_mode: string;
  campaign_filter_config: RuleCampaignFilterConfig | null;
  campaign_filter_include: string[] | null;
  campaign_filter_exclude: string[] | null;
}

export interface RuleCampaignFilterConfig {
  name_contains?: string[];
  platform_in?: string[];
  status_in?: string[];
  budget_min?: number | null;
  budget_max?: number | null;
}

export interface ActionPendingData {
  id: string;
  action_type: string;
  status: string;
  target_type: string;
  target_id: string;
  request_data: object;
  trigger_context: object;
  rule_id: string;
  mapping_id: string;
  requires_approval: boolean;
  requested_by: string;
  approver_info: string;
  requested_at: string;
  approved_at: string;
  executed_at: string;
  updated_at: string;
  execution_result: object;
  error_message: string;
  target_name: string;
  rule_name: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  metadata: {
    page: number;
    page_size: number;
    total: number;
    pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

export interface CampaignMetrics {
  cpc: number;
  cpm: number;
  ctr: number;
  spend: number;
  clicks: number;
  installs: number;
  impressions: number;
  date: string;
}

export interface Metrics {
  cpc: number;
  cpm: number;
  ctr: number;
  spend: number;
  clicks: number;
  installs: number;
  impressions: number;
  report_date: string;
}

export interface FakeCampaign {
  product_name: string;
  product_code: string;
  plan_code: string;
  platform: string;
  campaign_type: string;
  app_code: string;
  target_code: string;
  date_created: string;
  is_youtube: boolean;
  country_code: string;
  is_appsflyer: boolean;
  is_active: boolean;
  is_campaign_budget: boolean;
  daily_budget: number;
  note: string;
  objective: string;
  primary_attribution: string;
  budget_remaining: number;
  buying_type: string;
  status: string;
  enabled: boolean;
  id: string;
  created_at: string;
  updated_at: string;
  metrics?: CampaignMetrics[];
}

// Temporary fake data for development
export const fakeDashboardData = {
  rules: {
    total_rules: 25,
    active_rules: 18,
    rules_created_today: 3,
  },
  history: {
    total_actions_today: 45,
    unique_users_today: 8,
    items: [
      {
        id: "1",
        rule_id: "rule1",
        action_type: "create",
        user_id: "user1",
        user_name: "John Doe",
        created_at: "2025-04-01T09:00:00Z",
        details: { name: "Rule 1" },
      },
      // Add more fake history items as needed
    ],
  },
};

// Define specific parameter interfaces for budget actions
export interface IncreaseBudgetParams {
  method: "percentage" | "value";
  cap?: number | string; // Use string temporarily if input type="number" causes issues with empty state
  max_change_percent?: number | string;
  max_change_value?: number | string;
}

export interface DecreaseBudgetParams {
  method: "percentage" | "value";
  floor?: number | string; // Use string temporarily if input type="number" causes issues with empty state
  min_change_percent?: number | string;
  min_change_value?: number | string;
}
