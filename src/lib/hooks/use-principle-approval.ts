import type { ApprovalStatus, Principle } from "@/lib/types/principle";

export type ApprovalStatusVariant =
  | "draft"
  | "pending"
  | "approved"
  | "rejected"
  | "changes";

const VARIANT_BY_STATUS: Record<ApprovalStatus, ApprovalStatusVariant> = {
  draft: "draft",
  pending_approval: "pending",
  approved: "approved",
  rejected: "rejected",
  changes_requested: "changes",
};

export function isPendingApproval(p: Principle): boolean {
  return p.approval_status === "pending_approval";
}

export function isFormLocked(p: Principle): boolean {
  return p.approval_status === "pending_approval";
}

export function canApprovePrinciple(
  p: Principle,
  currentUserCode: string | undefined,
): boolean {
  if (!currentUserCode) return false;
  // BE disabled the 2-person self-approval gate (commit 468be14, 2026-05-06):
  // approvers may now approve principles they submitted themselves. FE only
  // gates by state machine + auth presence; role allowlist (approverL1 /
  // admin) is enforced server-side. If BE re-enables the gate, /approve
  // returns 409 with detail.type === "SELF_APPROVAL_BLOCKED" — surface that
  // as a toast at the call site rather than predicting the outcome here.
  return p.approval_status === "pending_approval";
}

export function getApprovalStatusVariant(s: ApprovalStatus): ApprovalStatusVariant {
  return VARIANT_BY_STATUS[s];
}

// Cross-workspace governance allowlist for principles archive / restore /
// approve. Mirrors the BE require_governance_role(["admin","approverL1",
// "approverL2"]) decorator so operators see read-only views without the
// mutating affordances. `governanceRole` comes from /auth/me; absent /
// undefined means we don't know yet (auth still loading) — return false.
const PRINCIPLE_LIFECYCLE_ROLES = new Set<string>([
  "admin",
  "approverL1",
  "approverL2",
]);

export function canManagePrincipleLifecycle(
  governanceRole: string | null | undefined,
): boolean {
  if (!governanceRole) return false;
  return PRINCIPLE_LIFECYCLE_ROLES.has(governanceRole);
}
