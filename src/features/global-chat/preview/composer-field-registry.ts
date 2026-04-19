
// Mirrors enum values used by the tool-mode campaign-creator
// (home.tsx lines 960-1000) to keep FE payloads aligned with BE
// expectations. Do NOT import from the tool-mode component — just
// duplicate the string constants here so composer can stand alone.

export type SelectOption<T extends string = string> = { value: T; label: string };

export const COMPOSER_OBJECTIVES: ReadonlyArray<SelectOption> = [
  { value: "OUTCOME_APP_PROMOTION", label: "App Promotion (OAP)" },
  { value: "APP_INSTALLS", label: "App Installs (legacy)" },
];

export const COMPOSER_OPTIMIZATION_GOALS: ReadonlyArray<SelectOption> = [
  { value: "APP_INSTALLS", label: "App installs" },
  { value: "OFFSITE_CONVERSIONS", label: "Offsite conversions (AEO)" },
  { value: "VALUE", label: "Value (VO)" },
];

export const COMPOSER_STATUS: ReadonlyArray<"ACTIVE" | "PAUSED"> = ["ACTIVE", "PAUSED"];

export const COMPOSER_DEFAULT = {
  objective: "OUTCOME_APP_PROMOTION",
  optimization_goal: "APP_INSTALLS",
  status: "ACTIVE",
  daily_budget: 50,
} as const;
