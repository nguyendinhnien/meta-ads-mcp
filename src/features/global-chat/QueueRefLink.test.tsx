import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueueRefLink } from "./QueueRefLink";
import type { QueueRef } from "./chat-types";

function makeRef(overrides: Partial<QueueRef> = {}): QueueRef {
  return {
    queue_group_id: 1030,
    claimed_layer: "enqueued",
    claimed_at: "2026-04-18T10:23:45Z",
    queue_url: "/fb/queue/?workspaceCode=w&adAccountId=a&highlight=1030&source=chat",
    ...overrides,
  };
}

describe("QueueRefLink", () => {
  it("renders link with queue_group_id + queue_url + Đang xử lý label on enqueued", () => {
    render(<QueueRefLink queueRef={makeRef()} />);
    const link = screen.getByRole("link", { name: /xem queue #1030/i });
    expect(link).toHaveAttribute("href", makeRef().queue_url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.getByText(/Đang xử lý/)).toBeInTheDocument();
  });

  it("shows executed + succeeded tone when outcome=succeeded", () => {
    render(<QueueRefLink queueRef={makeRef({ claimed_layer: "executed", outcome: "succeeded" })} />);
    expect(screen.getByText(/Đã apply · thành công/)).toBeInTheDocument();
  });

  it("shows failed outcome in destructive tone", () => {
    render(<QueueRefLink queueRef={makeRef({ claimed_layer: "executed", outcome: "failed" })} />);
    const label = screen.getByText(/Đã apply · thất bại/);
    expect(label.className).toMatch(/text-destructive/);
  });

  it("falls back to claimed_layer key when label unknown", () => {
    render(<QueueRefLink queueRef={makeRef({ claimed_layer: "reconciled" })} />);
    expect(screen.getByText(/Đã sync/)).toBeInTheDocument();
  });
});
