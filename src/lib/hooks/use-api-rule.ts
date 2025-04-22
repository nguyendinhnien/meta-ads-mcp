import axiosInstance from '@/lib/axios-instance';
import { generateBaseOptimizerUrl } from '@/lib/utils';
import { Rule, RuleToggle, RuleCampaign, RuleHistory, Campaign, RuleCreateInput,
  PaginatedResponse, RuleStats, ActionPendingData, fakeDashboardData, RuleExecuteHistory,
  FakeCampaign, Metrics }
  from "@/lib/types-rule";

export const useApiRule = () => {
  const getRules = async (params: {
    enabled_only?: boolean;
    page?: number;
    page_size?: number;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
    search?: string;
  }): Promise<PaginatedResponse<Rule>> => {
    const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/rules`, { params });
    console.log('Response from getRules:', response.data);
    return response.data;
  };

  const createRule = async (data: RuleCreateInput): Promise<Rule> => {
    const response = await axiosInstance.post(`${generateBaseOptimizerUrl()}/rules`, data);
    return response.data;
  };

  const updateRule = async (ruleId: string, data: RuleCreateInput): Promise<Rule> => {
    const response = await axiosInstance.put(`${generateBaseOptimizerUrl()}/rules/${ruleId}`, data);
    return response.data;
  };

  const updateRuleStatus = async (ruleId: string, enabled: boolean): Promise<RuleToggle> => {
    const response = await axiosInstance.post(`${generateBaseOptimizerUrl()}/rules/${ruleId}`, { enabled });
    return response.data;
  };

  const deleteRule = async (ruleId: string): Promise<string> => {
    await axiosInstance.delete(`${generateBaseOptimizerUrl()}/rules/${ruleId}`);
    return ruleId;
  };

  const getRuleStats = async (): Promise<RuleStats> => {
    try {
      // TODO: Replace with actual API call
      // const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/rules/stats`);
      // return response.data;

      // Using fake data for now
      return {
        total_rules: fakeDashboardData.rules.total_rules,
        active_rules: fakeDashboardData.rules.active_rules,
        rules_created_today: fakeDashboardData.rules.rules_created_today,
        total_actions_today: fakeDashboardData.history.total_actions_today,
        unique_users_today: fakeDashboardData.history.unique_users_today
      };
    } catch (error) {
      console.error('Failed to fetch rule stats:', error);
      throw error;
    }
  };

  const getRuleCampaigns = async (ruleId: string): Promise<RuleCampaign[]> => {
    const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/rules/${ruleId}/campaigns`);
    console.log('Response from getRuleCampaigns:', response.data);
    return response.data;
  };

  const getCampaigns = async (params: {
    page?: number;
    page_size?: number;
    sort_by?: string;
    sort_order?: string;
    search_name?: string;
    platform?: string;
    campaign_type?: string;
    country_code?: string;
    is_active: boolean | null;
    has_cbo: boolean | null;
  }): Promise<PaginatedResponse<Campaign>> => {
    const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/campaigns`, { params });
    console.log('Response from getCampaigns:', response.data);
    return response.data;
  };

  const getCampaignsById = async (campaign_id: string): Promise<Campaign> => {
    const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/campaigns/${campaign_id}`);
    console.log('Response from getCampaignsById:', response.data);
    return response.data;
  };

  const getCampaignMetricsById = async (campaign_id: string): Promise<Metrics[]> => {
    const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/campaigns/${campaign_id}/metrics`);
    console.log('Response from getCampaignMetricsById:', response.data);
    return response.data;
  };

  const updateRuleCampaigns = async (
    ruleId: string,
    add_campaigns: string[],
    remove_campaigns: string[]
  ): Promise<Rule> => {
    const response = await axiosInstance.patch(`${generateBaseOptimizerUrl()}/rules/${ruleId}/campaigns`, {
      add_campaigns,
      remove_campaigns
    });
    console.log('updateRuleCampaigns input: add_campaigns = ', add_campaigns, ' remove_campaigns=', remove_campaigns, ' response=', response.data);
    return response.data;
  };

  const getHistoriesByRule = async (
    params: {
      rule_id?: string,
      campaign_id?: string,
      status?: string,
      execution_type?: string,
      from_date?: string,
      to_date?: string,
      page: number,
      page_size: number,
      sort_by: string,
      sort_direction: string
    }
  ): Promise<PaginatedResponse<RuleExecuteHistory>> => {
    if (!params.rule_id || params.rule_id === '') return { items: [], metadata: { page: 1, page_size: 20, total: 0, pages: 0, has_next: false, has_prev: false } };
    const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/rules/executions`, { params });
    console.log('Response from getHistoriesByRule:', response.data);
    return response.data;
  };

  const getAllHistories = async (params: {
    rule_id?: string;
    page?: number;
    page_size?: number;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
    start_date?: string;
    end_date?: string;
    user?: string;
    action?: string;
    rule_name?: string;
  }): Promise<PaginatedResponse<RuleHistory>> => {
    const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/rules/audit-logs`, { params });
    console.log('Response from getAllHistories:', response.data);
    return response.data;
  };

  const getActionPending = async (params: {
    page?: number;
    size?: number;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
    action_type?: string;
    target_id?: string;
    rule_id?: string;
    requested_after?: string;
    requested_before?: string;
    updated_after?: string;
    updated_before?: string;
  }): Promise<PaginatedResponse<ActionPendingData>> => {
    const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/actions/pending`, { params });
    console.log('Response from getActionPending:', response.data);
    return response.data;
  }

  const getActionPendingById = async (id: string): Promise<ActionPendingData> => {
    const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/actions/pending/${id}`);
    console.log('Response from getActionPendingById:', response.data);
    return response.data;
  };

  const actionResponsePending = async (id: string, params: {
    approved: boolean;
    approver_info: string | ''
  }) => {
    const response = await axiosInstance.post(`${generateBaseOptimizerUrl()}/actions/${id}/respond`, params);
    console.log('Response from actionResponsePending:', response.data);
    return response.data;
  };

  const getFakeCampaigns = async (params: {
    page?: number;
    page_size?: number | 50;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
    platform?: string;
    campaign_type?: string;
    country_code?: string;
    is_active?: boolean;
    is_campaign_budget?: boolean;
  }): Promise<PaginatedResponse<FakeCampaign>> => {
    const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/fake-campaigns`, { params });
    console.log('Response from getFakeCampaigns:', response.data);
    return response.data;
  };

  const createFakeCampaigns = async (data: object): Promise<FakeCampaign> => {
    const response = await axiosInstance.post(`${generateBaseOptimizerUrl()}/fake-campaigns`,  data);
    console.log('Response from createFakeCampaigns:', data, response.data);
    return response.data;
  };

  const updateFakeCampaign = async (id: string, data: object): Promise<FakeCampaign> => {
    const response = await axiosInstance.put(`${generateBaseOptimizerUrl()}/fake-campaigns/${id}`,  data);
    console.log('Response from updateFakeCampaign:', data, response.data);
    return response.data;
  };

  const deleteFakeCampaign = async (id: string): Promise<void> => {
    const response = await axiosInstance.delete(`${generateBaseOptimizerUrl()}/fake-campaigns/${id}`);
    console.log('Response from deleteFakeCampaign:', response.data);
    return response.data;
  };

  const updateManualMetrics = async (params: {
    campaign_id: string;
    report_date: string;
    metrics: object;
  }): Promise<void> => {
    const response = await axiosInstance.post(`${generateBaseOptimizerUrl()}/fake-campaigns/manual-metrics`,  params);
    console.log('Response from updateManualMetrics:', response.data);
    return response.data;
  }


  return {
    getRules,
    createRule,
    updateRule,
    updateRuleStatus,
    deleteRule,
    getRuleStats,
    getCampaigns,
    getCampaignsById,
    getCampaignMetricsById,
    updateRuleCampaigns,
    getRuleCampaigns,
    getHistoriesByRule,
    getAllHistories,
    getActionPending,
    getActionPendingById,
    actionResponsePending,
    getFakeCampaigns,
    createFakeCampaigns,
    updateFakeCampaign,
    deleteFakeCampaign,
    updateManualMetrics
  };
};
