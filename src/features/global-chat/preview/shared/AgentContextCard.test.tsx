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
  it("renders 'Context' title + source badge + summary line", () => {
    render(<AgentContextCard intent={makeIntent()} />);
    expect(screen.getByText("Context")).toBeInTheDocument();
    expect(screen.getByText(/CREATE campaign/i)).toBeInTheDocument();
    expect(screen.getByText("composer_form")).toBeInTheDocument();
  });

  it("renders 'Context' title without intent + drops source badge + summary", () => {
    render(<AgentContextCard context={{ tools: [{ name: "mcp__x__y" }] }} />);
    expect(screen.getByText("Context")).toBeInTheDocument();
    expect(screen.queryByText(/composer_form/)).not.toBeInTheDocument();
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

  it("tools chip shows count + reveals short tool names (mcp prefix stripped)", () => {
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
    expect(screen.getByText("resolve_game")).toBeInTheDocument();
    expect(screen.getByText("list_audiences")).toBeInTheDocument();
    // Full name stays as title attribute for hover disclosure.
    expect(screen.getByTitle("mcp__campaign__resolve_game")).toBeInTheDocument();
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

  it("principles chip shows count + reveals id, domain badge, and excerpt", () => {
    render(
      <AgentContextCard
        intent={makeIntent()}
        context={{
          principles: [
            {
              principle_id: "P-12",
              principle_text_excerpt: "Do not scale > 2x within 24h",
              domain: "budget",
            },
          ],
        }}
      />,
    );
    const chip = screen.getByRole("button", { name: /1 principle/i });
    fireEvent.click(chip);
    expect(screen.getByText("P-12")).toBeInTheDocument();
    expect(screen.getByText("budget")).toBeInTheDocument();
    expect(screen.getByText(/Do not scale > 2x within 24h/)).toBeInTheDocument();
  });

  it("cases chip shows count + reveals id, score, and summary", () => {
    render(
      <AgentContextCard
        intent={makeIntent()}
        context={{
          cases: [
            { case_id: "CASE-7", case_summary: "Tonk US whale activation", score: 0.87 },
          ],
        }}
      />,
    );
    const chip = screen.getByRole("button", { name: /1 case/i });
    fireEvent.click(chip);
    expect(screen.getByText("CASE-7")).toBeInTheDocument();
    expect(screen.getByText("0.87")).toBeInTheDocument();
    expect(screen.getByText(/Tonk US whale activation/)).toBeInTheDocument();
  });

  it("dedupes principles + cases by id when same citation arrives twice", () => {
    render(
      <AgentContextCard
        intent={makeIntent()}
        context={{
          principles: [
            { principle_id: "P-12", principle_text_excerpt: "rule X", domain: "budget" },
            { principle_id: "P-12", principle_text_excerpt: "rule X", domain: "budget" },
          ],
          cases: [
            { case_id: "CASE-7", case_summary: "alpha" },
            { case_id: "CASE-7", case_summary: "alpha" },
          ],
        }}
      />,
    );
    expect(screen.getByRole("button", { name: /1 principle/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /1 case/i })).toBeInTheDocument();
  });

  it("hides principle / case chips when arrays empty", () => {
    render(
      <AgentContextCard
        intent={makeIntent()}
        context={{ principles: [], cases: [] }}
      />,
    );
    expect(screen.queryByRole("button", { name: /principle/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /case/i })).not.toBeInTheDocument();
  });

  it("memory-recall chip shows count + reveals field, action badge, final value", () => {
    render(
      <AgentContextCard
        intent={makeIntent()}
        context={{
          memoryRecalls: [
            {
              request_id: "req_1",
              field_label: "Daily budget",
              field_key: "daily_budget",
              default_value: "1000",
              final_value: "1000",
              action: "accept",
              default_source_ref: "sess_abc",
            },
          ],
        }}
      />,
    );
    const chip = screen.getByRole("button", { name: /1 memory recall/i });
    fireEvent.click(chip);
    expect(screen.getByText("Daily budget")).toBeInTheDocument();
    expect(screen.getByText("accept")).toBeInTheDocument();
    expect(screen.getByText("1000")).toBeInTheDocument();
    expect(screen.getByText(/sess_abc/)).toBeInTheDocument();
  });

  it("memory-recall expand shows mix of accept + override entries with separate badges", () => {
    render(
      <AgentContextCard
        intent={makeIntent()}
        context={{
          memoryRecalls: [
            {
              request_id: "req_1",
              field_label: "Daily budget",
              default_value: "1000",
              final_value: "1000",
              action: "accept",
            },
            {
              request_id: "req_2",
              field_label: "Optimization goal",
              default_value: "APP_INSTALLS",
              final_value: "APP_PURCHASE",
              action: "override",
            },
          ],
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /2 memory recalls/i }));
    expect(screen.getByText("Daily budget")).toBeInTheDocument();
    expect(screen.getByText("Optimization goal")).toBeInTheDocument();
    expect(screen.getByText("accept")).toBeInTheDocument();
    expect(screen.getByText("override")).toBeInTheDocument();
    expect(screen.getByText("APP_PURCHASE")).toBeInTheDocument();
  });

  it("memory-recall chip hidden when array empty", () => {
    render(
      <AgentContextCard
        intent={makeIntent()}
        context={{ memoryRecalls: [] }}
      />,
    );
    expect(screen.queryByRole("button", { name: /memory recall/i })).not.toBeInTheDocument();
  });
});
