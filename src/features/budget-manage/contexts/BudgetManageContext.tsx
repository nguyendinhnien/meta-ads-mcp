"use client";

import { createContext, useContext, useState, useMemo, useCallback, ReactNode } from "react";
import type { UserRole, FilterState } from "../budget-manage-types";
import { ROLE_LABELS } from "../budget-manage-constants";

// Default filter state
const createDefaultFilters = (): FilterState => ({
  month: "",
  appName: "",
  channel: "",
  platform: "",
});

interface BudgetManageContextType {
  // Role management
  role: UserRole;
  setRole: (role: UserRole) => void;
  getRoleLabel: (role: UserRole) => string;

  // Filter state
  filters: FilterState;
  setFilters: (filters: FilterState) => void;
  resetFilters: () => void;
}

const BudgetManageContext = createContext<BudgetManageContextType | undefined>(undefined);

interface BudgetManageProviderProps {
  children: ReactNode;
}

/**
 * Provider for Budget Manage feature-wide state
 * Includes role management and filters
 */
export const BudgetManageProvider = ({ children }: BudgetManageProviderProps) => {
  // Role state
  const [role, setRole] = useState<UserRole>("requester");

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

  // Memoized context value to prevent unnecessary re-renders
  const value = useMemo(
    () => ({
      role,
      setRole,
      getRoleLabel,
      filters,
      setFilters,
      resetFilters,
    }),
    [role, filters, getRoleLabel, resetFilters]
  );

  return (
    <BudgetManageContext.Provider value={value}>
      {children}
    </BudgetManageContext.Provider>
  );
};

/**
 * Hook to access Budget Manage context
 * Must be used within BudgetManageProvider
 */
export const useBudgetManage = () => {
  const context = useContext(BudgetManageContext);
  if (!context) {
    throw new Error("useBudgetManage must be used within a BudgetManageProvider");
  }
  return context;
};

/**
 * Hook to access role state only (backward compatibility with useRole)
 */
export const useRole = () => {
  const { role, setRole, getRoleLabel } = useBudgetManage();
  return { role, setRole, getRoleLabel };
};

// Re-export RoleProvider for backward compatibility
export const RoleProvider = BudgetManageProvider;

export default BudgetManageContext;
