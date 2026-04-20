import { describe, it, expect, vi } from "vitest";
import { render, fireEvent, screen } from "@testing-library/react";
import { ChoiceWidgetBody } from "./ChoiceWidgetBody";
import type { ClarificationRequest } from "../../../global-chat-contract";

// Stable refs — production useLocalStorage-backed useKeys returns the same
// object across renders. A fresh-object-per-call mock would bust Body's
// options useMemo every render and cause the emit effect to ping-pong with
// the wrapper's setState.
vi.mock("@/providers/keys-provider", () => {
  const keys = { audiences: [], countries: [], workspace: {} };
  return { useKeys: () => ({ keys }) };
});

function req(partial: Partial<ClarificationRequest> = {}): ClarificationRequest {
  return {
    request_id: "req_test",
    question: "Pick",
    severity: "soft",
    options: [
      { id: "a", label: "Alpha" },
      { id: "b", label: "Beta" },
    ],
    ...partial,
  };
}

describe("ChoiceWidgetBody", () => {
  it("emits null + empty label when nothing picked on mount", () => {
    const onChange = vi.fn();
    render(<ChoiceWidgetBody request={req()} onChange={onChange} />);
    expect(onChange).toHaveBeenCalledWith(null, "");
  });

  it("emits value + label after picking an option", () => {
    const onChange = vi.fn();
    render(<ChoiceWidgetBody request={req()} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Alpha" }));
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toEqual({ kind: "choice", choice_ids: ["a"] });
    expect(lastCall[1]).toBe("Alpha");
  });

  it("emits null when picking is deselected (user toggles off)", () => {
    const onChange = vi.fn();
    render(<ChoiceWidgetBody request={req({ multiple: true })} onChange={onChange} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Alpha" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Alpha" }));
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toBeNull();
    expect(lastCall[1]).toBe("");
  });

  it("accepts ClarificationSubQuestion shape (question_id instead of request_id)", () => {
    const onChange = vi.fn();
    render(
      <ChoiceWidgetBody
        request={{
          question_id: "q_sub",
          question: "Sub question",
          options: [{ id: "x", label: "X" }],
        }}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "X" }));
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toEqual({ kind: "choice", choice_ids: ["x"] });
  });
});
