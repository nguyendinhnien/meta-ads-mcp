export interface GeneralFilter {
  [key: string]: any[] | any | null; // Support dynamic filters (optional)
}

export interface RuleFilter extends GeneralFilter {
  // Optional filter fields (all support array-based values)
  ruleNamesOrIds?: string[];
  format?: string[];
  executionType?: string[];
  filterMode?: string[];
  target?: string[];
  enabled?: boolean[]; // Important: should be array of booleans to match backend logic
  createdBy?: string[];
  updatedBy?: string[];
  ruleGames?: string[];
  ruleCampaigns?: string[];
}

export interface CampaignFilter extends GeneralFilter {
  campaignNamesOrIds?: string[];
  platform?: string[];
  appCode?: string[];
  countryCode?: string[];
  status?: string[];
  isActive?: boolean | null; // Use boolean | null to allow for "all" state
  hasCbo?: boolean | null;
}

export interface AdsetFilter extends GeneralFilter {
  platform?: string[];
  appCode?: string[];
  campaignNamesOrIds?: string[];
  adsetNamesOrIds?: string[];
  status?: string[];
}

export interface ExecutionFilter extends GeneralFilter {
  actionType?: string[];
  status?: string[];
  targetType?: string[];
  ruleNamesOrIds?: string[];
  target_id?: string[];
  target_mixed?: string[];
  dateBefore?: string;
  dateAfter?: string;
}

export interface QueueActionFilter extends GeneralFilter {
  target_type?: string[];
  dateBefore?: string;
  dateAfter?: string;
  platform?: string[];
  app_code?: string[];
  country_code?: string[];
  campaign_names_or_ids?: string[];
  adset_names_or_ids?: string[];
  rule_names_or_ids?: string[];
}

export interface RuleCondition {
  metric: string;
  operator: string;
  value: number;
  window_days?: number;
  aggregation?: string;
  game?: string | null;
  group?: string | null;
}

export interface RuleAction {
  type: string;
  params:
    | IncreaseBudgetParams
    | DecreaseBudgetParams
    | RebalanceBudgetParams
    | Record<string, any>
    | null;
  action_frequency: number | null;
}

export interface Rule {
  id: string;
  name: string;
  format: string;
  description: string | null;
  conditions: RuleCondition[];
  actions: RuleAction[];
  enabled: boolean;
  version?: number;
  created_at: string;
  updated_at: string | null;
  created_by: string;
  updated_by: string | null;

  frequency: number;
  target: string;
  execution_type: string;
  schedule_config: {
    [key: string]: number[];
  } | null;

  filter_mode: string;
  filter_config: RuleTargetFilterConfig | null;

  filter_include: string[] | null;
  filter_exclude: string[] | null;

  campaigns?: RuleTarget[];
  priority?: number;

  global_total_budget_cap?: number | null;
  global_total_budget_floor?: number | null;
}

export interface RuleTrigger {
  status: string;
  message: string | null;
  rule_id: string;
  evaluation_result: Record<string, any> | null;
}

export interface RuleToggle {
  id: string;
  enabled: boolean;
}

export interface RuleTarget {
  id: string;
  rule_id: string;
  target_id: string;
  target_type: string;
  enabled: boolean;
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
  target_id: string;
  target_name: string;
  target_type: string;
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
  format: string;
  name: string;
  description: string | null;
  conditions: RuleCondition[];
  actions: RuleAction[];
  enabled: boolean;

  frequency: number;
  target: string;
  execution_type: string;
  schedule_config: Record<string, number[]> | null;

  filter_mode: string;
  filter_config: RuleTargetFilterConfig | null;
  filter_include: string[] | null;
  filter_exclude: string[] | null;

  global_total_budget_cap?: number | null;
  global_total_budget_floor?: number | null;

  clone_target_from?: string | null; // ID of rule to clone target from
}

