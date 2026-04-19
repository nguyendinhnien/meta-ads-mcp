import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AgentIntentGate } from "./AgentIntentGate";
import type { AgentIntent } from "../../global-chat-contract";

function makeIntent(overrides: Partial<AgentIntent> = {}): AgentIntent {
  return {
    summary: "Tạo campaign AEO cho Hay Day, US+UK, $100/day × 2 adsets",
    assumptions: [
      "Audience = lookalike_1pct_ltv30",
      "Optimization goal = APP_INSTALLS",
      "Creative copy = EN-US",
    ],
    source: "agent_brief_parse",
    ...overrides,
  };
}

describe("AgentIntentGate", () => {
  it("renders summary + all assumptions prominently (not collapsed)", () => {
    render(
      <AgentIntentGate
        intent={makeIntent()}
        totals={{ campaigns: 1, adsets: 2, ads: 6 }}
        onConfirm={vi.fn()}
        onRebuild={vi.fn()}
      />,
    );
    expect(screen.getByText(/Tạo campaign AEO cho Hay Day/)).toBeInTheDocument();
    expect(screen.getByText(/Audience = lookalike_1pct_ltv30/)).toBeInTheDocument();
    expect(screen.getByText(/Optimization goal = APP_INSTALLS/)).toBeInTheDocument();
    expect(screen.getByText(/Creative copy = EN-US/)).toBeInTheDocument();
  });

  it("shows structure overview line", () => {
    render(
      <AgentIntentGate
        intent={makeIntent()}
        totals={{ campaigns: 1, adsets: 2, ads: 6 }}
        onConfirm={vi.fn()}
        onRebuild={vi.fn()}
      />,
    );
    expect(screen.getByText(/1 campaign · 2 adsets · 6 ads/i)).toBeInTheDocument();
  });

  it("Confirm intent calls onConfirm", () => {
    const onConfirm = vi.fn();
    render(
      <AgentIntentGate
        intent={makeIntent()}
        totals={{ campaigns: 1, adsets: 2, ads: 6 }}
        onConfirm={onConfirm}
        onRebuild={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /confirm intent/i }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("Rebuild calls onRebuild", () => {
    const onRebuild = vi.fn();
    render(
      <AgentIntentGate
        intent={makeIntent()}
        totals={{ campaigns: 1, adsets: 2, ads: 6 }}
        onConfirm={vi.fn()}
        onRebuild={onRebuild}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /rebuild/i }));
    expect(onRebuild).toHaveBeenCalledOnce();
  });
});
