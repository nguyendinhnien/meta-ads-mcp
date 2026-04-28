// PRD-12 §5.5.1 design tokens — consumed via canonical CSS vars in globals.css
// (ported in feat(globals) commit f6fb36e4 from Wireframes-v1.html inline <style>).
// Names grep 1:1 with the wireframe per the wireframe author's intent.

import type { ApprovalStatusVariant } from "@/lib/hooks/use-principle-approval";

// Approval status badge classes.
// draft = neutral, pending = warning (yellow), approved = success (green),
// rejected = danger (red), changes_requested = ZPS-orange (warm orange).
// changes_requested has no §5.4.2 token; ZPS brand orange is the semantic fit
// (warm "needs attention" without escalating to danger).
export const APPROVAL_BADGE_CLASS: Record<ApprovalStatusVariant, string> = {
  draft:
    "bg-[var(--bg-neutral)] text-[var(--fg-neutral)] border-[var(--border-neutral)]",
  pending:
    "bg-[var(--bg-warning)] text-[var(--fg-warning)] border-[var(--border-warning)]",
  approved:
    "bg-[var(--bg-success)] text-[var(--fg-success)] border-[var(--border-success)]",
  rejected:
    "bg-[var(--bg-danger)] text-[var(--fg-danger)] border-[var(--border-danger)]",
  changes:
    "bg-[var(--zps-orange-bg)] text-[var(--zps-orange)] border-[var(--zps-orange)]",
};

// Diff side-by-side highlights.
export const DIFF_TOKENS = {
  newText: "bg-[var(--bg-success)]",
  deletedText: "bg-[var(--bg-danger)] line-through text-[var(--fg-neutral)]",
  unchanged: "bg-transparent",
};

// Approve CTA — primary (existing button variant default suffices).
// Reject CTA — destructive (existing button variant).
// No additional tokens needed; using `<Button variant="default">` and `<Button variant="destructive">`.
