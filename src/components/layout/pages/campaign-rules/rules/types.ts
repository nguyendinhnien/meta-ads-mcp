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
