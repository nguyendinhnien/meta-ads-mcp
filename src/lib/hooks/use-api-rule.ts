import {
  ActionPendingData,
  ActionRequestStatusResponse,
  Ad,
  AdSet,
  AdsetMetrics,
  AggregatedMetricsGameParams,
  AggregatedMetricsParams,
  AggregatedMetricsResponse,
  Campaign,
  CampaignMetrics,
  ConflictingPendingActionsResponse,
  DeleteGameMetricInput,
  ExecutionFilter,
  FakeAd,
  FakeAdset,
  FakeCampaign,
  FakeFacebookHierarchicalResponse,
  fakeDashboardData,
  FakeMetrics,
  GameMetrics,
  GameMetricsConverted,
  GeneralFilter,
  PaginatedResponse,
  Rule,
  RuleCreateInput,
  RuleExecuteHistory,
  RuleHasActionPendingData,
  RuleHistory,
  RuleStats,
  RuleTarget,
  RuleToggle,
  RuleTrigger,
  TargetHasActionPendingData,
} from "@/lib/types-rule";
import { getEnabledOptionsKey } from "../campaign-rules";
import { generateBaseOptimizerUrl } from "@/lib/utils";
import axiosInstance from "@/lib/axios-instance";
import { useCallback, useMemo } from "react";

