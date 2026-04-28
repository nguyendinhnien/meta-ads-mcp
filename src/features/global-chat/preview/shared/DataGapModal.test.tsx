import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DataGapModal } from "./DataGapModal";

describe("DataGapModal — render", () => {
  it("renders nothing when open=false", () => {
    render(
      <DataGapModal
        open={false}
        onOpenChange={vi.fn()}
        classification="degrading"
        missingFields={["target_markets"]}
      />,
    );
    expect(screen.queryByText("Chi tiết thiếu dữ liệu")).toBeNull();
  });

  it("renders Vietnamese title + missing-fields header when open", () => {
    render(
      <DataGapModal
        open
        onOpenChange={vi.fn()}
        classification="degrading"
        missingFields={["target_markets", "ltv_currency"]}
      />,
    );
    expect(screen.getByText("Chi tiết thiếu dữ liệu")).toBeInTheDocument();
    expect(screen.getByText("Trường thiếu dữ liệu")).toBeInTheDocument();
  });

  it("lists each missing field as a bullet", () => {
    render(
      <DataGapModal
        open
        onOpenChange={vi.fn()}
        classification="blocking"
        missingFields={["target_markets", "ltv_currency", "geo"]}
      />,
    );
    expect(screen.getByText("target_markets")).toBeInTheDocument();
    expect(screen.getByText("ltv_currency")).toBeInTheDocument();
    expect(screen.getByText("geo")).toBeInTheDocument();
  });

  it("shows classification context with Vietnamese label", () => {
    render(
      <DataGapModal
        open
        onOpenChange={vi.fn()}
        classification="degrading"
        missingFields={["x"]}
      />,
    );
    expect(screen.getByText("Phân loại nguồn")).toBeInTheDocument();
    expect(
      screen.getByText("Dữ liệu một phần (degrading)"),
    ).toBeInTheDocument();
  });
});

describe("DataGapModal — Q7 weight_source conditional", () => {
  it("renders weight_source warning only when classification=degrading AND weightSource=hardcoded", () => {
    render(
      <DataGapModal
        open
        onOpenChange={vi.fn()}
        classification="degrading"
        missingFields={["x"]}
        weightSource="hardcoded"
      />,
    );
    expect(
      screen.getByText(/Phase 1-2 fallback: hardcoded weights/),
    ).toBeInTheDocument();
  });

  it("does NOT render warning when classification=blocking + hardcoded", () => {
    render(
      <DataGapModal
        open
        onOpenChange={vi.fn()}
        classification="blocking"
        missingFields={["x"]}
        weightSource="hardcoded"
      />,
    );
    expect(
      screen.queryByText(/Phase 1-2 fallback/),
    ).toBeNull();
  });

  it("does NOT render warning when classification=degrading + mcp", () => {
    render(
      <DataGapModal
        open
        onOpenChange={vi.fn()}
        classification="degrading"
        missingFields={["x"]}
        weightSource="mcp"
      />,
    );
    expect(screen.queryByText(/Phase 1-2 fallback/)).toBeNull();
  });
});

describe("DataGapModal — caveat optional section", () => {
  it("renders caveat block when caveatInline provided", () => {
    render(
      <DataGapModal
        open
        onOpenChange={vi.fn()}
        classification="degrading"
        missingFields={["x"]}
        caveatInline="Lưu ý: chỉ áp dụng cho thị trường VN."
      />,
    );
    expect(screen.getByText("Cảnh báo nguyên tắc")).toBeInTheDocument();
    expect(
      screen.getByText("Lưu ý: chỉ áp dụng cho thị trường VN."),
    ).toBeInTheDocument();
  });

  it("hides caveat block when caveatInline absent", () => {
    render(
      <DataGapModal
        open
        onOpenChange={vi.fn()}
        classification="degrading"
        missingFields={["x"]}
      />,
    );
    expect(screen.queryByText("Cảnh báo nguyên tắc")).toBeNull();
  });
});

describe("DataGapModal — close action", () => {
  it("calls onOpenChange(false) when Đóng button clicked", () => {
    const onOpenChange = vi.fn();
    render(
      <DataGapModal
        open
        onOpenChange={onOpenChange}
        classification="blocking"
        missingFields={["x"]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
