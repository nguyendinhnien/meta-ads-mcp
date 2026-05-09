import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { McpToolsList } from "./list";
import type { McpTool } from "@/lib/types/mcp-tool";

function tool(overrides: Partial<McpTool> = {}): McpTool {
  return {
    name: "mcp__analysis__rank_creatives",
    description: "Rank creatives by CPI / CTR.",
    group: "analysis",
    version: "v2.3.1",
    inputSchema: {
      type: "object",
      required: ["adAccountId"],
      properties: {
        adAccountId: { type: "string", description: "ID account." },
      },
    },
    ...overrides,
  };
}

describe("McpToolsList", () => {
  it("shows error state when isError", () => {
    render(
      <McpToolsList tools={[]} isLoading={false} isError={true} hasFilter={false} />,
    );
    expect(screen.getByText("Có lỗi xảy ra. Vui lòng thử lại.")).toBeInTheDocument();
  });

  it("shows loading state when isLoading and no tools yet", () => {
    render(
      <McpToolsList tools={[]} isLoading={true} isError={false} hasFilter={false} />,
    );
    expect(screen.getByText("Đang tải...")).toBeInTheDocument();
  });

  it("shows no-data empty state when not filtered", () => {
    render(
      <McpToolsList tools={[]} isLoading={false} isError={false} hasFilter={false} />,
    );
    expect(screen.getByText("Chưa có tool nào.")).toBeInTheDocument();
  });

  it("shows no-match empty state when filtered", () => {
    render(
      <McpToolsList tools={[]} isLoading={false} isError={false} hasFilter={true} />,
    );
    expect(screen.getByText("Không có tool khớp bộ lọc.")).toBeInTheDocument();
  });

  it("renders tools and toggles detail row on click", () => {
    const t = tool();
    render(
      <McpToolsList tools={[t]} isLoading={false} isError={false} hasFilter={false} />,
    );
    const row = screen.getByTestId(`mcp-tool-row-${t.name}`);
    expect(row).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByTestId(`mcp-tool-detail-${t.name}`)).not.toBeInTheDocument();

    fireEvent.click(row);
    expect(screen.getByTestId(`mcp-tool-detail-${t.name}`)).toBeInTheDocument();
    expect(screen.getByText("adAccountId")).toBeInTheDocument();

    fireEvent.click(row);
    expect(screen.queryByTestId(`mcp-tool-detail-${t.name}`)).not.toBeInTheDocument();
  });

  it("shows output schema section when tool has outputSchema", () => {
    const t = tool({
      outputSchema: {
        type: "object",
        required: ["items"],
        properties: { items: { type: "array", items: { $ref: "#/$defs/Row" } } },
        examples: [{ items: [] }],
      },
    });
    render(
      <McpToolsList tools={[t]} isLoading={false} isError={false} hasFilter={false} />,
    );
    fireEvent.click(screen.getByTestId(`mcp-tool-row-${t.name}`));
    expect(screen.getByText("Cấu trúc đầu ra")).toBeInTheDocument();
  });

  it("does not show output schema section when tool has no outputSchema", () => {
    const t = tool();
    render(
      <McpToolsList tools={[t]} isLoading={false} isError={false} hasFilter={false} />,
    );
    fireEvent.click(screen.getByTestId(`mcp-tool-row-${t.name}`));
    expect(screen.queryByText("Cấu trúc đầu ra")).not.toBeInTheDocument();
  });

  it("renders Vietnamese group label badges (Phân tích / Chỉ số)", () => {
    render(
      <McpToolsList
        tools={[tool({ name: "a", group: "analysis" }), tool({ name: "b", group: "metric" })]}
        isLoading={false}
        isError={false}
        hasFilter={false}
      />,
    );
    expect(screen.getByText("Phân tích")).toBeInTheDocument();
    expect(screen.getByText("Chỉ số")).toBeInTheDocument();
  });
});
