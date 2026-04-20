import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ToggleWidget } from "./ToggleWidget";

describe("ToggleWidget", () => {
  it("renders current label (ACTIVE)", () => {
    render(<ToggleWidget path="a.status" currentValue="ACTIVE" agentValue="ACTIVE" labels={{ on: "ACTIVE", off: "PAUSED" }} onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("toggles on click (ACTIVE → PAUSED)", () => {
    const onEdit = vi.fn();
    render(<ToggleWidget path="a.status" currentValue="ACTIVE" agentValue="ACTIVE" labels={{ on: "ACTIVE", off: "PAUSED" }} onEdit={onEdit} onReset={vi.fn()} />);
    fireEvent.click(screen.getByRole("switch"));
    expect(onEdit).toHaveBeenCalledWith("a.status", "ACTIVE", "PAUSED");
  });

  it("shows dirty dot when changed", () => {
    render(<ToggleWidget path="a.status" currentValue="PAUSED" agentValue="ACTIVE" labels={{ on: "ACTIVE", off: "PAUSED" }} onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByTestId("dirty-dot")).toBeInTheDocument();
  });
});
