import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DataGapBadge } from "./data-gap-badge";

describe("DataGapBadge — render", () => {
  it.each([
    ["blocking", "Dữ liệu thiếu quan trọng (blocking)"],
    ["degrading", "Dữ liệu một phần (degrading)"],
    ["nice_to_have", "Thiếu optional (nice_to_have)"],
  ] as const)(
    "renders Vietnamese label for classification=%s",
    (classification, label) => {
      render(
        <DataGapBadge
          classification={classification}
          missingFields={["target_markets"]}
        />,
      );
      expect(screen.getByText(label)).toBeInTheDocument();
    },
  );

  it("returns null (renders nothing) when classification=none", () => {
    const { container } = render(
      <DataGapBadge classification="none" missingFields={[]} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe("DataGapBadge — interaction", () => {
  it("calls onClick when badge is clicked", () => {
    const onClick = vi.fn();
    render(
      <DataGapBadge
        classification="degrading"
        missingFields={["target_markets"]}
        onClick={onClick}
      />,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("calls onClick when Enter is pressed (keyboard a11y)", () => {
    const onClick = vi.fn();
    render(
      <DataGapBadge
        classification="blocking"
        missingFields={["ltv_currency"]}
        onClick={onClick}
      />,
    );
    const btn = screen.getByRole("button");
    btn.focus();
    fireEvent.keyDown(btn, { key: "Enter" });
    expect(onClick).toHaveBeenCalled();
  });

  it("does not render as button when onClick omitted", () => {
    render(
      <DataGapBadge classification="degrading" missingFields={["foo"]} />,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("DataGapBadge — a11y", () => {
  it("attaches aria-label with classification and field count", () => {
    render(
      <DataGapBadge
        classification="degrading"
        missingFields={["a", "b", "c"]}
        onClick={vi.fn()}
      />,
    );
    const btn = screen.getByRole("button");
    expect(btn.getAttribute("aria-label")).toBe(
      "degrading badge: 3 fields missing",
    );
  });

  it("badge is keyboard-focusable when onClick present", () => {
    render(
      <DataGapBadge
        classification="blocking"
        missingFields={["x"]}
        onClick={vi.fn()}
      />,
    );
    const btn = screen.getByRole("button");
    expect(btn.tabIndex).toBeGreaterThanOrEqual(0);
  });
});

describe("DataGapBadge — token mapping", () => {
  it.each([
    ["blocking", "var(--bg-danger)"],
    ["degrading", "var(--bg-warning)"],
    ["nice_to_have", "var(--bg-neutral)"],
  ] as const)(
    "applies %s severity → background CSS var %s",
    (classification, expected) => {
      render(
        <DataGapBadge
          classification={classification}
          missingFields={["foo"]}
        />,
      );
      // Find the badge element via its text label
      const root =
        screen.getByText(/blocking|degrading|nice_to_have/i).closest("[data-classification]");
      expect(root).not.toBeNull();
      expect(root?.getAttribute("data-classification")).toBe(classification);
      // Inline style carries the bg var (most reliable across Tailwind arbitrary values)
      expect((root as HTMLElement).style.backgroundColor).toContain(expected);
    },
  );
});

describe("DataGapBadge — responsive icon-only", () => {
  it("renders the alert icon for visual emphasis at all breakpoints", () => {
    render(
      <DataGapBadge classification="blocking" missingFields={["x"]} />,
    );
    // The badge always includes the warning icon; the label is hidden via Tailwind sm: prefix on small screens.
    expect(screen.getByTestId("data-gap-badge-icon")).toBeInTheDocument();
  });
});
