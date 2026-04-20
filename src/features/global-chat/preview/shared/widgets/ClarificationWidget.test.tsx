import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ClarificationWidget } from "./ClarificationWidget";
import type { ClarificationRequest } from "../../../global-chat-contract";

// Keys stub — children are mocked below so the real useKeys path isn't
// exercised, but we keep the factory-hoisted `keys` pattern for consistency
// with the other widget test files (and as a safety net if a future test
// un-mocks a child).
vi.mock("@/providers/keys-provider", () => {
  const keys = { audiences: [], countries: [], workspace: {} };
  return { useKeys: () => ({ keys }) };
});

// Stub children so dispatcher tests only verify routing + shell. Each stub
// surfaces its onCancel prop as a Bỏ qua button so we can exercise the
// dispatcher's cancel propagation without rendering the real widgets.
vi.mock("./ChoiceWidget", () => ({
  ChoiceWidget: ({ onCancel }: { onCancel?: () => void }) => (
    <div data-testid="body-choice">
      {onCancel ? <button onClick={onCancel}>Bỏ qua</button> : null}
    </div>
  ),
}));
vi.mock("./AssetPickerWidget", () => ({
  AssetPickerWidget: ({ onCancel }: { onCancel?: () => void }) => (
    <div data-testid="body-asset">
      {onCancel ? <button onClick={onCancel}>Bỏ qua</button> : null}
    </div>
  ),
}));
vi.mock("./NumberSuggestWidget", () => ({
  NumberSuggestWidget: ({ onCancel }: { onCancel?: () => void }) => (
    <div data-testid="body-number">
      {onCancel ? <button onClick={onCancel}>Bỏ qua</button> : null}
    </div>
  ),
}));
vi.mock("./BatchClarificationWidget", () => ({
  BatchClarificationWidget: ({ onCancel }: { onCancel?: () => void }) => (
    <div data-testid="body-batch">
      {onCancel ? <button onClick={onCancel}>Bỏ qua</button> : null}
    </div>
  ),
}));

function req(partial: Partial<ClarificationRequest> = {}): ClarificationRequest {
  return {
    request_id: "req_1",
    question: "Pick",
    severity: "soft",
    options: [{ id: "a", label: "A" }],
    ...partial,
  };
}

describe("ClarificationWidget", () => {
  it("routes widget='choice' to ChoiceWidget body", () => {
    render(
      <ClarificationWidget request={req({ widget: "choice" })} onSubmit={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(screen.getByTestId("body-choice")).toBeInTheDocument();
  });

  it("routes widget='asset_picker' to AssetPickerWidget body", () => {
    render(
      <ClarificationWidget request={req({ widget: "asset_picker" })} onSubmit={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(screen.getByTestId("body-asset")).toBeInTheDocument();
  });

  it("routes widget='number_suggest' to NumberSuggestWidget body", () => {
    render(
      <ClarificationWidget request={req({ widget: "number_suggest" })} onSubmit={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(screen.getByTestId("body-number")).toBeInTheDocument();
  });

  it("widget omitted falls through to ChoiceWidget (legacy backcompat)", () => {
    render(<ClarificationWidget request={req()} onSubmit={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByTestId("body-choice")).toBeInTheDocument();
  });

  it("renders the question text in the header", () => {
    render(
      <ClarificationWidget
        request={req({ question: "Anh muốn gì?" })}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByText(/anh muốn gì/i)).toBeInTheDocument();
  });

  it("severity 'critical' hides Cancel button", () => {
    render(
      <ClarificationWidget
        request={req({ severity: "critical" })}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: /bỏ qua/i })).not.toBeInTheDocument();
  });

  it("severity 'soft' shows Cancel button; clicking bubbles onCancel", () => {
    const onCancel = vi.fn();
    render(
      <ClarificationWidget
        request={req({ severity: "soft" })}
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /bỏ qua/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("routes to BatchClarificationWidget when request.questions[] is non-empty", () => {
    render(
      <ClarificationWidget
        request={req({
          questions: [
            {
              question_id: "q1",
              question: "Q1",
              widget: "choice",
              options: [{ id: "a", label: "A" }],
            },
          ],
        })}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByTestId("body-batch")).toBeInTheDocument();
  });

  it("empty questions[] falls through to single-question widget (defensive)", () => {
    render(
      <ClarificationWidget
        request={req({ questions: [], widget: "choice" })}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.queryByTestId("body-batch")).not.toBeInTheDocument();
    expect(screen.getByTestId("body-choice")).toBeInTheDocument();
  });
});
