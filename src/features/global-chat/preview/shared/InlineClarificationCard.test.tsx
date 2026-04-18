import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { InlineClarificationCard } from "./InlineClarificationCard";
import type { ClarificationRequest } from "../../global-chat-contract";

function makeRequest(overrides: Partial<ClarificationRequest> = {}): ClarificationRequest {
  return {
    request_id: "req_1",
    question: "Game nào cần tạo?",
    options: [
      { id: "zps_pool", label: "ZPS Pool" },
      { id: "zps_ludo", label: "ZPS Ludo" },
    ],
    severity: "soft",
    ...overrides,
  };
}

describe("InlineClarificationCard", () => {
  it("renders chips when options.length <= 6", () => {
    render(<InlineClarificationCard request={makeRequest()} onSubmit={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByRole("button", { name: /zps pool/i })).toBeDefined();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("renders dropdown when options.length > 6", () => {
    const many = Array.from({ length: 7 }, (_, i) => ({ id: `o${i}`, label: `Option ${i}` }));
    render(
      <InlineClarificationCard
        request={makeRequest({ options: many })}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("combobox")).toBeDefined();
  });

  it("pre-selects default option", () => {
    const req = makeRequest({
      options: [
        { id: "a", label: "Alpha" },
        { id: "b", label: "Beta", default: true },
      ],
    });
    render(<InlineClarificationCard request={req} onSubmit={vi.fn()} onCancel={vi.fn()} />);
    const betaChip = screen.getByRole("button", { name: /beta/i });
    expect(betaChip.getAttribute("aria-pressed")).toBe("true");
  });

  it("submits selected choice with id + label", () => {
    const onSubmit = vi.fn();
    render(<InlineClarificationCard request={makeRequest()} onSubmit={onSubmit} onCancel={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /zps pool/i }));
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onSubmit).toHaveBeenCalledWith("req_1", "zps_pool", "ZPS Pool");
  });

  it("disables confirm until selection", () => {
    render(<InlineClarificationCard request={makeRequest()} onSubmit={vi.fn()} onCancel={vi.fn()} />);
    const confirmBtn = screen.getByRole("button", { name: /xác nhận/i }) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(true);
  });

  it("hides Bỏ qua when severity=critical", () => {
    render(
      <InlineClarificationCard
        request={makeRequest({ severity: "critical" })}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: /bỏ qua/i })).toBeNull();
  });

  it("shows Bỏ qua when severity=soft + fires onCancel", () => {
    const onCancel = vi.fn();
    render(<InlineClarificationCard request={makeRequest()} onSubmit={vi.fn()} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("button", { name: /bỏ qua/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
