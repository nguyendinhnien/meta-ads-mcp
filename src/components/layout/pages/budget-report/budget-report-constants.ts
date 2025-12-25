export const BUDGET_REPORT_MANAGER_WORKSPACE_CODE =
  process.env.NEXT_PUBLIC_ENVIRONMENT === "production"
    ? "workspace_65kz0vlzxofsrnd9pc5vkt689"
    : "workspace_xd6ydywv6xk6wgyth9r5wson7";

export const BUDGET_REPORT_PROJECTION_ROLE = ["approverL2", "approverL1"];
export const BUDGET_REPORT_STATISTICS_ROLE = ["approverL2"];
