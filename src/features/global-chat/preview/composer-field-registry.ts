import { ObjectiveTypeOptions } from "@/constants/booster-constants";

export type SelectOption<T extends string = string> = { value: T; label: string };

// Objective is fixed to OUTCOME_APP_PROMOTION in the tool-mode campaign
// creator (src/components/layout/pages/campaign-creator/home.tsx:963).
// FE composer does NOT expose a picker — users never actually choose
// anything else for UA campaigns.
export const COMPOSER_FIXED_OBJECTIVE = "OUTCOME_APP_PROMOTION";

// Reuse the canonical optimization-goal list used by OptimizationGoalSelect
// in the tool-mode so labels (MAI/AEO/VO) stay in sync automatically.
export const COMPOSER_OPTIMIZATION_GOALS: ReadonlyArray<SelectOption> =
  ObjectiveTypeOptions.map((o) => ({
    value: o.value,
    label: `${o.code} — ${o.label}`,
  }));

export const COMPOSER_STATUS: ReadonlyArray<"ACTIVE" | "PAUSED"> = ["ACTIVE", "PAUSED"];

export const COMPOSER_DEFAULT = {
  objective: COMPOSER_FIXED_OBJECTIVE,
  optimization_goal: "APP_INSTALLS",
  status: "ACTIVE",
  daily_budget: 50,
} as const;
