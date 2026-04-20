import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { NumberWidget } from "./NumberWidget";

describe("NumberWidget", () => {
  it("renders numeric value", () => {
    render(<NumberWidget path="a.budget" currentValue={50} agentValue={50} onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByDisplayValue("50")).toBeInTheDocument();
  });

  it("shows dirty dot when changed", () => {
    render(<NumberWidget path="a.budget" currentValue={75} agentValue={50} onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByTestId("dirty-dot")).toBeInTheDocument();
  });

  it("onEdit parses to number", () => {
    const onEdit = vi.fn();
    render(<NumberWidget path="a.budget" currentValue={50} agentValue={50} onEdit={onEdit} onReset={vi.fn()} />);
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "75" } });
    expect(onEdit).toHaveBeenCalledWith("a.budget", 50, 75);
  });

  it("renders currency label when provided", () => {
    render(<NumberWidget path="a.budget" currentValue={50} agentValue={50} currencyLabel="$" onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByText("$")).toBeInTheDocument();
  });
});
