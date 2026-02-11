"use client";

import { providerFactory } from "@/lib/provider-factory";
import { useKeys } from "@/providers/keys-provider";
import { useCallback, useEffect, useState } from "react";
import { BUDGET_MANAGE_MANAGER_WORKSPACE_CODE, BUDGET_MANAGE_ROLE_CEO, BUDGET_MANAGE_ROLE_FINANCE, BUDGET_MANAGE_ROLE_REQUESTER, ROLE_LABELS } from "../budget-manage-constants";
import type { UserRole } from "../budget-manage-types";
import { useBudgetFilters } from "../hooks/use-budget-filters";
import { useBudgetPhase } from "../hooks/use-budget-phase";


/**
 * Provider for Budget Manage feature-wide state
 * Includes role management and filters
 */
function useBudgetManageState() {
  const { keys } = useKeys();
  const userInfo = keys?.userInfo;
  // const allCountries = keys?.countries ?? [];
  const workspace_role = userInfo?.workspaces?.find(
    (w) => w.workspaceCode === BUDGET_MANAGE_MANAGER_WORKSPACE_CODE
  )?.role;

  // Role state
  const [role, setRole] = useState<UserRole>(BUDGET_MANAGE_ROLE_REQUESTER);

  useEffect(() => {
    if (workspace_role) {
      const derived = (() => {
        switch (workspace_role) {
          case "approverL2": return BUDGET_MANAGE_ROLE_CEO;
          case "approverL1": return BUDGET_MANAGE_ROLE_FINANCE;
          case "operator": return BUDGET_MANAGE_ROLE_REQUESTER;
          default: return BUDGET_MANAGE_ROLE_REQUESTER;
        }
      })();
      setRole(derived);
    }
  }, [workspace_role]);


  const { budgetFilters, setBudgetFilters } = useBudgetFilters();
  const { phase, setPhase } = useBudgetPhase();

  // Memoized role label getter
  const getRoleLabel = useCallback((role: UserRole): string => {
    return ROLE_LABELS[role];
  }, []);

  // Memoized filter reset
  const resetFilters = useCallback(() => {
    setBudgetFilters({
      month: "",
      appName: "",
      channel: "",
      platform: "",
    });
  }, [setBudgetFilters]);

  return {
    role,
    setRole,
    getRoleLabel,
    filters: budgetFilters,
    setFilters: setBudgetFilters,
    resetFilters,
    phase,
    setPhase,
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
