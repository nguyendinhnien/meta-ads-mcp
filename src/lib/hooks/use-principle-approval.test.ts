import { describe, it, expect } from "vitest";
import {
  canApprovePrinciple,
  canManagePrincipleLifecycle,
  isPendingApproval,
  isFormLocked,
  getApprovalStatusVariant,
} from "./use-principle-approval";
import type { Principle } from "@/lib/types/principle";

const basePrinciple: Principle = {
  id: "p_1",
  principle_text: "Always validate budgets before activation.",
  domain: "budget",
  caveat_inline: null,
  status: "active",
  approval_status: "pending_approval",
  pending_approver_id: "u_lead_b",
  approved_by_secondary: null,
  approved_at: null,
  version_number: 2,
  created_at: "2026-04-25T00:00:00Z",
  updated_at: "2026-04-27T00:00:00Z",
  created_by: "u_lead_a",
  updated_by: "u_lead_a",
};

describe("use-principle-approval guards", () => {
  describe("canApprovePrinciple — state + auth gate (post 2026-05-06)", () => {
    it("allows approval when current user is the submitter (gate disabled BE-side)", () => {
      // base principle has updated_by = "u_lead_a"; same user can now approve.
      expect(canApprovePrinciple(basePrinciple, "u_lead_a")).toBe(true);
    });

    it("allows approval when current user differs from updated_by", () => {
      expect(canApprovePrinciple(basePrinciple, "u_lead_b")).toBe(true);
    });

    it("blocks approval when principle is not in pending_approval", () => {
      expect(
        canApprovePrinciple({ ...basePrinciple, approval_status: "approved" }, "u_lead_b"),
      ).toBe(false);
      expect(
        canApprovePrinciple({ ...basePrinciple, approval_status: "draft" }, "u_lead_b"),
      ).toBe(false);
    });

    it("blocks approval when current user code is empty/undefined", () => {
      expect(canApprovePrinciple(basePrinciple, "")).toBe(false);
      expect(canApprovePrinciple(basePrinciple, undefined)).toBe(false);
    });
  });

  describe("isPendingApproval", () => {
    it("returns true only for pending_approval status", () => {
      expect(isPendingApproval(basePrinciple)).toBe(true);
      expect(isPendingApproval({ ...basePrinciple, approval_status: "draft" })).toBe(false);
      expect(isPendingApproval({ ...basePrinciple, approval_status: "approved" })).toBe(false);
    });
  });

  describe("isFormLocked", () => {
    it("locks editing while pending_approval", () => {
      expect(isFormLocked(basePrinciple)).toBe(true);
    });

    it("does not lock when in draft / approved / changes_requested / rejected", () => {
      expect(isFormLocked({ ...basePrinciple, approval_status: "draft" })).toBe(false);
      expect(isFormLocked({ ...basePrinciple, approval_status: "approved" })).toBe(false);
      expect(isFormLocked({ ...basePrinciple, approval_status: "changes_requested" })).toBe(false);
      expect(isFormLocked({ ...basePrinciple, approval_status: "rejected" })).toBe(false);
    });
  });

  describe("getApprovalStatusVariant", () => {
    it("maps each ApprovalStatus to a badge variant", () => {
      expect(getApprovalStatusVariant("draft")).toBe("draft");
      expect(getApprovalStatusVariant("pending_approval")).toBe("pending");
      expect(getApprovalStatusVariant("approved")).toBe("approved");
      expect(getApprovalStatusVariant("rejected")).toBe("rejected");
      expect(getApprovalStatusVariant("changes_requested")).toBe("changes");
    });
  });

  describe("canManagePrincipleLifecycle — governance role allowlist", () => {
    it("allows admin / approverL1 / approverL2", () => {
      expect(canManagePrincipleLifecycle("admin")).toBe(true);
      expect(canManagePrincipleLifecycle("approverL1")).toBe(true);
      expect(canManagePrincipleLifecycle("approverL2")).toBe(true);
    });

    it("blocks operator and member roles", () => {
      expect(canManagePrincipleLifecycle("operator")).toBe(false);
      expect(canManagePrincipleLifecycle("member")).toBe(false);
    });

    it("returns false when governanceRole is missing", () => {
      expect(canManagePrincipleLifecycle(null)).toBe(false);
      expect(canManagePrincipleLifecycle(undefined)).toBe(false);
      expect(canManagePrincipleLifecycle("")).toBe(false);
    });
  });
});
