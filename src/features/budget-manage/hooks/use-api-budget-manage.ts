// Budget Manage API Hook

import { useCallback, useState } from "react";

import type {
  ApiBudgetManageResponse,
  AppNamesData,
  ApproveResponse,
  CurrentPerformanceData,
  DashboardKPIs,
  FilterOptions,
  FilterState,
  MonthlyTrendData,
  PendingApprovalItem,
  Phase1FormData,
  PreviousMonthData,
  TrackingItem,
  TrackingItemExtended,
  UniversalAppNamesData,
  UserRole,
} from "../budget-manage-types";

import {
  MOCK_APP_NAMES_DATA,
  MOCK_CURRENT_PERFORMANCE_DATA,
  MOCK_DASHBOARD_KPIS,
  MOCK_FILTER_OPTIONS,
  MOCK_MONTHLY_TREND_DATA,
  MOCK_UNIVERSAL_APP_NAMES_DATA,
} from "../budget-manage-constants";
import { transformTrackingItemsData } from "../budget-manage-utils";
import { generateBaseOptimizerUrl } from "@/lib/utils";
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
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  // ============================================================================
  // Phase 1 - Initial Approval
  // ============================================================================

  /**
   * Get previous month performance data
   */
  const getPreviousMonthData = useCallback(
    async (filters?: FilterState): Promise<ApiBudgetManageResponse<PreviousMonthData>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        const queryParams = transformFilters(filters);
        const response = await axiosInstance.get(
          `${FEATURE_API_URL}/init-plan/last-month-summary`,
          {
            params: queryParams,
          },
        );
        return { data: response.data };
      } catch (error: any) {
        setIsError(true);
        console.error("Error fetching previous month data:", error);
        return { error: error.response?.data?.message || "Failed to fetch previous month data" };
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  /**
   * Get pending approvals for finance/CEO roles
   */
  const getPendingApprovals = useCallback(
    async (
      role: UserRole,
      filters?: FilterState,
    ): Promise<ApiBudgetManageResponse<PendingApprovalItem[]>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        const queryParams = transformFilters(filters);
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
    [],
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
  const getCurrentPerformanceData = useCallback(
    async (filters: FilterState): Promise<ApiBudgetManageResponse<CurrentPerformanceData[]>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        const queryParams = transformFilters(filters);
        const response = await axiosInstance.get(`${FEATURE_API_URL}/official-plan/performance`, {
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
    [],
  );

  /**
   * Get pending approvals for finance/CEO roles in phase 2
   */
  const getPhase2PendingApprovals = useCallback(
    async (
      role: UserRole,
      filters?: FilterState,
    ): Promise<ApiBudgetManageResponse<PendingApprovalItem[]>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        const queryParams = transformFilters(filters);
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
    [],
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
    [],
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
    [],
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
    [],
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

  // ============================================================================
  // Filter Options
  // ============================================================================

  /**
   * Get filter options for FilterBar
   */
  const getFilterOptions = useCallback(async (): Promise<
    ApiBudgetManageResponse<FilterOptions>
  > => {
    setIsLoading(true);
    setIsError(false);

    try {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return { data: MOCK_FILTER_OPTIONS };
    } catch (error: any) {
      setIsError(true);
      console.error("Error fetching filter options:", error);
      // Fallback to mock data on error
      return { data: MOCK_FILTER_OPTIONS };
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    isError,
    // Phase 1
    getPreviousMonthData,
    getPendingApprovals,
    submitBudgetRequest,
    approveInitPlan,
    // Phase 2
    getCurrentPerformanceData,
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
    // Filters
    getFilterOptions,
  };
};

export default useApiBudgetManage;
