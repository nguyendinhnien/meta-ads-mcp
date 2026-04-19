import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AgentContextCard } from "./AgentContextCard";
import type { AgentIntent } from "../../global-chat-contract";

function makeIntent(overrides: Partial<AgentIntent> = {}): AgentIntent {
  return {
    summary: "CREATE campaign OUTCOME_APP_PROMOTION · Hay Day · US",
    assumptions: [
      "Adset daily budgets = $50/day",
      "Optimization goal = APP_INSTALLS",
    ],
    source: "composer_form",
    ...overrides,
  };
}

describe("AgentContextCard", () => {
  it("renders summary + source badge", () => {
    render(<AgentContextCard intent={makeIntent()} />);
    expect(screen.getByText(/CREATE campaign/i)).toBeInTheDocument();
    expect(screen.getByText("composer_form")).toBeInTheDocument();
  });

  it("assumptions chip shows count + expands on click", () => {
    render(<AgentContextCard intent={makeIntent()} />);
    const chip = screen.getByRole("button", { name: /2 assumptions/i });
    expect(chip).toBeInTheDocument();
    // Not yet expanded.
    expect(screen.queryByText(/Optimization goal = APP_INSTALLS/)).not.toBeInTheDocument();
    fireEvent.click(chip);
    expect(screen.getByText(/Optimization goal = APP_INSTALLS/)).toBeInTheDocument();
  });

  it("tools chip shows count + reveals tool names when expanded", () => {
    render(
      <AgentContextCard
        intent={makeIntent()}
        context={{
          tools: [
            { name: "mcp__campaign__resolve_game", result: "game_id=103" },
            { name: "mcp__campaign__list_audiences" },
          ],
        }}
      />,
    );
    const chip = screen.getByRole("button", { name: /2 tools/i });
    fireEvent.click(chip);
    expect(screen.getByText("mcp__campaign__resolve_game")).toBeInTheDocument();
    expect(screen.getByText("mcp__campaign__list_audiences")).toBeInTheDocument();
  });

  it("thinking chip shows count + reveals when expanded", () => {
    render(
      <AgentContextCard
        intent={makeIntent()}
        context={{ thinkingBlocks: ["User wants to create a campaign for BR market."] }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /1 thinking/i }));
    expect(screen.getByText(/User wants to create/)).toBeInTheDocument();
  });

  it("renders ambiguities pill when present", () => {
    render(
      <AgentContextCard
        intent={makeIntent({
          ambiguities: [{ field: "budget", question: "What daily budget?" }],
        })}
      />,
    );
    expect(screen.getByText(/1 decision pending/i)).toBeInTheDocument();
  });
});
