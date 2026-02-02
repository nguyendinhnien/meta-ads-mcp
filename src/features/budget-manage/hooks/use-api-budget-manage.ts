// Budget Manage API Hook

import { useCallback, useState } from "react";

import type {
  ApiBudgetManageResponse,
  AppNamesData,
  ApproveResponse,
  BudgetManageMetadata,
  DashboardKPIs,
  FilterState,
  MonthlyTrendData,
  MonthOverviewData,
  PendingApprovalItem,
  Phase1FormData,
  TrackingItem,
  TrackingItemExtended,
  UniversalAppNamesData,
} from "../budget-manage-types";

import {
  MOCK_APP_NAMES_DATA,
  MOCK_DASHBOARD_KPIS,
  MOCK_MONTHLY_TREND_DATA,
  MOCK_UNIVERSAL_APP_NAMES_DATA,
} from "../budget-manage-constants";
import { BUDGET_REPORT_MANAGER_WORKSPACE_CODE } from "@/features/budget-report/budget-report-constants";
import { transformTrackingItemsData } from "../budget-manage-utils";
import { generateBaseOptimizerUrl } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import axiosInstance from "@/lib/axios-instance";

const FEATURE_API_URL = `${generateBaseOptimizerUrl()}/ua-budget`;

const transformFilters = (filters: FilterState | undefined): Record<string, string> => {
  const transformedFilters: Record<string, string> = {};

  if (!filters) return transformedFilters;

  if (filters.month) {
    transformedFilters.report_month = filters.month;
  }
  if (filters.appName) {
    transformedFilters.app_name = filters.appName;
  }
  if (filters.channel) {
    transformedFilters.channel = filters.channel;
  }
  if (filters.platform) {
    transformedFilters.platform = filters.platform;
  }

  return transformedFilters;
};

/**
 * Custom hook for Budget Manage API operations
 * Currently returns mock data - will be updated to call real APIs when backend is ready
 */
