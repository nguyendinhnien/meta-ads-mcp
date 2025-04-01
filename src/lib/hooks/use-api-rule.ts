import axios from 'axios';
import { generateBaseOptimizerUrl } from '@/lib/utils';
import { Rule, RuleCreateInput, PaginatedResponse } from '@/components/layout/pages/campaign-rules/rules/types';

export const useApiRule = () => {
  const getRules = async (params: { 
    enabled_only?: boolean; 
    page?: number; 
    page_size?: number;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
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

  return {
    getRules,
    createRule,
    updateRule,
    updateRuleStatus,
    deleteRule,
  };
};
