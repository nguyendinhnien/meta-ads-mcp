import axiosInstance from "@/lib/axios-instance";
import { generateBaseOptimizerUrl } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useCallback } from "react";
import { BUDGET_REPORT_MANAGER_WORKSPACE_CODE } from "../budget-report-constants";
import {
    DayStatisticParams,
    DayStatsListResponse,
    MonthStatisticParams,
    MonthStatsListResponse,
} from "../run-rate-analysis/run-rate-types";

export const useRunRateAnalysis = () => {
  const { keys } = useKeys();
  const role =
    keys.userInfo?.workspaces?.find((w) => w.workspaceCode === BUDGET_REPORT_MANAGER_WORKSPACE_CODE)
      ?.role ?? "";

  /**
   * Get monthly budget statistics
   * @param params - Month statistic parameters
   */
  const getSummaryData = useCallback(
    async (params: MonthStatisticParams): Promise<MonthStatsListResponse> => {
      const queryParams: any = {
        report_month: params.report_month,
        filters: params.filters ? JSON.stringify(params.filters) : undefined,
        group_by: params.group_by,
        role: role,
      };

      const response = await axiosInstance.get(
        `${generateBaseOptimizerUrl()}/budget_statistic/month`,
        {
          params: queryParams,
          paramsSerializer: {
            indexes: null, // Serialize arrays without indexes
          },
        },
      );

      return response.data;
    },
    [role],
  );

  /**
   * Get daily budget statistics
   * @param params - Day statistic parameters
   */
  const getDailyData = useCallback(
    async (params: DayStatisticParams): Promise<DayStatsListResponse> => {
      const queryParams: any = {
        from_date: params.from_date,
        to_date: params.to_date,
        filters: params.filters ? JSON.stringify(params.filters) : undefined,
        group_by: params.group_by,
        role: role,
      };

      const response = await axiosInstance.get(
        `${generateBaseOptimizerUrl()}/budget_statistic/day`,
        {
          params: queryParams,
          paramsSerializer: {
            indexes: null, // Serialize arrays without indexes
          },
        },
      );

      return response.data;
    },
    [role],
  );

  return {
    getSummaryData,
    getDailyData,
  };
};
