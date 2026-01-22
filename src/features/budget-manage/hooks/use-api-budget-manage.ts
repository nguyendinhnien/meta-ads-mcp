// Budget Manage API Hook
// Pattern follows src/features/budget-report/hooks/use-api-budget-report.ts

import { useCallback, useState } from "react";

import type {
  FilterState,
  TrackingData,
  MonthlyTrendData,
  DashboardKPIs,
  UniversalAppNamesData,
  AppNamesData,
  Phase1FormData,
} from "../budget-manage-types";

import {
  MOCK_TRACKING_DATA,
  MOCK_MONTHLY_TREND_DATA,
  MOCK_DASHBOARD_KPIS,
  MOCK_UNIVERSAL_APP_NAMES_DATA,
  MOCK_APP_NAMES_DATA,
} from "../budget-manage-constants";

// API Response types
interface ApiBudgetManageResponse<T> {
  data?: T;
  error?: string;
}

/**
 * Custom hook for Budget Manage API operations
 * Currently returns mock data - replace with real API calls when backend is ready
 */
export const useApiBudgetManage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  // ============================================================================
  // Phase 1 - Initial Approval
  // ============================================================================

  /**
   * Submit budget request for initial approval
   */
  const submitBudgetRequest = useCallback(
    async (data: Phase1FormData): Promise<ApiBudgetManageResponse<void>> => {
      setIsLoading(true);
      setIsError(false);
      try {
        // TODO: Replace with real API call
        // const response = await axiosInstance.post('/api/budget-manage/submit', data);
        console.log("Submitting budget request:", data);

        // Simulate API delay
        await new Promise((resolve) => setTimeout(resolve, 500));

        return { data: undefined };
      } catch (error) {
        setIsError(true);
        console.error("Error submitting budget request:", error);
        return { error: "Failed to submit budget request" };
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
   * Submit revision for approval
   */
  const submitRevision = useCallback(
    async (appName: string, revisionData: Record<string, unknown>): Promise<ApiBudgetManageResponse<void>> => {
      setIsLoading(true);
      setIsError(false);
      try {
        // TODO: Replace with real API call
        console.log("Submitting revision:", appName, revisionData);
        await new Promise((resolve) => setTimeout(resolve, 500));
        return { data: undefined };
      } catch (error) {
        setIsError(true);
        console.error("Error submitting revision:", error);
        return { error: "Failed to submit revision" };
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
    async (id: string): Promise<ApiBudgetManageResponse<void>> => {
      setIsLoading(true);
      setIsError(false);
      try {
        // TODO: Replace with real API call
        console.log("Approving revision:", id);
        await new Promise((resolve) => setTimeout(resolve, 500));
        return { data: undefined };
      } catch (error) {
        setIsError(true);
        console.error("Error approving revision:", error);
        return { error: "Failed to approve revision" };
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
    async (id: string, reason: string): Promise<ApiBudgetManageResponse<void>> => {
      setIsLoading(true);
      setIsError(false);
      try {
        // TODO: Replace with real API call
        console.log("Rejecting revision:", id, reason);
        await new Promise((resolve) => setTimeout(resolve, 500));
        return { data: undefined };
      } catch (error) {
        setIsError(true);
        console.error("Error rejecting revision:", error);
        return { error: "Failed to reject revision" };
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
        // TODO: Replace with real API call
        // const response = await axiosInstance.get('/api/budget-manage/tracking', { params: filters });
        console.log("Fetching tracking data with filters:", filters);

        // Simulate API delay
        await new Promise((resolve) => setTimeout(resolve, 300));

        // Return mock data - filter if needed
        let data = [...MOCK_TRACKING_DATA];

        if (filters) {
          if (filters.appName) {
            data = data.filter((item) => item.appName === filters.appName);
          }
          if (filters.channel) {
            data = data.filter((item) => item.channel === filters.channel);
          }
          if (filters.platform) {
            data = data.filter((item) => item.platform === filters.platform);
          }
        }

        return { data };
      } catch (error) {
        setIsError(true);
        console.error("Error fetching tracking data:", error);
        return { error: "Failed to fetch tracking data" };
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
        // TODO: Replace with real API call
        await new Promise((resolve) => setTimeout(resolve, 300));
        return { data: MOCK_MONTHLY_TREND_DATA };
      } catch (error) {
        setIsError(true);
        console.error("Error fetching monthly trend data:", error);
        return { error: "Failed to fetch monthly trend data" };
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
        // TODO: Replace with real API call
        await new Promise((resolve) => setTimeout(resolve, 300));
        return { data: MOCK_DASHBOARD_KPIS };
      } catch (error) {
        setIsError(true);
        console.error("Error fetching dashboard KPIs:", error);
        return { error: "Failed to fetch dashboard KPIs" };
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
        // TODO: Replace with real API call
        await new Promise((resolve) => setTimeout(resolve, 300));
        return { data: MOCK_UNIVERSAL_APP_NAMES_DATA };
      } catch (error) {
        setIsError(true);
        console.error("Error fetching universal app names data:", error);
        return { error: "Failed to fetch universal app names data" };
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
        // TODO: Replace with real API call
        await new Promise((resolve) => setTimeout(resolve, 300));
        return { data: MOCK_APP_NAMES_DATA };
      } catch (error) {
        setIsError(true);
        console.error("Error fetching app names data:", error);
        return { error: "Failed to fetch app names data" };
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
    submitBudgetRequest,
    // Phase 2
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
  };
};

export default useApiBudgetManage;