export const useApiBudgetManage = () => {
  const { keys } = useKeys();
  const role =
    keys.userInfo?.workspaces?.find((w) => w.workspaceCode === BUDGET_REPORT_MANAGER_WORKSPACE_CODE)
      ?.role ?? "";

  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  // Budget metadata
  const getMetadata = useCallback(async (): Promise<
    ApiBudgetManageResponse<BudgetManageMetadata>
  > => {
    setIsLoading(true);
    setIsError(false);

    try {
      const response = await axiosInstance.get(`${FEATURE_API_URL}/metadata`, {
        params: { role },
      });
      await new Promise((resolve) => setTimeout(resolve, 300));
      return { data: response.data };
    } catch (error: any) {
      setIsError(true);
      console.error("Error fetching budget metadata:", error);
      return { error: error.response?.data?.message || "Failed to fetch budget metadata" };
    } finally {
      setIsLoading(false);
    }
  }, [role]);

  // ============================================================================
  // Phase 1 - Initial Approval
  // ============================================================================

  /**
   * Get previous month performance data
   */
  const getLastMonthOverview = useCallback(
    async (filters?: FilterState): Promise<ApiBudgetManageResponse<MonthOverviewData[]>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        const queryParams = transformFilters(filters);
        queryParams.role = role;
        const response = await axiosInstance.get(
          `${FEATURE_API_URL}/init-plan/last-month-overview`,
          {
            params: queryParams,
          },
        );
        return { data: response.data.items };
      } catch (error: any) {
        setIsError(true);
        console.error("Error fetching previous month data:", error);
        return { error: error.response?.data?.message || "Failed to fetch previous month data" };
      } finally {
        setIsLoading(false);
      }
    },
    [role],
  );

  /**
   * Get pending approvals for finance/CEO roles
   */
  const getPendingApprovals = useCallback(
    async (filters?: FilterState): Promise<ApiBudgetManageResponse<PendingApprovalItem[]>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        const queryParams = transformFilters(filters);
        queryParams.role = role;
        const response = await axiosInstance.get(`${FEATURE_API_URL}/init-plan`, {
          params: queryParams,
        });
        return { data: response.data.items };
      } catch (error: any) {
        setIsError(true);
        console.error("Error fetching pending approvals:", error);
        return { error: error.response?.data?.message || "Failed to fetch pending approvals" };
      } finally {
        setIsLoading(false);
      }
    },
    [role],
  );

  /**
   * Submit budget request for initial approval
   */
  const submitBudgetRequest = useCallback(
    async (data: Phase1FormData): Promise<ApiBudgetManageResponse<void>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        console.log("Submitting budget request (mock):", data);
        await new Promise((resolve) => setTimeout(resolve, 500));
        return { data: undefined };
      } catch (error: any) {
        setIsError(true);
        console.error("Error submitting budget request:", error);
        return { error: error.response?.data?.message || "Failed to submit budget request" };
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // ============================================================================
  // Phase 2 - Official Approval
  // ============================================================================

  /**
   * Get current performance data compared to initial approval
   */
  const getCurMonthOverview = useCallback(
    async (filters: FilterState): Promise<ApiBudgetManageResponse<MonthOverviewData[]>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        const queryParams = transformFilters(filters);
        queryParams.role = role;
        const response = await axiosInstance.get(`${FEATURE_API_URL}/official-plan/overview`, {
          params: queryParams,
        });
        return { data: response.data.items };
      } catch (error: any) {
        setIsError(true);
        console.error("Error fetching current performance data:", error);
        return {
          error: error.response?.data?.message || "Failed to fetch current performance data",
        };
      } finally {
        setIsLoading(false);
      }
    },
    [role],
  );

  /**
   * Get pending approvals for finance/CEO roles in phase 2
   */
  const getPhase2PendingApprovals = useCallback(
    async (filters?: FilterState): Promise<ApiBudgetManageResponse<PendingApprovalItem[]>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        const queryParams = transformFilters(filters);
        queryParams.role = role;
        const response = await axiosInstance.get(`${FEATURE_API_URL}/official-plan`, {
          params: queryParams,
        });
        return { data: response.data.items };
      } catch (error: any) {
        setIsError(true);
        console.error("Error fetching pending approvals:", error);
        return { error: error.response?.data?.message || "Failed to fetch pending approvals" };
      } finally {
        setIsLoading(false);
      }
    },
    [role],
  );

  /**
   * Submit revision for approval
   */
  const submitRevision = useCallback(
    async (
      appName: string,
      revisionData: Record<string, unknown>,
    ): Promise<ApiBudgetManageResponse<void>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        console.log("Submitting revision (mock):", appName, revisionData);
        await new Promise((resolve) => setTimeout(resolve, 500));
        return { data: undefined };
      } catch (error: any) {
        setIsError(true);
        console.error("Error submitting revision:", error);
        return { error: error.response?.data?.message || "Failed to submit revision" };
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  /**
   * Approve revision phase 1
   */
  const approveInitPlan = useCallback(
    async (
      id: number,
      action: string,
      reasone: string,
    ): Promise<ApiBudgetManageResponse<ApproveResponse>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        const response = await axiosInstance.post(`${FEATURE_API_URL}/init-plan/${id}/approve`, {
          action: action,
          reject_reason: reasone,
          role: role,
        });
        return response.data;
      } catch (error: any) {
        setIsError(true);
        console.error("Error approving revision:", error);
        return { error: error.response?.data?.message || "Failed to approve revision" };
      } finally {
        setIsLoading(false);
      }
    },
    [role],
  );

  /**
   * Approve revision phase 2
   */
  const approveOfficialPlan = useCallback(
    async (
      id: number,
      action: string,
      reasone: string,
    ): Promise<ApiBudgetManageResponse<ApproveResponse>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        const response = await axiosInstance.post(
          `${FEATURE_API_URL}/official-plan/${id}/approve`,
          {
            action: action,
            reject_reason: reasone,
            role: role,
          },
        );
        return response.data;
      } catch (error: any) {
        setIsError(true);
        console.error("Error approving revision:", error);
        return { error: error.response?.data?.message || "Failed to approve revision" };
      } finally {
        setIsLoading(false);
      }
    },
    [role],
  );

  // ============================================================================
  // Phase 3 - Tracking
  // ============================================================================

  /**
   * Get tracking data with optional filters
   */
  const getTrackingData = useCallback(
    async (
      filters: FilterState,
      selectedVersion: string,
    ): Promise<ApiBudgetManageResponse<TrackingItemExtended[]>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        const queryParams = transformFilters(filters);
        queryParams.role = role;
        queryParams.version = selectedVersion;
        const response = await axiosInstance.get(`${FEATURE_API_URL}/tracking`, {
          params: queryParams,
        });

        const trackingItems: TrackingItem[] = response.data.items;
        // Return TrackingItem[] directly - no transformation
        return { data: transformTrackingItemsData(trackingItems) };
      } catch (error: any) {
        setIsError(true);
        console.error("Error fetching tracking data:", error);
        return { error: error.response?.data?.message || "Failed to fetch tracking data" };
      } finally {
        setIsLoading(false);
      }
    },
    [role],
  );

  // ============================================================================
  // Phase 4 - Reporting
  // ============================================================================

  /**
   * Get monthly trend data for charts
   */
  const getMonthlyTrendData = useCallback(async (): Promise<
    ApiBudgetManageResponse<MonthlyTrendData[]>
  > => {
    setIsLoading(true);
    setIsError(false);

    try {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return { data: MOCK_MONTHLY_TREND_DATA };
    } catch (error: any) {
      setIsError(true);
      console.error("Error fetching monthly trend data:", error);
      return { error: error.response?.data?.message || "Failed to fetch monthly trend data" };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Get dashboard KPIs
   */
  const getDashboardKPIs = useCallback(async (): Promise<
    ApiBudgetManageResponse<DashboardKPIs>
  > => {
    setIsLoading(true);
    setIsError(false);

    try {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return { data: MOCK_DASHBOARD_KPIS };
    } catch (error: any) {
      setIsError(true);
      console.error("Error fetching dashboard KPIs:", error);
      return { error: error.response?.data?.message || "Failed to fetch dashboard KPIs" };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Get universal app names data
   */
  const getUniversalAppNamesData = useCallback(async (): Promise<
    ApiBudgetManageResponse<UniversalAppNamesData[]>
  > => {
    setIsLoading(true);
    setIsError(false);

    try {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return { data: MOCK_UNIVERSAL_APP_NAMES_DATA };
    } catch (error: any) {
      setIsError(true);
      console.error("Error fetching universal app names data:", error);
      return { error: error.response?.data?.message || "Failed to fetch universal app names data" };
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Get individual app names data
   */
  const getAppNamesData = useCallback(async (): Promise<
    ApiBudgetManageResponse<AppNamesData[]>
  > => {
    setIsLoading(true);
    setIsError(false);

    try {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return { data: MOCK_APP_NAMES_DATA };
    } catch (error: any) {
      setIsError(true);
      console.error("Error fetching app names data:", error);
      return { error: error.response?.data?.message || "Failed to fetch app names data" };
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    isError,
    getMetadata,
    // Phase 1
    getLastMonthOverview,
    getPendingApprovals,
    submitBudgetRequest,
    approveInitPlan,
    // Phase 2
    getCurMonthOverview,
    getPhase2PendingApprovals,
    submitRevision,
    approveOfficialPlan,
    // Phase 3
    getTrackingData,
    // Phase 4
    getMonthlyTrendData,
    getDashboardKPIs,
    getUniversalAppNamesData,
    getAppNamesData,
  };
};

export default useApiBudgetManage;
