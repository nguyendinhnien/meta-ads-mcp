import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PreviewRiskHeatmap } from "./PreviewRiskHeatmap";
import type { CampaignManageRiskSummaryEvent } from "../../global-chat-contract";

function risk(partial: Partial<CampaignManageRiskSummaryEvent> = {}): CampaignManageRiskSummaryEvent {
  return {
    kind: "risk_summary",
    preview_id: "cmp_test",
    auto_run_eligible: true,
    blocked_reasons: [],
    warnings: [],
    drift_status: "clean",
    threshold_profile: "conservative",
    totals: { campaigns: 1, adsets: 1, ads: 3 },
    ...partial,
  };
}

describe("PreviewRiskHeatmap", () => {
  it("renders compact strip when blocked_reasons + warnings are both empty", () => {
    render(<PreviewRiskHeatmap riskSummary={risk()} />);
    expect(screen.getByText(/Validation pass/)).toBeInTheDocument();
    expect(screen.getByText(/1 campaign/)).toBeInTheDocument();
    expect(screen.getByText(/drift: clean/i)).toBeInTheDocument();
    expect(screen.queryByText(/Risk Assessment/i)).not.toBeInTheDocument();
  });

  it("renders compact strip when blocked_reasons only contains manual_confirm_required", () => {
    render(<PreviewRiskHeatmap riskSummary={risk({ blocked_reasons: ["manual_confirm_required"] })} />);
    expect(screen.getByText(/Validation pass/)).toBeInTheDocument();
    expect(screen.queryByText(/Risk Assessment/i)).not.toBeInTheDocument();
  });

  it("renders full card when a RED reason is present", () => {
    render(<PreviewRiskHeatmap riskSummary={risk({ blocked_reasons: ["objective_change"] })} />);
    expect(screen.getByText(/Risk Assessment/i)).toBeInTheDocument();
  });

  it("renders full card when warnings are present", () => {
    render(<PreviewRiskHeatmap riskSummary={risk({ warnings: ["threshold_exceeded"] })} />);
    expect(screen.getByText(/Risk Assessment/i)).toBeInTheDocument();
  });
});