export const useApiRule = () => {
  const getRulesV2 = useCallback(
    async (params: {
      page?: number;
      page_size?: number;
      sort_by?: string;
      sort_order?: "asc" | "desc";
      filters?: GeneralFilter;
    }): Promise<PaginatedResponse<Rule>> => {
      const queryParams: any = {
        ...params,
        filters: params.filters ? JSON.stringify(params.filters) : undefined,
      };
      const response = await axiosInstance.get(`${generateBaseOptimizerUrl("v2")}/rules`, {
        params: queryParams,
      });
      console.log("Response from getRules:", response.data);
      return response.data;
    },
    [],
  );

  const triggerRule = useCallback(async (ruleId: string): Promise<RuleTrigger> => {
    const response = await axiosInstance.post(
      `${generateBaseOptimizerUrl()}/rules/${ruleId}/trigger`,
    );
    return response.data;
  }, []);

  const createRule = useCallback(async (data: RuleCreateInput): Promise<Rule> => {
    const response = await axiosInstance.post(`${generateBaseOptimizerUrl("v2")}/rules`, data);
    return response.data;
  }, []);

  const updateRule = useCallback(async (ruleId: string, data: RuleCreateInput): Promise<Rule> => {
    const response = await axiosInstance.put(`${generateBaseOptimizerUrl()}/rules/${ruleId}`, data);
    return response.data;
  }, []);

  const updateRuleStatus = useCallback(
    async (ruleId: string, enabled: boolean): Promise<RuleToggle> => {
      const response = await axiosInstance.post(
        `${generateBaseOptimizerUrl()}/rules/${ruleId}/toggle`,
        { enabled },
      );
      return response.data;
    },
    [],
  );

  const deleteRule = useCallback(async (ruleId: string): Promise<string> => {
    await axiosInstance.delete(`${generateBaseOptimizerUrl()}/rules/${ruleId}`);
    return ruleId;
  }, []);

  const getRuleStats = useCallback(async (): Promise<RuleStats> => {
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
        unique_users_today: fakeDashboardData.history.unique_users_today,
      };
    } catch (error) {
      console.error("Failed to fetch rule stats:", error);
      throw error;
    }
  }, []);

  const getRuleMappings = useCallback(
    async (ruleId: string, target_type: string): Promise<RuleTarget[]> => {
      const response = await axiosInstance.get(
        `${generateBaseOptimizerUrl()}/rules/${ruleId}/mappings?target_type=${target_type}`,
      );
      console.log("Response from getRuleMappings:", response.data);
      return response.data;
    },
    [],
  );

  const getUriMapping = useCallback((version: "v1" | "v2" = "v1", targetType: string) => {
    return `${generateBaseOptimizerUrl(version)}/${targetType}s`;
  }, []);

  const getTargetsV1 = useCallback(
    async (
      type_target: string,
      params: {
        page?: number;
        page_size?: number;
        sort_by?: string;
        sort_order?: string;
        search_name?: string | null;
        platform?: string | null;
        campaign_type?: string | null;
        campaign_id?: string | null;
        country?: string | null;
        is_active?: boolean | null;
        has_cbo?: boolean | null;
        status?: string | null | undefined;
        rule_id?: string | null;
      },
    ): Promise<PaginatedResponse<Campaign | AdSet | Ad>> => {
      const response = await axiosInstance.get(getUriMapping("v1", type_target), {
        params: params,
      });
      return response.data;
    },
    [getUriMapping],
  );

  const getTargets = useCallback(
    async (
      type_target: string,
      params: {
        page?: number;
        page_size?: number;
        sort_by?: string;
        sort_order?: string;
        rule_id?: string;
        filters?: GeneralFilter;
      },
    ): Promise<PaginatedResponse<Campaign | AdSet | Ad>> => {
      if (!(getEnabledOptionsKey("typeTarget") as string[]).includes(type_target)) {
        throw new Error("Invalid target type");
      }

      const queryParams: any = {
        ...params,
        filters: params.filters ? JSON.stringify(params.filters) : undefined,
      };

      const response = await axiosInstance.get(getUriMapping("v2", type_target), {
        params: queryParams,
      });
      return response.data;
    },
    [getUriMapping],
  );

  const getTargetsByFilter = useCallback(
    async (
      type_target: string,
      rule_id: string,
      params: {
        page?: number;
        page_size?: number;
        sort_by?: string;
        sort_order?: string;
        filters?: GeneralFilter;
      },
    ): Promise<PaginatedResponse<Campaign | AdSet | Ad>> => {
      if (!(getEnabledOptionsKey("typeTarget") as string[]).includes(type_target)) {
        throw new Error("Invalid target type");
      }
      if (!rule_id) throw new Error("rule_id is required for getTargetsByFilter");

      const queryParams: any = {
        ...params,
        filters: params.filters ? JSON.stringify(params.filters) : undefined,
      };

      const response = await axiosInstance.get(`${getUriMapping("v2", type_target)}/${rule_id}`, {
        params: queryParams,
      });
      return response.data;
    },
    [getUriMapping],
  );

  const getTargetById = useCallback(
    async (type_target: string, target_id: string): Promise<Campaign | AdSet | Ad> => {
      if (!(getEnabledOptionsKey("typeTarget") as string[]).includes(type_target)) {
        throw new Error("Invalid target type");
      }
      const response = await axiosInstance.get(`${getUriMapping("v1", type_target)}/${target_id}`);
      console.log("Response from getTargetById:", response.data);
      return response.data;
    },
    [getUriMapping],
  );

  const getTargetMetricsById = useCallback(
    async (type_target: string, target_id: string): Promise<CampaignMetrics[] | AdsetMetrics[]> => {
      const response = await axiosInstance.get(
        `${getUriMapping("v1", type_target)}/${target_id}/metrics`,
      );
      console.log("Response from getCampaignMetricsById:", response.data);
      return response.data;
    },
    [getUriMapping],
  );

  const updateRuleMappings = useCallback(
    async (ruleId: string, add_campaigns: string[], remove_campaigns: string[]): Promise<Rule> => {
      const response = await axiosInstance.patch(
        `${generateBaseOptimizerUrl()}/rules/${ruleId}/mappings`,
        {
          add_targets: add_campaigns,
          remove_targets: remove_campaigns,
        },
      );
      console.log(
        "updateRuleMappings input: add_targets = ",
        add_campaigns,
        " remove_targets=",
        remove_campaigns,
        " response=",
        response.data,
      );
      return response.data;
    },
    [],
  );

  const updateRuleMappingsByFilter = useCallback(
    async (
      ruleId: string,
      type_target: string,
      action: "select" | "deselect",
      filters?: GeneralFilter,
    ): Promise<Rule> => {
      const requestBody = {
        target_type: type_target,
        action: action,
        filters: filters ? JSON.stringify(filters) : undefined,
      };
      const response = await axiosInstance.patch(
        `${generateBaseOptimizerUrl("v2")}/rules/${ruleId}/mappings/by-filter`,
        requestBody,
      );
      return response.data;
    },
    [],
  );

  const getHistoriesByRule = useCallback(
    async (params: {
      rule_id?: string;
      target_id?: string;
      target_type?: string;
      status?: string;
      execution_type?: string;
      from_date?: string;
      to_date?: string;
      page: number;
      page_size: number;
      sort_by: string;
      sort_direction: string;
    }): Promise<PaginatedResponse<RuleExecuteHistory>> => {
      if (!params.rule_id || params.rule_id === "")
        return {
          items: [],
          metadata: {
            page: 1,
            page_size: 20,
            total: 0,
            pages: 0,
            has_next: false,
            has_prev: false,
          },
        };
      const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/rules/executions`, {
        params,
      });
      console.log("Response from getHistoriesByRule:", response.data);
      return response.data;
    },
    [],
  );

  const getHistorieDetail = useCallback(
    async (execution_id: string): Promise<RuleExecuteHistory> => {
      const response = await axiosInstance.get(
        `${generateBaseOptimizerUrl()}/rules/executions/${execution_id}/detail`,
      );
      return response.data;
    },
    [],
  );

  const getAllHistories = useCallback(
    async (params: {
      rule_id?: string;
      page?: number;
      page_size?: number;
      sort_by?: string;
      sort_order?: "asc" | "desc";
      start_date?: string;
      end_date?: string;
      user?: string;
      action?: string;
      rule_name?: string;
    }): Promise<PaginatedResponse<RuleHistory>> => {
      const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/rules/audit-logs`, {
        params,
      });
      console.log("Response from getAllHistories:", response.data);
      return response.data;
    },
    [],
  );

  const getActionPending = useCallback(
    async (params: {
      page?: number;
      size?: number;
      sort_by?: string;
      sort_order?: "asc" | "desc";
      action_type?: string;
      target_id?: string;
      rule_id?: string;
      requested_after?: string;
      requested_before?: string;
      updated_after?: string;
      updated_before?: string;
    }): Promise<PaginatedResponse<ActionPendingData>> => {
      const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/actions/pending`, {
        params,
      });
      console.log("Response from getActionPending:", response.data);
      return response.data;
    },
    [],
  );

  const getTargetHasActionPending = useCallback(
    async (params: {
      filters?: GeneralFilter;
      page?: number;
      size?: number;
    }): Promise<PaginatedResponse<TargetHasActionPendingData>> => {
      const queryParams: any = {
        ...params,
        filters: params.filters ? JSON.stringify(params.filters) : undefined,
      };
      const response = await axiosInstance.get(
        `${generateBaseOptimizerUrl("v2")}/actions/pending/by-target`,
        { params: queryParams },
      );
      return response.data;
    },
    [],
  );

  const getRuleHasActionPending = useCallback(
    async (
      target_id: string,
      params: {
        target_type: string;
      },
    ): Promise<PaginatedResponse<RuleHasActionPendingData>> => {
      const response = await axiosInstance.get(
        `${generateBaseOptimizerUrl()}/actions/pending/by-target/${target_id}`,
        { params },
      );
      return response.data;
    },
    [],
  );

  const postActionPending = useCallback(
    async (params: { action_request_ids: string[]; approved: boolean }): Promise<void> => {
      const response = await axiosInstance.post(
        `${generateBaseOptimizerUrl()}/actions/batch-respond`,
        params,
      );
      return response.data;
    },
    [],
  );

  const getActionPendingById = useCallback(async (id: string): Promise<ActionPendingData> => {
    const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/actions/pending/${id}`);
    console.log("Response from getActionPendingById:", response.data);
    return response.data;
  }, []);

  const updateActionToExpired = useCallback(async (id: string): Promise<string[]> => {
    const response = await axiosInstance.put(`${generateBaseOptimizerUrl()}/actions/${id}/expire`);
    return response.data;
  }, []);

  const getActionStatus = useCallback(async (id: string): Promise<ActionRequestStatusResponse> => {
    const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/actions/${id}/status`);
    return response.data;
  }, []);

  const actionResponsePending = useCallback(
    async (
      id: string,
      params: {
        approved: boolean;
        approver_info: string | "";
      },
    ) => {
      const response = await axiosInstance.post(
        `${generateBaseOptimizerUrl()}/actions/${id}/respond`,
        params,
      );
      console.log("Response from actionResponsePending:", response.data);
      return response.data;
    },
    [],
  );

  const getFakeCampaigns = useCallback(
    async (params: {
      page?: number;
      page_size?: number | 50;
      sort_by?: string;
      sort_order?: "asc" | "desc";
      platform?: string;
      campaign_type?: string;
      country_code?: string;
      is_active?: boolean;
      is_campaign_budget?: boolean;
    }): Promise<PaginatedResponse<FakeCampaign>> => {
      const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/fake-campaigns`, {
        params,
      });
      console.log("Response from getFakeCampaigns:", response.data);
      return response.data;
    },
    [],
  );

  const createFakeCampaigns = useCallback(async (data: object): Promise<FakeCampaign> => {
    const response = await axiosInstance.post(`${generateBaseOptimizerUrl()}/fake-campaigns`, data);
    console.log("Response from createFakeCampaigns:", data, response.data);
    return response.data;
  }, []);

  const updateFakeCampaign = useCallback(
    async (id: string, data: object): Promise<FakeCampaign> => {
      const response = await axiosInstance.put(
        `${generateBaseOptimizerUrl()}/fake-campaigns/${id}`,
        data,
      );
      console.log("Response from updateFakeCampaign:", data, response.data);
      return response.data;
    },
    [],
  );

  const deleteFakeCampaign = useCallback(async (id: string): Promise<void> => {
    const response = await axiosInstance.delete(
      `${generateBaseOptimizerUrl()}/fake-campaigns/${id}`,
    );
    console.log("Response from deleteFakeCampaign:", response.data);
    return response.data;
  }, []);

  const getUriFakeMapping = useMemo(
    () => ({
      campaign: `${generateBaseOptimizerUrl()}/fake-campaigns`,
      adset: `${generateBaseOptimizerUrl()}/fake-adsets`,
      ad: `${generateBaseOptimizerUrl()}/fake-ads`,
    }),
    [],
  );

  const updateManualMetrics = useCallback(
    async (
      targetType: string,
      params: {
        campaign_id?: string;
        adset_id?: string;
        metrics: Array<{
          report_date: string;
          metric: FakeMetrics;
        }>;
      },
    ): Promise<void> => {
      const response = await axiosInstance.post(
        `${getUriFakeMapping[targetType as keyof typeof getUriFakeMapping]}/manual-metrics`,
        params,
      );
      console.log("Response from updateManualMetrics:", response.data);
      return response.data;
    },
    [getUriFakeMapping],
  );

  const getFakeAdsets = useCallback(
    async (params: {
      page?: number;
      page_size?: number | 50;
      sort_by?: string;
      sort_order?: "asc" | "desc";
      campaign_id?: string | undefined;
    }): Promise<PaginatedResponse<FakeAdset>> => {
      const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/fake-adsets`, {
        params,
      });
      console.log("Response from getFakeAdsets:", response.data);
      return response.data;
    },
    [],
  );

  const createFakeAdsets = useCallback(async (data: object): Promise<FakeAdset> => {
    const response = await axiosInstance.post(`${generateBaseOptimizerUrl()}/fake-adsets`, data);
    console.log("Response from createFakeAdset:", data, response.data);
    return response.data;
  }, []);

  const updateFakeAdset = useCallback(async (id: string, data: object): Promise<FakeAdset> => {
    const response = await axiosInstance.put(
      `${generateBaseOptimizerUrl()}/fake-adsets/${id}`,
      data,
    );
    console.log("Response from updateFakeAdset:", data, response.data);
    return response.data;
  }, []);

  const deleteFakeAdset = useCallback(async (id: string): Promise<void> => {
    const response = await axiosInstance.delete(`${generateBaseOptimizerUrl()}/fake-adsets/${id}`);
    console.log("Response from deleteFakeAdset:", response.data);
    return response.data;
  }, []);

  const getFakeFacebookTargets = useCallback(
    async (params: {
      page?: number;
      page_size?: number;
      sort_by?: string;
      sort_order?: "asc" | "desc";
      platform?: string;
      country_code?: string;
    }): Promise<FakeFacebookHierarchicalResponse> => {
      const response = await axiosInstance.get(
        `${generateBaseOptimizerUrl()}/fake-facebook/hierarchical`,
        {
          params,
        },
      );
      console.log("Response from getFakeCampaignsHierarchical:", response.data);
      return response.data;
    },
    [],
  );

  const getFakeAds = useCallback(
    async (params: {
      page?: number;
      page_size?: number | 50;
      sort_by?: string;
      sort_order?: "asc" | "desc";
      adset_id?: string | undefined;
    }): Promise<PaginatedResponse<FakeAd>> => {
      const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/fake-ads`, {
        params,
      });
      console.log("Response from getFakeAds:", response.data);
      return response.data;
    },
    [],
  );

  const createFakeAds = useCallback(async (data: object): Promise<FakeAd> => {
    const response = await axiosInstance.post(`${generateBaseOptimizerUrl()}/fake-ads`, data);
    console.log("Response from createFakeAd:", data, response.data);
    return response.data;
  }, []);

  const updateFakeAd = useCallback(async (id: string, data: object): Promise<FakeAd> => {
    const response = await axiosInstance.put(`${generateBaseOptimizerUrl()}/fake-ads/${id}`, data);
    console.log("Response from updateFakeAd:", data, response.data);
    return response.data;
  }, []);

  const deleteFakeAd = useCallback(async (id: string): Promise<void> => {
    const response = await axiosInstance.delete(`${generateBaseOptimizerUrl()}/fake-ads/${id}`);
    console.log("Response from deleteFakeAd:", response.data);
    return response.data;
  }, []);

  const getGameMetricsByGameId = useCallback(
    async (gameId: string): Promise<GameMetricsConverted[]> => {
      const response = await axiosInstance.get(
        `${generateBaseOptimizerUrl()}/games/${gameId}/metrics`,
      );
      console.log("Response from getGameMetricsByGameId:", gameId, response.data);
      return response.data;
    },
    [],
  );

  const getListAppName = useCallback(async (): Promise<
    { app_name_id: string; app_name: string }[]
  > => {
    try {
      const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/games`);
      console.log("Response from getListAppName:", response.data);
      if (response.data && Array.isArray(response.data)) {
        return response.data;
      }
      return [];
    } catch (error) {
      return [];
    }
  }, []);

  const fakeGameMetrics = useCallback(async (gameMetrics: GameMetrics): Promise<void> => {
    const response = await axiosInstance.post(
      `${generateBaseOptimizerUrl()}/fake/game-metrics/manual-metrics`,
      gameMetrics,
    );
    console.log("Response from fakeGameMetrics:", response.data);
    return response.data;
  }, []);

  const deleteFakeGameMetrics = useCallback(async (data: DeleteGameMetricInput): Promise<void> => {
    const response = await axiosInstance.delete(
      `${generateBaseOptimizerUrl()}/fake/game-metrics/`,
      { data },
    );
    return response.data;
  }, []);

  const triggerOptimizerSync = useCallback(async (): Promise<void> => {
    try {
      await axiosInstance.post(`${generateBaseOptimizerUrl()}/campaigns/sync`);
    } catch (error) {
      console.error("Error triggering optimizer sync:", error);
      throw error;
    }
  }, []);

  const getActionExecutions = useCallback(
    async (params: {
      page?: number;
      size?: number;
      sort_by?: string;
      sort_order?: string;
      filters?: ExecutionFilter;
    }) => {
      const queryParams: any = {
        ...params,
        filters: params.filters ? JSON.stringify(params.filters) : undefined,
      };
      const response = await axiosInstance.get(
        `${generateBaseOptimizerUrl("v2")}/actions/executions`,
        { params: queryParams },
      );
      console.log("Response from getActionExecutions:", response.data);
      return response.data;
    },
    [],
  );

  const getConflictActionPending = useCallback(
    async (target_id: string): Promise<ConflictingPendingActionsResponse> => {
      const response = await axiosInstance.get(
        `${generateBaseOptimizerUrl()}/actions/pending/conflict-with-target/${target_id}`,
      );
      return response.data;
    },
    [],
  );

  // Optimizer Settings API Functions
  const getOptimizerSettings = useCallback(
    async (keys?: string[]): Promise<Record<string, any>> => {
      const params = keys ? { keys } : {};
      const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/optimizer/settings`, {
        params,
      });
      console.log("Response from getOptimizerSettings:", response.data);
      return response.data;
    },
    [],
  );

  const updateOptimizerSettings = useCallback(
    async (settings: Record<string, any>): Promise<Record<string, any>> => {
      const response = await axiosInstance.patch(
        `${generateBaseOptimizerUrl()}/optimizer/settings`,
        { settings },
      );
      console.log("Response from updateOptimizerSettings:", settings, response.data);
      return response.data;
    },
    [],
  );

  const restoreOptimizerDefaults = useCallback(async (): Promise<any> => {
    const response = await axiosInstance.post(
      `${generateBaseOptimizerUrl()}/optimizer/settings/restore-defaults`,
    );
    console.log("Response from restoreOptimizerDefaults:", response.data);
    return response.data;
  }, []);

  const getAggregatedMetrics = useCallback(
    async (params: AggregatedMetricsParams): Promise<AggregatedMetricsResponse> => {
      const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/metrics/agg`, {
        params,
      });
      return response.data;
    },
    [],
  );
  const getAggregatedGameMetrics = useCallback(
    async (params: AggregatedMetricsGameParams): Promise<AggregatedMetricsResponse> => {
      const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/metrics/agg_games`, {
        params,
      });
      return response.data;
    },
    [],
  );

  const createFakeTarget = useCallback(
    async (
      targetType: "campaign" | "adset" | "ad",
      data: any,
      workspaceId: string,
      adAccountId: string,
    ): Promise<FakeCampaign | FakeAdset | FakeAd> => {
      const response = await axiosInstance.post(
        `${generateBaseOptimizerUrl()}/fake-facebook/${targetType}`,
        data,
        {
          params: {
            workspace_id: workspaceId,
            ad_account_id: adAccountId,
          },
        },
      );
      console.log("Response from createFakeTarget:", targetType, data, response.data);
      return response.data;
    },
    [],
  );

  const updateFakeTarget = useCallback(
    async (
      targetType: "campaign" | "adset" | "ad",
      targetId: string,
      data: any,
    ): Promise<FakeCampaign | FakeAdset | FakeAd> => {
      const response = await axiosInstance.put(
        `${generateBaseOptimizerUrl()}/fake-facebook/${targetType}/${targetId}`,
        data,
      );
      console.log("Response from updateFakeTarget:", targetType, targetId, data, response.data);
      return response.data;
    },
    [],
  );

  const deleteFakeTarget = useCallback(
    async (
      targetType: "campaign" | "adset" | "ad",
      targetId: string,
      workspaceId: string,
      adAccountId: string,
    ): Promise<void> => {
      await axiosInstance.delete(
        `${generateBaseOptimizerUrl()}/fake-facebook/${targetType}/${targetId}`,
        {
          params: {
            workspace_id: workspaceId,
            ad_account_id: adAccountId,
          },
        },
      );
      console.log("Response from deleteFakeTarget:", targetType, targetId);
    },
    [],
  );

  return {
    getRules: getRulesV2,
    triggerRule,
    createRule,
    updateRule,
    updateRuleStatus,
    deleteRule,
    getRuleStats,
    getRuleMappings,
    updateRuleMappings,
    updateRuleMappingsByFilter,
    getTargets,
    getTargetsV1,
    getTargetsByFilter,
    getTargetById,
    getTargetMetricsById,
    getHistoriesByRule,
    getHistorieDetail,
    getAllHistories,
    getActionPending,
    getActionPendingById,
    updateActionToExpired,
    getActionStatus,
    actionResponsePending,
    getFakeCampaigns,
    createFakeCampaigns,
    updateFakeCampaign,
    deleteFakeCampaign,
    updateManualMetrics,
    getTargetHasActionPending,
    getRuleHasActionPending,
    postActionPending,
    getFakeAdsets,
    createFakeAdsets,
    updateFakeAdset,
    deleteFakeAdset,
    getFakeAds,
    createFakeAds,
    updateFakeAd,
    deleteFakeAd,
    fakeGameMetrics,
    deleteFakeGameMetrics,
    getGameMetricsByGameId,
    getListAppName,
    triggerOptimizerSync,
    getActionExecutions,
    getConflictActionPending,
    // Optimizer Settings API Functions
    getOptimizerSettings,
    updateOptimizerSettings,
    restoreOptimizerDefaults,
    // Metrics API Functions
    getAggregatedMetrics,
    getAggregatedGameMetrics,
    // Hierarchical fake data API
    getFakeFacebookTargets,
    // Unified fake target API
    createFakeTarget,
    updateFakeTarget,
    deleteFakeTarget,
  };
};
