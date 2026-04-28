// PRD-12 §5 admin principles types.
// Domain + ApprovalStatus values verified against BE (Domain.php / ApprovalStatus.php / Alembic 4fde16ca7abf).

export const PRINCIPLE_DOMAINS = [
  "budget",
  "targeting",
  "creative",
  "attribution",
  "experimentation",
  "general",
] as const;

export type PrincipleDomain = (typeof PRINCIPLE_DOMAINS)[number];

export const APPROVAL_STATUSES = [
  "draft",
  "pending_approval",
  "approved",
  "rejected",
  "changes_requested",
] as const;

export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const PRINCIPLE_STATUSES = ["active", "archived"] as const;
export type PrincipleStatus = (typeof PRINCIPLE_STATUSES)[number];

export type ApprovalAction = "approve" | "reject" | "request_changes";

export const PRINCIPLE_TEXT_MAX = 1000;
export const CAVEAT_INLINE_MAX = 500;

export type Principle = {
  id: string;
  principle_text: string;
  domain: PrincipleDomain;
  caveat_inline: string | null;
  status: PrincipleStatus;
  approval_status: ApprovalStatus;
  pending_approver_id: string | null;
  approved_by_secondary: string | null;
  approved_at: string | null;
  version_number: number;
  lineage_id?: string | null;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
};

export type PrincipleHistoryVersion = {
  version_number: number;
  changed_at: string;
  changed_by: string;
  change_reason: string | null;
  snapshot: Record<string, unknown>;
};

export type PrincipleHistory = {
  principle_id: string;
  versions: PrincipleHistoryVersion[];
};

export type PrincipleListFilters = {
  domain?: PrincipleDomain;
  q?: string;
};

export type PrincipleEditPayload = {
  principle_text: string;
  domain: PrincipleDomain;
  caveat_inline?: string | null;
};
