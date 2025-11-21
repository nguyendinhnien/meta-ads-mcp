import { ReportResponse } from "@/components/layout/pages/budget-report/types-budget-report";
import { generateBaseOptimizerUrl } from "@/lib/utils";
import { PaginatedResponse } from "@/lib/types-rule";
import axiosInstance from "@/lib/axios-instance";
import { useCallback } from "react";

export interface BudgetReportFilter {
  country_code?: string[];
  game_group?: string[];
  portal?: string[];
  platform?: string[];
  month?: string;
  version?: string[];
}

export interface BudgetReportParams {
  page?: number;
  page_size?: number;
  filters?: BudgetReportFilter;
  group_by?: string[];
  sort_by?: string;
  sort_order?: "asc" | "desc";
}

export const useApiBudgetReport = () => {
  const getBudgetReports = useCallback(
    async (params: BudgetReportParams): Promise<PaginatedResponse<ReportResponse>> => {
      const queryParams: any = {
        ...params,
        filters: params.filters ? JSON.stringify(params.filters) : undefined,
      };
      const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/budget_report`, {
        params: queryParams,
        paramsSerializer: {
          indexes: null,
        },
      });
      return response.data;
    },
    [],
  );

  return {
    getBudgetReports,
  };
};
