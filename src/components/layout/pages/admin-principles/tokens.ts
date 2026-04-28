// PRD-12 §5.5.1 design tokens — F-3 fallback (option b) per BA Stage 0 review.
// CSS vars from §5.5.1 (--bg-warning, --zps-orange, etc.) NOT defined in this FE repo
// (verified Stage 1 D1: globals.css uses shadcn semantic tokens only — primary/secondary/
// destructive/accent/muted/background, no warning/success/zps-orange variants).
// Mapped to Tailwind semantic palette per CLAUDE.md §3 "Match existing style".
// BA flagged for Stage 2 review.

import type { ApprovalStatusVariant } from "@/lib/hooks/use-principle-approval";

// Approval status badge classes.
// Pending = yellow (per dispatch §4.1 "yellow Pending"), approved = green,
// rejected = red, changes_requested = orange, draft = gray.
export const APPROVAL_BADGE_CLASS: Record<ApprovalStatusVariant, string> = {
  draft: "bg-gray-100 text-gray-700 border-gray-300",
  pending: "bg-yellow-50 text-yellow-800 border-yellow-400",
  approved: "bg-green-50 text-green-800 border-green-400",
  rejected: "bg-red-50 text-red-800 border-red-400",
  changes: "bg-orange-50 text-orange-800 border-orange-400",
};

// Diff side-by-side highlights.
export const DIFF_TOKENS = {
  newText: "bg-green-50",
  deletedText: "bg-red-50 line-through text-gray-500",
  unchanged: "bg-transparent",
};

// Approve CTA — primary (existing button variant default suffices).
// Reject CTA — destructive (existing button variant).
// No additional tokens needed; using `<Button variant="default">` and `<Button variant="destructive">`.
