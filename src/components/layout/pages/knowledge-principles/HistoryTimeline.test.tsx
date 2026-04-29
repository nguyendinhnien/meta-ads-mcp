import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { HistoryTimeline } from "./HistoryTimeline";
import type { PrincipleHistory } from "@/lib/types/principle";

const sampleHistory: PrincipleHistory = {
  principle_id: "p_1",
  versions: [
    {
      version_number: 2,
      changed_at: "2026-04-27T10:00:00Z",
      changed_by: "u_lead_a",
      change_reason: "Updated wording",
      snapshot: {
        principle_text: "Always validate twice.",
        domain: "budget",
      },
    },
    {
      version_number: 1,
      changed_at: "2026-04-25T10:00:00Z",
      changed_by: "u_lead_a",
      change_reason: null,
      snapshot: { principle_text: "Always validate.", domain: "budget" },
    },
  ],
};

describe("HistoryTimeline", () => {
  it("renders trigger button with Vietnamese label", () => {
    render(<HistoryTimeline history={sampleHistory} />);
    expect(screen.getByRole("button", { name: "Xem lịch sử" })).toBeInTheDocument();
  });

  it("opens dialog and lists each version", () => {
    render(<HistoryTimeline history={sampleHistory} />);
    fireEvent.click(screen.getByRole("button", { name: "Xem lịch sử" }));
    expect(screen.getByText("Phiên bản 2")).toBeInTheDocument();
    expect(screen.getByText("Phiên bản 1")).toBeInTheDocument();
  });

  it("expands a version row to show JSON snapshot", () => {
    render(<HistoryTimeline history={sampleHistory} />);
    fireEvent.click(screen.getByRole("button", { name: "Xem lịch sử" }));
    const v2 = screen.getByTestId("history-version-2");
    fireEvent.click(v2.querySelector("button") as Element);
    expect(v2.querySelector("pre")?.textContent).toContain("Always validate twice.");
  });

  it("shows empty-state copy when versions list is empty", () => {
    render(<HistoryTimeline history={{ principle_id: "p_1", versions: [] }} />);
    fireEvent.click(screen.getByRole("button", { name: "Xem lịch sử" }));
    expect(screen.getByText("Chưa có lịch sử thay đổi.")).toBeInTheDocument();
  });

  it("shows empty-state when history is null", () => {
    render(<HistoryTimeline history={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Xem lịch sử" }));
    expect(screen.getByText("Chưa có lịch sử thay đổi.")).toBeInTheDocument();
  });
});
