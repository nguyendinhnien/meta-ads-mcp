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
  it("renders position indicator + first question; remaining questions stay mounted but hidden for state preservation", () => {
    render(<BatchClarificationWidget request={makeBatch()} onConfirm={vi.fn()} />);
    expect(screen.getByText("Câu 1/2")).toBeInTheDocument();
    // Both section headers are in DOM (all SubSections stay mounted), and
    // both are findable by screen.getByText — visibility is CSS-only.
    expect(screen.getByText("Platform")).toBeInTheDocument();
    expect(screen.getByText("Structure")).toBeInTheDocument();
  });

  it("Next/Prev arrows navigate the stepper; Confirm only shows on the last step", () => {
    render(<BatchClarificationWidget request={makeBatch()} onConfirm={vi.fn()} />);
    // Step 1 — Next visible, Confirm absent, Prev disabled.
    expect(screen.getByRole("button", { name: /câu kế/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /xác nhận/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /câu trước/i })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /câu kế/i }));
    // Step 2 — Confirm shows, Next gone, Prev enabled.
    expect(screen.getByText("Câu 2/2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /xác nhận/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /câu kế/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /câu trước/i })).not.toBeDisabled();

    // Prev returns to step 1.
    fireEvent.click(screen.getByRole("button", { name: /câu trước/i }));
    expect(screen.getByText("Câu 1/2")).toBeInTheDocument();
  });

  it("Confirm disabled until ALL sub-questions have a value", () => {
    render(<BatchClarificationWidget request={makeBatch()} onConfirm={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Android" }));
    fireEvent.click(screen.getByRole("button", { name: /câu kế/i }));
    // Now on last step. Confirm exists but disabled — q_structure empty.
    const confirm = screen.getByRole("button", { name: /xác nhận/i });
    expect(confirm).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "A — Single" }));
    expect(confirm).not.toBeDisabled();
  });

  it("Confirm submits batch value with answers keyed by question_id + concatenated label", () => {
    const onConfirm = vi.fn();
    render(<BatchClarificationWidget request={makeBatch()} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("button", { name: "Android" }));
    fireEvent.click(screen.getByRole("button", { name: /câu kế/i }));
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

  it("state survives Prev navigation — user can edit earlier answers without losing them", () => {
    const onConfirm = vi.fn();
    render(<BatchClarificationWidget request={makeBatch()} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("button", { name: "Android" }));
    fireEvent.click(screen.getByRole("button", { name: /câu kế/i }));
    fireEvent.click(screen.getByRole("button", { name: "B — Split" }));
    // Hop back and switch the platform pick.
    fireEvent.click(screen.getByRole("button", { name: /câu trước/i }));
    expect(screen.getByRole("button", { name: "Android" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "iOS" }));
    fireEvent.click(screen.getByRole("button", { name: /câu kế/i }));
    // Structure pick is still selected — state preserved across navigation.
    expect(screen.getByRole("button", { name: "B — Split" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onConfirm.mock.calls[0][1]).toEqual({
      kind: "batch",
      answers: [
        { question_id: "q_platform", value: { kind: "choice", choice_ids: ["ios"] } },
        { question_id: "q_structure", value: { kind: "choice", choice_ids: ["B"] } },
      ],
    });
  });

  it("single-question batch hides stepper chrome and shows only Confirm", () => {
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
    // No "Câu N/M" indicator, no Prev/Next for the single-question case.
    expect(screen.queryByText(/^Câu \d+\/\d+$/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /câu trước/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /câu kế/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "X" }));
    const confirm = screen.getByRole("button", { name: /xác nhận/i });
    expect(confirm).not.toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "X" }));
    expect(confirm).toBeDisabled();
  });
});
