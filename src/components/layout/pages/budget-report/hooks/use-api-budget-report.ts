import axiosInstance from "@/lib/axios-instance";
import { generateBaseOptimizerUrl } from "@/lib/utils";
import { useCallback } from "react";
import {
  BudgetMetadata,
  CreateOrUpdateReportRequest,
  ReportIdentifier,
  ReportResponse,
  RequestApproveChanges,
} from "../budget-projection/budget-projection-types";

export interface BudgetReportFilter {
  country?: string[];
  game_group?: string[];
  portal?: string[];
  platform?: string[];
  month?: string;
  version?: string[];
}

export interface BudgetReportParams {
  report_month: string;
  filters?: BudgetReportFilter;
  group_by?: string[];
}

export const useApiBudgetReport = () => {
  /**
   * Get budget reports for a specific month and version
   * @param params.report_month - Required: Report month in yyyy-MM format (e.g., "2025-11")
   * @param params.filters - Optional: Filter criteria (country_code, game_group, portal, platform)
   * @param params.group_by - Optional: Fields to group by
   */
  const getBudgetReports = useCallback(
    async (params: BudgetReportParams): Promise<ReportResponse[]> => {
      const queryParams: any = {
        report_month: params.report_month,
        filters: params.filters ? JSON.stringify(params.filters) : undefined,
        group_by: params.group_by,
      };

      const response = await axiosInstance.get(`${generateBaseOptimizerUrl()}/budget_report`, {
        params: queryParams,
        paramsSerializer: {
          indexes: null, // Serialize arrays without indexes
        },
      });

      // Backend returns { items: [...] } without pagination metadata
      const items = response.data.items || [];
      return items;
    },
    [],
  );

  /**
   * Get budget reports approved history
   * @param params - Required: Report identifier
   */
  const getApprovedHistory = useCallback(
    async (params: ReportIdentifier): Promise<ReportResponse[]> => {
      const queryParams: any = {
        portal: params.portal,
        platform: params.platform,
        report_month: params.report_month,
      };

      const response = await axiosInstance.get(
        `${generateBaseOptimizerUrl()}/budget_report/approved-history`,
        {
          params: queryParams,
        },
      );

      // Backend returns { items: [...] } without pagination metadata
      const items = response.data.items || [];
      return items;
    },
    [],
  );

  /**
   * Get all available metadata for filtering and creating reports
   * Returns countries, game_groups, portals, and platforms
   */
  const getMetadata = useCallback(async (): Promise<BudgetMetadata> => {
    const response = await axiosInstance.get(
      `${generateBaseOptimizerUrl()}/budget_report/metadata`,
    );
    return response.data;
  }, []);

  /**
   * Try clone last month's report
   */
  const cloneLastMonthReport = useCallback(async (report_month: string): Promise<any> => {
    const response = await axiosInstance.post(`${generateBaseOptimizerUrl()}/budget_report/clone`, {
      report_month: report_month,
    });
    return response.data;
  }, []);

  /**
   * Create or update a budget report (idempotent operation)
   * If report exists with same metadata + month, it will be updated
   * If not, a new report will be created
   */
  const createOrUpdateReport = useCallback(
    async (data: CreateOrUpdateReportRequest): Promise<ReportResponse> => {
      const response = await axiosInstance.put(`${generateBaseOptimizerUrl()}/budget_report`, data);
      return response.data;
    },
    [],
  );

  /**
   * Approve one or multiple PENDING budget reports
   * This will create a new version for ALL reports in the affected months
   * @param identifiers - Array of report approved
   */
  const approveReports = useCallback(
    async (identifiers: ReportIdentifier[]): Promise<ReportResponse[]> => {
      const payload: RequestApproveChanges = {
        changes: identifiers || [],
        is_approved: true,
      };
      const response = await axiosInstance.post(
        `${generateBaseOptimizerUrl()}/budget_report/approve`,
        payload,
      );
      return response.data;
    },
    [],
  );

  /**
   * Decline one or multiple budget reports
   * This will create a new version for ALL reports in the affected months
   * @param identifiers - Array of report declined
   */
  const declineReports = useCallback(
    async (identifiers: ReportIdentifier[]): Promise<ReportResponse[]> => {
      const payload: RequestApproveChanges = {
        changes: identifiers || [],
        is_approved: false,
      };
      const response = await axiosInstance.post(
        `${generateBaseOptimizerUrl()}/budget_report/approve`,
        payload,
      );
      return response.data;
    },
    [],
  );

  /**
   * Add or remove a Marketing Field
   * This will create a new version for ALL reports in the affected months
   * @param fieldKey - The key of the Marketing Field to add or remove
   * @param displayName - The display name of the Marketing Field to add or remove
   * @param action - 'create' to add the field, 'delete' to remove the field
   */
  const updateMktField = useCallback(
    async (
      fieldKey: string,
      displayName: string,
      report_month: string,
      action: "create" | "delete",
    ) => {
      const payload = {
        field_key: fieldKey,
        display_name: displayName,
        report_month: report_month,
        action: action,
      };
      const response = await axiosInstance.post(
        `${generateBaseOptimizerUrl()}/budget_report/field-definitions`,
        payload,
      );
      return response.data;
    },
    [],
  );

  /**
   * Delete a budget report
   * @param params - Report identifier (portal, platform, report_month - NO version)
   */
  const deleteReport = useCallback(
    async (params: Omit<ReportIdentifier, "version">): Promise<void> => {
      const queryParams = {
        portal: params.portal,
        platform: params.platform,
        report_month: params.report_month,
      };

      await axiosInstance.delete(`${generateBaseOptimizerUrl()}/budget_report`, {
        params: queryParams,
      });
    },
    [],
  );

  return {
    getBudgetReports,
    getApprovedHistory,
    getMetadata,
    cloneLastMonthReport,
    createOrUpdateReport,
    approveReports,
    declineReports,
    updateMktField,
    deleteReport,
  };
};
