import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ClarificationWidget } from "./ClarificationWidget";
import type { ClarificationRequest } from "../../../global-chat-contract";

// Keys stub so ChoiceWidget's useKeys doesn't throw during dispatcher tests.
vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: { audiences: [], countries: [], workspace: {} } }),
}));

// Stub children so dispatcher tests only verify routing + shell.
vi.mock("./ChoiceWidget", () => ({
  ChoiceWidget: () => <div data-testid="body-choice" />,
}));
vi.mock("./AssetPickerWidget", () => ({
  AssetPickerWidget: () => <div data-testid="body-asset" />,
}));
vi.mock("./NumberSuggestWidget", () => ({
  NumberSuggestWidget: () => <div data-testid="body-number" />,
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
});
