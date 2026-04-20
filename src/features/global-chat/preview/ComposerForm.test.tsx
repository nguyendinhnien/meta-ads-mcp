import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ComposerForm } from "./ComposerForm";

vi.mock("./shared/AssetPickerField", () => ({
  AssetPickerField: ({ value, onChange }: { value: unknown[]; onChange: (v: unknown[]) => void }) => (
    <div>
      <button
        onClick={() =>
          onChange([
            { assetCode: "asset_alpha", assetName: "Alpha", assetType: "image" },
          ])
        }
      >
        mock-pick-alpha
      </button>
      <span data-testid="mock-picker-count">{value.length}</span>
    </div>
  ),
}));

const sampleGames = [{ id: "103", name: "Hay Day" }];
const sampleCountries = [{ code: "US", name: "United States" }, { code: "UK", name: "United Kingdom" }];
const sampleAudiences = [
  {
    id: "aud_1",
    name: "lookalike_1pct",
    active: true,
    targeting: { geo_locations: { countries: ["US"] } },
  },
];
const sampleApps = [
  { code: "app_xyz", name: "Hay Day", platform: "iOS" },
  { code: "app_abc", name: "Hay Day Android", platform: "Android" },
];
const samplePages = [{ code: "page_abc", name: "Hay Day Official" }];

describe("ComposerForm", () => {
  it("renders all required fields", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByLabelText(/game/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/market/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/app \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/page \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/optimization goal/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/daily budget/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/saved audience/i)).toBeInTheDocument();
    expect(screen.getByText(/creatives/i)).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeInTheDocument();
  });

  it("Build preview is disabled when required fields empty", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /build preview/i })).toBeDisabled();
  });

  it("Build preview stays disabled until at least one creative is picked", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText(/game/i), { target: { value: "103" } });
    fireEvent.change(screen.getByLabelText(/market/i), { target: { value: "US" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    fireEvent.change(screen.getByLabelText(/daily budget/i), { target: { value: "100" } });
    expect(screen.getByRole("button", { name: /build preview/i })).toBeDisabled();
  });

  it("submit fires onSubmit with creative_pack_ids from picked assetCodes", () => {
    const onSubmit = vi.fn();
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText(/game/i), { target: { value: "103" } });
    fireEvent.change(screen.getByLabelText(/market/i), { target: { value: "US" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    fireEvent.change(screen.getByLabelText(/daily budget/i), { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: /mock-pick-alpha/i }));
    const btn = screen.getByRole("button", { name: /build preview/i });
    expect(btn).not.toBeDisabled();
    fireEvent.click(btn);
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      game_id: "103",
      country_codes: ["US"],
      objective: "OUTCOME_APP_PROMOTION",
      adset_daily_budgets: [100],
      saved_audience_ids: ["aud_1"],
      creative_pack_ids: ["asset_alpha"],
      status: "ACTIVE",
      app_code: "app_xyz",
      page_code: "page_abc",
    }));
  });

  it("Cancel button calls onCancel", () => {
    const onCancel = vi.fn();
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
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
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        submitting
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /building/i })).toBeDisabled();
  });

  it("Build preview stays disabled until app_code + page_code filled", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText(/game/i), { target: { value: "103" } });
    fireEvent.change(screen.getByLabelText(/market/i), { target: { value: "US" } });
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    fireEvent.change(screen.getByLabelText(/daily budget/i), { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: /mock-pick-alpha/i }));
    expect(screen.getByRole("button", { name: /build preview/i })).toBeDisabled();
  });
});
