import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TextWidget } from "./TextWidget";

describe("TextWidget", () => {
  it("renders current value", () => {
    render(<TextWidget path="a.name" currentValue="hello" agentValue="hello" onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByDisplayValue("hello")).toBeInTheDocument();
  });

  it("shows dirty dot when currentValue !== agentValue", () => {
    render(<TextWidget path="a.name" currentValue="edited" agentValue="hello" onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByTestId("dirty-dot")).toBeInTheDocument();
  });

  it("hides dirty dot when values match", () => {
    render(<TextWidget path="a.name" currentValue="hello" agentValue="hello" onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.queryByTestId("dirty-dot")).toBeNull();
  });

  it("onEdit fires on change", () => {
    const onEdit = vi.fn();
    render(<TextWidget path="a.name" currentValue="hello" agentValue="hello" onEdit={onEdit} onReset={vi.fn()} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "world" } });
    expect(onEdit).toHaveBeenCalledWith("a.name", "hello", "world");
  });

  it("reset button fires onReset for path", () => {
    const onReset = vi.fn();
    render(<TextWidget path="a.name" currentValue="edited" agentValue="hello" onEdit={vi.fn()} onReset={onReset} />);
    fireEvent.click(screen.getByRole("button", { name: /reset/i }));
    expect(onReset).toHaveBeenCalledWith("a.name");
  });

  it("shows field error when provided", () => {
    render(<TextWidget path="a.name" currentValue="bad" agentValue="hello" error="format invalid" onEdit={vi.fn()} onReset={vi.fn()} />);
    expect(screen.getByText("format invalid")).toBeInTheDocument();
  });
});
