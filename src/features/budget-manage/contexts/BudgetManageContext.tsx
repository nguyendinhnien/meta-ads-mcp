"use client";

import { providerFactory } from "@/lib/provider-factory";
import { useCallback, useState } from "react";
import { ROLE_LABELS } from "../budget-manage-constants";
import type { FilterState, UserRole } from "../budget-manage-types";

// Default filter state
const createDefaultFilters = (): FilterState => ({
  month: "",
  appName: "",
  channel: "",
  platform: "",
});

/**
 * Provider for Budget Manage feature-wide state
 * Includes role management and filters
 */
function useBudgetManageState() {
  // Role state
  const [role, setRole] = useState<UserRole>("finance");

  // Filter state with lazy initialization
  const [filters, setFilters] = useState<FilterState>(() => createDefaultFilters());

  // Memoized role label getter
  const getRoleLabel = useCallback((role: UserRole): string => {
    return ROLE_LABELS[role];
  }, []);

  // Memoized filter reset
  const resetFilters = useCallback(() => {
    setFilters(createDefaultFilters());
  }, []);

  return {
    role,
    setRole,
    getRoleLabel,
    filters,
    setFilters,
    resetFilters,
  };
}

export const [BudgetManageProvider, useBudgetManage] = providerFactory(useBudgetManageState);

/**
 * Hook to access role state only 
 */
export const useBudgetRole = () => {
  const { role, setRole, getRoleLabel } = useBudgetManage();
  return { role, setRole, getRoleLabel };
};
