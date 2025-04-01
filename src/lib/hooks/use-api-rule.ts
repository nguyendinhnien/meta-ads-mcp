import axios from 'axios';
import { generateBaseOptimizerUrl } from '@/lib/utils';
import { Rule, RuleCreateInput, PaginatedResponse, RuleStats, fakeDashboardData } from '@/components/layout/pages/campaign-rules/rules/types';

export const useApiRule = () => {
  const getRules = async (params: { 
    enabled_only?: boolean; 
    page?: number; 
    page_size?: number;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
    search?: string;
  }): Promise<PaginatedResponse<Rule>> => {
    const response = await axios.get(`${generateBaseOptimizerUrl()}/rules`, { params });
    console.log('Response from getRules:', response.data); // Debugging line
    return response.data;
  };

  const createRule = async (data: RuleCreateInput): Promise<Rule> => {
    const response = await axios.post(`${generateBaseOptimizerUrl()}/rules`, data);
    return response.data;
  };

  const updateRule = async (ruleId: string, data: RuleCreateInput): Promise<Rule> => {
    const response = await axios.put(`${generateBaseOptimizerUrl()}/rules/${ruleId}`, data);
    return response.data;
  };

  const updateRuleStatus = async (ruleId: string, enabled: boolean): Promise<Rule> => {
    const response = await axios.patch(`${generateBaseOptimizerUrl()}/rules/${ruleId}/status`, { enabled });
    return response.data;
  };

  const deleteRule = async (ruleId: string): Promise<string> => {
    await axios.delete(`${generateBaseOptimizerUrl()}/rules/${ruleId}`);
    return ruleId;
  };

  const getRuleStats = async (): Promise<RuleStats> => {
    try {
      // TODO: Replace with actual API call
      // const response = await axios.get(`${generateBaseOptimizerUrl()}/rules/stats`);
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

  return {
    getRules,
    createRule,
    updateRule,
    updateRuleStatus,
    deleteRule,
    getRuleStats,
  };
};
