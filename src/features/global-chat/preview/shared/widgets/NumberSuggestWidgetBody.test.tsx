import { describe, it, expect, vi } from "vitest";
import { render, fireEvent, screen } from "@testing-library/react";
import { NumberSuggestWidgetBody } from "./NumberSuggestWidgetBody";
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

describe("NumberSuggestWidgetBody", () => {
  it("emits value with pre-filled suggest on mount", () => {
    const onChange = vi.fn();
    render(<NumberSuggestWidgetBody request={makeRequest()} onChange={onChange} />);
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toEqual({ kind: "number_suggest", amount: 50 });
    expect(lastCall[1]).toBe("$50/day");
  });

  it("emits null when user clears to 0 or negative", () => {
    const onChange = vi.fn();
    render(<NumberSuggestWidgetBody request={makeRequest()} onChange={onChange} />);
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "0" } });
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toBeNull();
  });

  it("emits updated value when user edits amount", () => {
    const onChange = vi.fn();
    render(<NumberSuggestWidgetBody request={makeRequest()} onChange={onChange} />);
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "80" } });
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toEqual({ kind: "number_suggest", amount: 80 });
    expect(lastCall[1]).toBe("$80/day");
  });
});
