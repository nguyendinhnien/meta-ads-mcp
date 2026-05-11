import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { SmartDashboardPage } from "./SmartDashboardPage";

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: { workspace: null, userInfo: null, games: [], countries: [] } }),
}));

vi.mock("@/lib/hooks/use-api-dashboard", () => ({
  useDashboardApi: () => ({ getUaOverallApi: vi.fn().mockResolvedValue({ kpiMetrics: [], chartData: [] }) }),
  buildUaDashboardRequest: vi.fn(() => ({})),
}));

vi.mock("@/components/layout/pages/dashboard/FilterBar", () => ({
  default: () => <div data-testid="filter-bar" />,
}));

vi.mock("@/components/layout/pages/dashboard/UAOverallSection", () => ({
  default: () => <div data-testid="ua-overall-section" />,
}));

describe("SmartDashboardPage", () => {
  it("renders the Smart Dashboard heading", () => {
    render(<SmartDashboardPage />);
    expect(screen.getByRole("heading", { name: /smart dashboard/i })).toBeInTheDocument();
  });

  it("renders a link to the full dashboard", () => {
    render(<SmartDashboardPage />);
    const link = screen.getByRole("link", { name: /full dashboard/i });
    expect(link).toHaveAttribute("href", "/dashboard/overview");
  });

  it("renders FilterBar and UAOverallSection", () => {
    render(<SmartDashboardPage />);
    expect(screen.getByTestId("filter-bar")).toBeInTheDocument();
    expect(screen.getByTestId("ua-overall-section")).toBeInTheDocument();
  });
});
