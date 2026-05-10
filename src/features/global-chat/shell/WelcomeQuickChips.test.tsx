import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { WelcomeQuickChips } from "./WelcomeQuickChips";
import { STORAGE_KEY } from "../lib/use-agent-scope";
import { QUICK_ACTIONS } from "../lib/quick-actions";

describe("WelcomeQuickChips", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders the 4 quick action chips as popover triggers", () => {
    render(<WelcomeQuickChips onPick={vi.fn()} />);
    expect(screen.getByRole("button", { name: /create campaign/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /edit campaign/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /duplicate campaign/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /analyze/i })).toBeInTheDocument();
  });

  it("opens popover with 3 options when chip is clicked", () => {
    render(<WelcomeQuickChips onPick={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /create campaign/i }));
    const createOptions = QUICK_ACTIONS.find((a) => a.id === "create")!.options;
    for (const option of createOptions) {
      expect(screen.getByRole("button", { name: option })).toBeInTheDocument();
    }
  });

  it("picking an option switches agent + calls onPick with the option text", () => {
    const onPick = vi.fn();
    render(<WelcomeQuickChips onPick={onPick} />);
    fireEvent.click(screen.getByRole("button", { name: /analyze performance/i }));
    const firstAnalyzeOption = QUICK_ACTIONS.find((a) => a.id === "analyze")!.options[0];
    fireEvent.click(screen.getByRole("button", { name: firstAnalyzeOption }));

    expect(onPick).toHaveBeenCalledWith(firstAnalyzeOption);
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    expect(stored.activeAgentId).toBe("daily_ua_manager");
  });

  it("renders Composer button when onOpenComposer is provided", () => {
    const onOpenComposer = vi.fn();
    render(<WelcomeQuickChips onPick={vi.fn()} onOpenComposer={onOpenComposer} />);
    fireEvent.click(screen.getByRole("button", { name: /campaign composer/i }));
    expect(onOpenComposer).toHaveBeenCalled();
  });

  it("hides Composer button when onOpenComposer is omitted", () => {
    render(<WelcomeQuickChips onPick={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /campaign composer/i })).not.toBeInTheDocument();
  });
});
