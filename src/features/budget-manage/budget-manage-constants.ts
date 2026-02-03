// Budget Manage Feature Constants

import type { UserRole } from "./budget-manage-types";

export const BUDGET_MANAGE_MANAGER_WORKSPACE_CODE =
  process.env.NEXT_PUBLIC_ENVIRONMENT === "production"
    ? "workspace_65kz0vlzxofsrnd9pc5vkt689"
    : "workspace_xd6ydywv6xk6wgyth9r5wson7";

export const BUDGET_MANAGE_ROLE_CEO: UserRole = "ceo";
export const BUDGET_MANAGE_ROLE_FINANCE: UserRole = "finance";
export const BUDGET_MANAGE_ROLE_REQUESTER: UserRole = "requester";

// Role labels mapping
export const ROLE_LABELS = {
  requester: "Requester (PM)",
  finance: "Finance",
  ceo: "CEO",
} as const;

// Phase labels for navigation
export const PHASE_LABELS = [
  "Initial Approval",
  "Official Approval",
  "Tracking",
  "Reporting",
] as const;

// Phase descriptions
export const PHASE_DESCRIPTIONS = {
  1: "Submit monthly budget requests for next month's marketing spend",
  2: "Review and revise budgets based on current performance",
  3: "Monitor run-rate and track budget utilization with alerts",
  4: "View consolidated reports and performance summaries",
} as const;

export const PHASE_1_ROLE_DESCRIPTIONS = {
  requester: "Review submitted budget plan of user games.",
  finance:
    "Review and approve initial budget requests from PMs. Approved requests will be forwarded to CEO for final approval.",
  ceo: "Review and approve initial budget requests from PMs. You can also see requests pending Finance approval.",
};
export const PHASE_1_PENDING_PLANS_DESCRIPTIONS = {
  requester: "Review requests waiting for init approval.",
  finance: "Review and approve requests from PMs before forwarding to CEO.",
  ceo: "Review requests approved by Finance or requiring CEO decision.",
};
export const PHASE_2_ROLE_DESCRIPTIONS = {
  requester: "Review budget revisions based on current performance.",
  finance:
    "Review budget revisions based on current performance. Approved revisions will be forwarded to CEO for official approval.",
  ceo: "Review budget revisions based on current performance data. You have final approval authority.",
};
export const PHASE_2_PENDING_PLANS_DESCRIPTIONS = {
  requester: "Review requests waiting for offcial approval.",
  finance: "Review and approve budget revisions before forwarding to CEO.",
  ceo: "Final approval for budget revisions.",
};
export const PHASE_3_ROLE_DESCRIPTIONS = {
  requester:
    "Final Plan = Initial Plan + Revised Plan. Run rate is always calculated as Actual vs Final Plan.",
  finance:
    "Final Plan = Initial Plan + Revised Plan. Run rate is always calculated as Actual vs Final Plan.",
  ceo: "Final Plan = Initial Plan + Revised Plan. Run rate is always calculated as Actual vs Final Plan.",
};
