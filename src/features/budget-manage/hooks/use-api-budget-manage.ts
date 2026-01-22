// Budget Manage API Hook
// Returns mock data with setTimeout delays to simulate API calls
// Later, when backend is ready, update methods to call real APIs

import { useCallback, useState } from "react";

import type {
  FilterState,
  TrackingData,
  MonthlyTrendData,
  DashboardKPIs,
  UniversalAppNamesData,
  AppNamesData,
  Phase1FormData,
  UserRole,
  PreviousMonthData,
  CurrentPerformanceData,
  FilterOptions,
  PendingApprovalItem,
  ApiBudgetManageResponse,
} from "../budget-manage-types";

import {
  MOCK_TRACKING_DATA,
  MOCK_MONTHLY_TREND_DATA,
  MOCK_DASHBOARD_KPIS,
  MOCK_UNIVERSAL_APP_NAMES_DATA,
  MOCK_APP_NAMES_DATA,
  MOCK_PREVIOUS_MONTH_DATA,
  MOCK_CURRENT_PERFORMANCE_DATA,
  MOCK_FILTER_OPTIONS,
  MOCK_PENDING_APPROVALS_DATA,
} from "../budget-manage-constants";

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
        // Simulate API delay
        await new Promise((resolve) => setTimeout(resolve, 300));
        return { data: MOCK_PREVIOUS_MONTH_DATA };
      } catch (error: any) {
        setIsError(true);
        console.error("Error fetching previous month data:", error);
        return { error: error.response?.data?.message || "Failed to fetch previous month data" };
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Get pending approvals for finance/CEO roles
   */
  const getPendingApprovals = useCallback(
    async (role: UserRole): Promise<ApiBudgetManageResponse<PendingApprovalItem[]>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        await new Promise((resolve) => setTimeout(resolve, 300));
        return { data: MOCK_PENDING_APPROVALS_DATA };
      } catch (error: any) {
        setIsError(true);
        console.error("Error fetching pending approvals:", error);
        return { error: error.response?.data?.message || "Failed to fetch pending approvals" };
      } finally {
        setIsLoading(false);
      }
    },
    []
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
    []
  );

  // ============================================================================
  // Phase 2 - Official Approval
  // ============================================================================

  /**
   * Get current performance data compared to initial approval
   */
  const getCurrentPerformanceData = useCallback(
    async (filters?: FilterState): Promise<ApiBudgetManageResponse<CurrentPerformanceData[]>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        await new Promise((resolve) => setTimeout(resolve, 300));
        return { data: MOCK_CURRENT_PERFORMANCE_DATA };
      } catch (error: any) {
        setIsError(true);
        console.error("Error fetching current performance data:", error);
        return { error: error.response?.data?.message || "Failed to fetch current performance data" };
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Submit revision for approval
   */
  const submitRevision = useCallback(
    async (appName: string, revisionData: Record<string, unknown>): Promise<ApiBudgetManageResponse<void>> => {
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
    []
  );

  /**
   * Approve revision
   */
  const approveRevision = useCallback(
    async (id: string, role: UserRole): Promise<ApiBudgetManageResponse<void>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        console.log("Approving revision (mock):", id, role);
        await new Promise((resolve) => setTimeout(resolve, 500));
        return { data: undefined };
      } catch (error: any) {
        setIsError(true);
        console.error("Error approving revision:", error);
        return { error: error.response?.data?.message || "Failed to approve revision" };
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Reject revision
   */
  const rejectRevision = useCallback(
    async (id: string, reason: string, role: UserRole): Promise<ApiBudgetManageResponse<void>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        console.log("Rejecting revision (mock):", id, reason, role);
        await new Promise((resolve) => setTimeout(resolve, 500));
        return { data: undefined };
      } catch (error: any) {
        setIsError(true);
        console.error("Error rejecting revision:", error);
        return { error: error.response?.data?.message || "Failed to reject revision" };
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // ============================================================================
  // Phase 3 - Tracking
  // ============================================================================

  /**
   * Get tracking data with optional filters
   */
  const getTrackingData = useCallback(
    async (filters?: FilterState): Promise<ApiBudgetManageResponse<TrackingData[]>> => {
      setIsLoading(true);
      setIsError(false);

      try {
        console.log("Fetching tracking data (mock) with filters:", filters);
        await new Promise((resolve) => setTimeout(resolve, 300));

        // Filter mock data client-side
        let data = [...MOCK_TRACKING_DATA];
        if (filters) {
          if (filters.appName && filters.appName !== "All") {
            data = data.filter((item) => item.appName === filters.appName);
          }
          if (filters.channel && filters.channel !== "All") {
            data = data.filter((item) => item.channel === filters.channel);
          }
          if (filters.platform && filters.platform !== "All") {
            data = data.filter((item) => item.platform === filters.platform);
          }
        }
        return { data };
      } catch (error: any) {
        setIsError(true);
        console.error("Error fetching tracking data:", error);
        return { error: error.response?.data?.message || "Failed to fetch tracking data" };
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // ============================================================================
  // Phase 4 - Reporting
  // ============================================================================

  /**
   * Get monthly trend data for charts
   */
  const getMonthlyTrendData = useCallback(
    async (): Promise<ApiBudgetManageResponse<MonthlyTrendData[]>> => {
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
    },
    []
  );

  /**
   * Get dashboard KPIs
   */
  const getDashboardKPIs = useCallback(
    async (): Promise<ApiBudgetManageResponse<DashboardKPIs>> => {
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
    },
    []
  );

  /**
   * Get universal app names data
   */
  const getUniversalAppNamesData = useCallback(
    async (): Promise<ApiBudgetManageResponse<UniversalAppNamesData[]>> => {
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
    },
    []
  );

  /**
   * Get individual app names data
   */
  const getAppNamesData = useCallback(
    async (): Promise<ApiBudgetManageResponse<AppNamesData[]>> => {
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
    },
    []
  );

  // ============================================================================
  // Filter Options
  // ============================================================================

  /**
   * Get filter options for FilterBar
   */
  const getFilterOptions = useCallback(
    async (): Promise<ApiBudgetManageResponse<FilterOptions>> => {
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
    },
    []
  );

  return {
    isLoading,
    isError,
    // Phase 1
    getPreviousMonthData,
    getPendingApprovals,
    submitBudgetRequest,
    // Phase 2
    getCurrentPerformanceData,
    submitRevision,
    approveRevision,
    rejectRevision,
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
