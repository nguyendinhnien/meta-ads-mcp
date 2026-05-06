import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CompactStepper, type CompactStepConfig } from "./CompactStepper";

function makeSteps(overrides: Partial<CompactStepConfig>[] = []): CompactStepConfig[] {
  const base: CompactStepConfig[] = [
    { id: "a", title: "Step A", body: <div>Body A</div> },
    { id: "b", title: "Step B", body: <div>Body B</div> },
    { id: "c", title: "Step C", body: <div>Body C</div> },
  ];
  return base.map((s, i) => ({ ...s, ...(overrides[i] ?? {}) }));
}

describe("CompactStepper", () => {
  it("renders the first step body and 'Bước 1 / N' header", () => {
    render(<CompactStepper steps={makeSteps()} />);
    expect(screen.getByText("Body A")).toBeInTheDocument();
    expect(screen.getByText(/Bước 1 \/ 3/)).toBeInTheDocument();
  });

  it("Tiếp advances to the next step when validation passes", () => {
    render(<CompactStepper steps={makeSteps()} />);
    fireEvent.click(screen.getByRole("button", { name: /Tiếp/i }));
    expect(screen.getByText("Body B")).toBeInTheDocument();
    expect(screen.getByText(/Bước 2 \/ 3/)).toBeInTheDocument();
  });

  it("Tiếp is gated by validate() returning false and renders the errors", () => {
    const steps = makeSteps([
      {
        validate: () => ({ isValid: false, errors: ["Phải chọn app", "Phải chọn page"] }),
      },
    ]);
    render(<CompactStepper steps={steps} />);
    fireEvent.click(screen.getByRole("button", { name: /Tiếp/i }));
    expect(screen.getByText("Phải chọn app")).toBeInTheDocument();
    expect(screen.getByText("Phải chọn page")).toBeInTheDocument();
    // Stuck on Step A.
    expect(screen.getByText("Body A")).toBeInTheDocument();
  });

  it("Trước is disabled on the first step", () => {
    render(<CompactStepper steps={makeSteps()} />);
    expect(screen.getByRole("button", { name: /Trước/i })).toBeDisabled();
  });

  it("after advancing past a step, clicking the dot jumps back to it", () => {
    render(<CompactStepper steps={makeSteps()} />);
    fireEvent.click(screen.getByRole("button", { name: /Tiếp/i }));
    fireEvent.click(screen.getByRole("button", { name: /Step 1: Step A/i }));
    expect(screen.getByText("Body A")).toBeInTheDocument();
  });

  it("the last step renders submitLabel and triggers onSubmit", () => {
    const onSubmit = vi.fn();
    render(<CompactStepper steps={makeSteps()} submitLabel="Build preview" onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole("button", { name: /Tiếp/i }));
    fireEvent.click(screen.getByRole("button", { name: /Tiếp/i }));
    fireEvent.click(screen.getByRole("button", { name: /Build preview/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("Cancel triggers onCancel", () => {
    const onCancel = vi.fn();
    render(<CompactStepper steps={makeSteps()} onCancel={onCancel} cancelLabel="Đóng" />);
    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("future steps are not jumpable until reached or completed", () => {
    render(<CompactStepper steps={makeSteps()} />);
    const stepC = screen.getByRole("button", { name: /Step 3: Step C/i });
    expect(stepC).toBeDisabled();
  });

  it("validate returning a plain boolean works (no errors surfaced)", () => {
    const steps = makeSteps([{ validate: () => false }]);
    render(<CompactStepper steps={steps} />);
    fireEvent.click(screen.getByRole("button", { name: /Tiếp/i }));
    // Still on Step A; no error list rendered.
    expect(screen.getByText("Body A")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});
