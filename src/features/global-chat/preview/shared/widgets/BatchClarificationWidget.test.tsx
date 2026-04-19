import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BatchClarificationWidget } from "./BatchClarificationWidget";
import type { ClarificationRequest } from "../../../global-chat-contract";

// Stable refs — production useLocalStorage-backed useKeys returns the same
// object across renders. A fresh-object-per-call mock would bust Body's
// options useMemo and cause the emit effect to ping-pong with setState.
vi.mock("@/providers/keys-provider", () => {
  const keys = { audiences: [], countries: [], workspace: {} };
  return { useKeys: () => ({ keys }) };
});

function makeBatch(): ClarificationRequest {
  return {
    request_id: "req_batch",
    question: "Chốt vài thông tin",
    severity: "soft",
    questions: [
      {
        question_id: "q_platform",
        question: "Platform",
        widget: "choice",
        options: [
          { id: "android", label: "Android" },
          { id: "ios", label: "iOS" },
        ],
      },
      {
        question_id: "q_structure",
        question: "Structure",
        widget: "choice",
        options: [
          { id: "A", label: "A — Single" },
          { id: "B", label: "B — Split" },
        ],
      },
    ],
  };
}

describe("BatchClarificationWidget", () => {
  it("renders one section header per sub-question", () => {
    render(<BatchClarificationWidget request={makeBatch()} onConfirm={vi.fn()} />);
    expect(screen.getByText("Platform")).toBeInTheDocument();
    expect(screen.getByText("Structure")).toBeInTheDocument();
  });

  it("Confirm disabled until ALL sub-questions have a value", () => {
    render(<BatchClarificationWidget request={makeBatch()} onConfirm={vi.fn()} />);
    const confirm = screen.getByRole("button", { name: /xác nhận/i });
    expect(confirm).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Android" }));
    expect(confirm).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "A — Single" }));
    expect(confirm).not.toBeDisabled();
  });

  it("Confirm submits batch value with answers keyed by question_id + concatenated label", () => {
    const onConfirm = vi.fn();
    render(<BatchClarificationWidget request={makeBatch()} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("button", { name: "Android" }));
    fireEvent.click(screen.getByRole("button", { name: "B — Split" }));
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      "Platform: Android · Structure: B — Split",
      {
        kind: "batch",
        answers: [
          { question_id: "q_platform", value: { kind: "choice", choice_ids: ["android"] } },
          { question_id: "q_structure", value: { kind: "choice", choice_ids: ["B"] } },
        ],
      },
    );
  });

  it("Confirm re-disables when a picked answer is deselected (multi) — batch integrity guard", () => {
    const req: ClarificationRequest = {
      request_id: "req_mix",
      question: "",
      severity: "soft",
      questions: [
        {
          question_id: "q_multi",
          question: "Multi",
          widget: "choice",
          multiple: true,
          options: [{ id: "x", label: "X" }],
        },
      ],
    };
    render(<BatchClarificationWidget request={req} onConfirm={vi.fn()} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "X" }));
    const confirm = screen.getByRole("button", { name: /xác nhận/i });
    expect(confirm).not.toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "X" }));
    expect(confirm).toBeDisabled();
  });
});
