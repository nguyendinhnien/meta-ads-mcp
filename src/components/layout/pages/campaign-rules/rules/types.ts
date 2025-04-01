export interface RuleCondition {
  metric: string;
  operator: string;
  value: number;
}

export interface RuleAction {
  target: 'campaign' | 'ad_set';
  type: 'budget_update' | 'off_budget';
  value: number;
}

export interface Rule {
  id: string;
  name: string;
  description: string;
  conditions: RuleCondition[];
  actions: RuleAction[];
  requires_approval: boolean;
  max_change: number;
  cooldown_period: number;
  enabled: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface RuleHistory {
  id: string;
  rule_id: string;
  action_type: 'create' | 'update' | 'delete' | 'toggle';
  user_id: string;
  user_name: string;
  created_at: string;
  details: any;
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
  description: string;
  conditions: RuleCondition[];
  actions: RuleAction[];
  requires_approval: boolean;
  max_change: number;
  cooldown_period: number;
  enabled: boolean;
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

// Temporary fake data for development
export const fakeDashboardData = {
  rules: {
    total_rules: 25,
    active_rules: 18,
    rules_created_today: 3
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
        details: { name: "Rule 1" }
      },
      // Add more fake history items as needed
    ]
  }
};
