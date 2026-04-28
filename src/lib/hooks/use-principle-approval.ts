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
  if (p.approval_status !== "pending_approval") return false;
  // 2-person gate: submitter (updated_by) cannot approve their own pending edit.
  return p.updated_by !== currentUserCode;
}

export function getApprovalStatusVariant(s: ApprovalStatus): ApprovalStatusVariant {
  return VARIANT_BY_STATUS[s];
}
