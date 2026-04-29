import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EnforcementBadge } from "./EnforcementBadge";
import type { EnforcementBadgeSlot } from "../../chat-types";

describe("EnforcementBadge", () => {
  it("renders block variant with reason copy + gate metadata", () => {
    const badge: EnforcementBadgeSlot = {
      kind: "block",
      reason: "Gate failed: campaign #12345 thiếu 30d baseline data",
      decisionType: "SCALE",
      gateName: "scale_3x_requires_baseline_30d",
      attemptId: "a7c3-...",
    };
    render(<EnforcementBadge badge={badge} />);
    const node = screen.getByTestId("enforcement-badge-block");
    expect(node).toHaveTextContent(/Recommendation blocked:/);
    expect(node).toHaveTextContent(badge.reason);
    expect(node.getAttribute("data-decision-type")).toBe("SCALE");
    expect(node.getAttribute("data-gate-name")).toBe("scale_3x_requires_baseline_30d");
  });

  it("renders escalate variant with SLA copy", () => {
    const badge: EnforcementBadgeSlot = {
      kind: "escalate",
      reason: "CPI breach >30% requires UA Lead approval",
      decisionType: "DIAGNOSE",
      slaHours: 24,
      eventId: "e9f1-...",
    };
    render(<EnforcementBadge badge={badge} />);
    const node = screen.getByTestId("enforcement-badge-escalate");
    expect(node).toHaveTextContent("Pending UA Lead review (24h SLA)");
    expect(node.getAttribute("data-decision-type")).toBe("DIAGNOSE");
    expect(node.getAttribute("data-event-id")).toBe("e9f1-...");
  });
});
