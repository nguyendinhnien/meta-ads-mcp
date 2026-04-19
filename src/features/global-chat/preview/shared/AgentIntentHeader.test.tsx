import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AgentIntentHeader } from "./AgentIntentHeader";
import type { AgentIntent } from "../../global-chat-contract";

function makeIntent(overrides: Partial<AgentIntent> = {}): AgentIntent {
  return {
    summary: "Tăng budget adset X từ $50 → $75",
    assumptions: ["Audience unchanged", "Creative unchanged"],
    source: "source_campaign",
    ...overrides,
  };
}

describe("AgentIntentHeader", () => {
  it("renders summary collapsed by default", () => {
    render(<AgentIntentHeader intent={makeIntent()} />);
    expect(screen.getByText(/Tăng budget adset/)).toBeInTheDocument();
    expect(screen.queryByText(/Audience unchanged/)).toBeNull();
  });

  it("expand button reveals assumptions", () => {
    render(<AgentIntentHeader intent={makeIntent()} />);
    fireEvent.click(screen.getByRole("button", { name: /expand/i }));
    expect(screen.getByText(/Audience unchanged/)).toBeInTheDocument();
    expect(screen.getByText(/Creative unchanged/)).toBeInTheDocument();
  });

  it("shows source chip", () => {
    render(<AgentIntentHeader intent={makeIntent()} />);
    expect(screen.getByText(/source_campaign/i)).toBeInTheDocument();
  });

  it("hides expand button when no assumptions", () => {
    render(<AgentIntentHeader intent={makeIntent({ assumptions: [] })} />);
    expect(screen.queryByRole("button", { name: /expand/i })).toBeNull();
  });
});
