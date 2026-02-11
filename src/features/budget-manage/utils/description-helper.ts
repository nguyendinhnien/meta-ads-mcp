import {
  PHASE_1_PENDING_PLANS_DESCRIPTIONS,
  PHASE_1_ROLE_DESCRIPTIONS,
  PHASE_2_PENDING_PLANS_DESCRIPTIONS,
  PHASE_2_ROLE_DESCRIPTIONS,
  PHASE_3_ROLE_DESCRIPTIONS,
} from "../budget-manage-constants";
import { UserRole } from "../budget-manage-types";

export const getRoleDescription = (
  role: UserRole,
  phase: number,
  type: "role" | "pendingPlans",
): string => {
  if (type === "pendingPlans") {
    const phaseDescriptions =
      phase === 1 ? PHASE_1_PENDING_PLANS_DESCRIPTIONS : PHASE_2_PENDING_PLANS_DESCRIPTIONS;
    return phaseDescriptions[role];
  }
  if (type === "role") {
    const phaseDescriptions =
      phase === 1
        ? PHASE_1_ROLE_DESCRIPTIONS
        : phase === 2
          ? PHASE_2_ROLE_DESCRIPTIONS
          : PHASE_3_ROLE_DESCRIPTIONS;
    return phaseDescriptions[role];
  }

  return "Missing description";
};
