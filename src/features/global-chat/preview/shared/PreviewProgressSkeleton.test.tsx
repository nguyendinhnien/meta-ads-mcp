import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  PreviewProgressSkeleton,
  humanizeToolName,
} from "./PreviewProgressSkeleton";

describe("humanizeToolName", () => {
  it("returns null when no tool is given", () => {
    expect(humanizeToolName(null)).toBeNull();
  });

  it("maps known campaign tools to short Vietnamese verbs", () => {
    expect(humanizeToolName("mcp__campaign__get_workspace_context")).toBe(
      "Đang tra workspace",
    );
    expect(humanizeToolName("mcp__campaign__raise_clarification")).toBe(
      "Đang chờ anh trả lời clarification",
    );
    expect(humanizeToolName("mcp__campaign__build_campaign_manage_preview")).toBe(
      "Đang build preview",
    );
  });

  it("falls back to the bare tool name for unknown tools", () => {
    expect(humanizeToolName("mcp__campaign__some_new_tool")).toBe(
      "Đang gọi some_new_tool",
    );
    expect(humanizeToolName("just_a_name")).toBe("Đang gọi just_a_name");
  });
});

describe("PreviewProgressSkeleton", () => {
  it("renders all six receipt-shape labels", () => {
    render(<PreviewProgressSkeleton />);
    for (const label of ["Game", "Market", "Platform", "Audience", "Budget", "Creative"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it("shows the humanized current tool when one is provided", () => {
    render(
      <PreviewProgressSkeleton currentTool="mcp__campaign__get_saved_audience_catalog" />,
    );
    expect(screen.getByText("Đang tra danh sách audience")).toBeInTheDocument();
  });

  it("falls back to a generic status line when no tool is given", () => {
    render(<PreviewProgressSkeleton />);
    expect(screen.getByText("Em đang xử lý…")).toBeInTheDocument();
  });
});
