import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ComposerForm } from "./ComposerForm";

const sampleGames = [{ id: "103", name: "Hay Day" }];
const sampleCountries = [{ code: "US", name: "United States" }, { code: "UK", name: "United Kingdom" }];
const sampleAudiences = [{ id: "aud_1", name: "lookalike_1pct" }];
const sampleCreatives = [{ code: "pack_winter_2026", name: "Winter 2026" }];

describe("ComposerForm", () => {
  it("renders 7 visible fields (objective hardcoded, not shown)", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        audiences={sampleAudiences}
        creatives={sampleCreatives}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByLabelText(/game/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/market/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/optimization goal/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/daily budget/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/saved audience/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/creative pack/i)).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeInTheDocument();
  });

  it("Build preview is disabled when required fields empty", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        audiences={sampleAudiences}
        creatives={sampleCreatives}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /build preview/i })).toBeDisabled();
  });

  it("submit fires onSubmit with collected payload when filled", () => {
    const onSubmit = vi.fn();
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        audiences={sampleAudiences}
        creatives={sampleCreatives}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText(/game/i), { target: { value: "103" } });
    fireEvent.change(screen.getByLabelText(/market/i), { target: { value: "US" } });
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    fireEvent.change(screen.getByLabelText(/creative pack/i), { target: { value: "pack_winter_2026" } });
    fireEvent.change(screen.getByLabelText(/daily budget/i), { target: { value: "100" } });
    const btn = screen.getByRole("button", { name: /build preview/i });
    expect(btn).not.toBeDisabled();
    fireEvent.click(btn);
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      game_id: "103",
      country_codes: ["US"],
      objective: "OUTCOME_APP_PROMOTION",
      adset_daily_budgets: [100],
      saved_audience_ids: ["aud_1"],
      creative_pack_ids: ["pack_winter_2026"],
      status: "ACTIVE",
    }));
  });

  it("Cancel button calls onCancel", () => {
    const onCancel = vi.fn();
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        audiences={sampleAudiences}
        creatives={sampleCreatives}
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("submit disabled while submitting", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        audiences={sampleAudiences}
        creatives={sampleCreatives}
        submitting
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /building/i })).toBeDisabled();
  });
});
