export interface AgentUsageTrend {
  period: string;
  request_count: number;
  total_cost_usd: number;
  total_tokens: number;
  unique_users: number;
  success_rate: number;
}

export interface AgentUsageLeaderboardUser {
  username: string;
  email: string;
  request_count: number;
  total_cost_usd: number;
  total_tokens: number;
  avg_duration_ms: number;
  success_rate: number;
}

export interface AgentUsageSession {
  id: number;
  username: string;
  email: string;
  session_id: string;
  model: string;
  user_message: string;
  total_cost_usd: number;
  total_tokens: number;
  tool_call_count: number;
  tool_names: string[];
  unique_tool_count: number;
  is_success: boolean;
  stop_reason: string;
  failure_reason: string | null;
  num_turns: number;
  duration_ms: number;
  created_at: string;
}

export interface AgentUsageTool {
  tool_name: string;
  session_count: number;
}

export interface PageResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}
