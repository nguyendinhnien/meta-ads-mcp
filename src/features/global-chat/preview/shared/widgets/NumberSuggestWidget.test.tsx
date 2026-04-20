import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { NumberSuggestWidget } from "./NumberSuggestWidget";
import type { ClarificationRequest } from "../../../global-chat-contract";

function makeRequest(partial: Partial<ClarificationRequest> = {}): ClarificationRequest {
  return {
    request_id: "req_budget",
    question: "Daily budget?",
    severity: "soft",
    widget: "number_suggest",
    suggest_value: 50,
    ...partial,
  };
}

describe("NumberSuggestWidget", () => {
  it("pre-fills the input with suggest_value on mount", () => {
    render(<NumberSuggestWidget request={makeRequest()} onConfirm={vi.fn()} />);
    expect(screen.getByRole("spinbutton")).toHaveValue(50);
  });

  it("'Use suggest ($X)' chip appears when suggest_value present", () => {
    render(<NumberSuggestWidget request={makeRequest()} onConfirm={vi.fn()} />);
    expect(screen.getByRole("button", { name: /use suggest.*\$50/i })).toBeInTheDocument();
  });

  it("clicking the suggest chip resets input to suggest_value", () => {
    render(<NumberSuggestWidget request={makeRequest()} onConfirm={vi.fn()} />);
    const input = screen.getByRole("spinbutton");
    fireEvent.change(input, { target: { value: "123" } });
    expect(input).toHaveValue(123);
    fireEvent.click(screen.getByRole("button", { name: /use suggest/i }));
    expect(input).toHaveValue(50);
  });

  it("Confirm disabled when amount ≤ 0", () => {
    render(<NumberSuggestWidget request={makeRequest()} onConfirm={vi.fn()} />);
    const input = screen.getByRole("spinbutton");
    fireEvent.change(input, { target: { value: "0" } });
    expect(screen.getByRole("button", { name: /xác nhận/i })).toBeDisabled();
    fireEvent.change(input, { target: { value: "-5" } });
    expect(screen.getByRole("button", { name: /xác nhận/i })).toBeDisabled();
  });

  it("Confirm submits kind='number_suggest' with the current amount", () => {
    const onConfirm = vi.fn();
    render(<NumberSuggestWidget request={makeRequest()} onConfirm={onConfirm} />);
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "80" } });
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      "$80/day",
      { kind: "number_suggest", amount: 80 },
    );
  });

  it("works without suggest_value (no chip, empty input)", () => {
    render(<NumberSuggestWidget request={makeRequest({ suggest_value: undefined })} onConfirm={vi.fn()} />);
    expect(screen.getByRole("spinbutton")).toHaveValue(null);
    expect(screen.queryByRole("button", { name: /use suggest/i })).not.toBeInTheDocument();
  });
});