export interface RuleTargetFilterConfig {
  name_contains?: string[];
  platform_in?: string[];
  status_in?: string[];
  app_code?: string[];
  country_code?: string[];
  budget_min?: number | null;
  budget_max?: number | null;
}

export interface Target {
  id: string;
  campaign_id: string;
  account_id: string;
  status: string;
}

export interface AdSet extends Target {
  name: string;
  effective_status: string;
  daily_budget: number;
  lifetime_budget: number;
  budget_remaining: number;
  optimization_goal: string;
  billing_event: string;
  bid_strategy: string;
  destination_type: string;
  start_time: string;
  created_time: string;
  targeting: Record<string, unknown>;
  promoted_object: Record<string, unknown>;
  attribution_spec: Record<string, unknown>[];
  targeting_optimization_types: Record<string, unknown>[];
  excluded_custom_audiences: Record<string, unknown>[];
  custom_audiences: Record<string, unknown>[];
  campaign_attribution: string;
  campaign_name: string | null;
  campaign_app_code: string | null;
  campaign_country_code: string | null;
  campaign_type: string | null;
  campaign_platform: string | null;
}

export interface Campaign extends Target {
  campaign_name: string;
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
  note: string;
  objective: string;
  primary_attribution: string;
  budget_remaining: number;
  buying_type: string;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Ad extends Target {
  name: string;
  effective_status: string;
  creative: Record<string, unknown>;
  tracking_specs: Record<string, unknown>[];
  adset_id: string;
  created_time: string;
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

export interface CampaignPendingData {
  target_name: string;
  target_type: string;
  target_id: string;
  requested_at: string;
  remain_time: number;
  items: ActionPendingData[];
}

export interface TargetHasActionPendingData {
  date: string;
  targets: TargetPending[];
}

export interface TargetPending {
  target_id: string;
  target_type: string;
  campaign_id: string | null;
  campaign_name: string | null;
  adset_id: string | null;
  adset_name: string | null;
  pending_action_expires_at: string;
  pending_actions_count: number;
  date: string;
}

export interface RuleHasActionPendingData {
  date: string;
  rules: RulePending[];
}

export interface RulePending {
  rule_id: string;
  rule_name: string;
  rule_created_by: string;
  actions: ActionPending[];
  pending_actions: PendingActionDetail[];
  relative_actions: PendingActionDetail[];
  //pending_action_ids: string[];
}

export interface PendingActionDetail {
  action_request_id: string;
  action_group_id: string;
  action_type: string;
  action_status: string;
  remaining_time: number | null;
  target_id: string | null;
  target_name: string | null;
  target_type: string | null;
  campaign_id: string | null;
  campaign_name: string | null;
  adset_id: string | null;
  adset_name: string | null;
  budget_current: number | null;
  budget_estimated: number | null;
  value_change: number | null;
  fail_reason: string | null;
  block_enum: string | null;
  status_update: string | null;
}

export interface ConflictingPendingActionsResponse {
  target_id: string;
  total_conflict_rules: number;
  conflict_rules: RulePending[];
}

export interface ActionPending {
  type: string;
  value: number;
  params: Record<string, any>;
  action_frequency: number | null;
}

export interface ActionRequestStatusResponse {
  action_request_id: string;
  status: string;
  error_message: string;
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

export interface TargetMetrics {
  cpc: number;
  cpm: number;
  ctr: number;
  cpi: number;
  spend: number;
  clicks: number;
  installs: number;
  impressions: number;
  reach: number;
  frequency: number;
  date: string;
}

export interface CampaignMetrics {
  report_date: string;
  campaign_id: string | "";
  account_id: string | "";
  campaign_name: string | "";
  cpc: number;
  cpm: number;
  impressions: number;
  reach: number;
  spend: number;
  frequency: number;
  objective: string | "";
  mobile_app_install: number | 0;
  clicks: number | 0;
  ctr: number;
  cpi: number;
}

export interface AdsetMetrics {
  report_date: string;
  campaign_id: string | "";
  adset_id: string | "";
  adset_name: string | "";
  cpc: number;
  cpm: number;
  impressions: number;
  reach: number;
  spend: number;
  frequency: number;
  objective: string | "";
  mobile_app_install: number | 0;
  clicks: number | 0;
  ctr: number;
  cpi: number;
}

export interface FakeMetrics {
  cpc: number;
  cpm: number;
  impressions: number;
  reach: number;
  spend: number;
  frequency: number;
  mobile_app_install: number;
  clicks: number;
  ctr: number;
}

export interface GameMetrics {
  report_date: string;
  app_name: string;
  platform: string;
  ip2_country_code: string;
  Rev0: number;
  Rev1: number;
  Rev3: number;
  Rev7: number;
  Rev15: number;
  Rev30: number;
  ROAS0: number;
  ROAS1: number;
  ROAS3: number;
  ROAS7: number;
  ROAS15: number;
  ROAS30: number;
  CV0: number;
  CV1: number;
  CV3: number;
  CV7: number;
  CV15: number;
  CV30: number;
  RR1: number;
  RR3: number;
  RR7: number;
  RR15: number;
  RR30: number;
}
export interface DeleteGameMetricInput {
  report_date: string | null;
  app_name: string | null;
  platform: string | null;
  ip2_country_code: string | null;
}

export interface GameMetricsConverted {
  report_date: string;
  data_source: string;
  app_name: string;
  platform: string;
  ip2_country_code: string;
  rev0: number;
  rev1: number;
  rev3: number;
  rev7: number;
  rev15: number;
  rev30: number;
  roas0: number;
  roas1: number;
  roas3: number;
  roas7: number;
  roas15: number;
  roas30: number;
  cv0: number;
  cv1: number;
  cv3: number;
  cv7: number;
  cv15: number;
  cv30: number;
  rr1: number;
  rr3: number;
  rr7: number;
  rr15: number;
  rr30: number;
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
  metrics?: TargetMetrics[];
}

export interface FakeAdset {
  name: string;
  campaign_id: string;
  account_id: string | null;
  workspace_id: string | null;
  status: string | null;
  daily_budget: number | null;
  lifetime_budget: number | null;
  billing_event: string | null;
  optimization_goal: string | null;
  targeting: Record<string, any> | null;
  start_time: string | null;
  end_time: string | null;
  id: string;
  created_at: string | null;
  updated_at: string | null;
  metrics?: Array<Record<string, any>> | null;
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
  value: number | string | null;
  method: "percentage" | "value";
  cap?: number | string; // Use string temporarily if input type="number" causes issues with empty state
  limit_change_percent?: number | string;
  limit_change_value?: number | string;
}

export interface DecreaseBudgetParams {
  value: number | string | null;
  method: "percentage" | "value";
  floor?: number | string; // Use string temporarily if input type="number" causes issues with empty state
  limit_change_percent?: number | string;
  limit_change_value?: number | string;
}

// Rebalance budget action params
export interface RebalanceBudgetParams {
  value: number | string | null;
  method: "percentage" | "value" | "shift";
  cap?: number | string; // Use string temporarily if input type="number" causes issues with empty state
  limit_change_percent?: number | string;
  limit_change_value?: number | string;
  dst_split_mode: "equal" | "weight";
  dst_split_max_campaigns?: number;
  dst_split_sort?: Record<string, string>; // map similiar RuleCondition, with additional field "order" and "limit"
  dst_split_weight_map?: Record<number, number>; // Maps sort order index to percentage
}

// Aggregated Metrics API Types
export interface AggregatedMetricsParams {
  target_id: string;
  target_type: string;
  report_date: string;
  timeframe?: number | null;
}

export interface AggregatedMetricsGameParams {
  app_name: string;
  platform: string;
  ip2_country_code: string;
  report_date: string;
  timeframe?: number | null;
}

export interface AggregatedMetricsResponse {
  metrics: Record<number, Record<string, number>>;
}
