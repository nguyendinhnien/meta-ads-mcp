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

function renderComposer(overrides: Partial<Parameters<typeof ComposerForm>[0]> = {}) {
  return render(
    <ComposerForm
      games={sampleGames}
      countries={sampleCountries}
      apps={sampleApps}
      pages={samplePages}
      audiences={sampleAudiences}
      onSubmit={vi.fn()}
      onCancel={vi.fn()}
      {...overrides}
    />,
  );
}

const clickNext = () => fireEvent.click(screen.getByRole("button", { name: /^Tiếp/i }));

describe("ComposerForm — stepper flow", () => {
  it("step 1 renders campaign basics fields", () => {
    renderComposer();
    expect(screen.getByLabelText(/game/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/market/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/app \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/page \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/optimization goal/i)).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeInTheDocument();
    expect(screen.getByText(/Bước 1 \/ 4/)).toBeInTheDocument();
  });

  it("step 1 Tiếp is gated until app + page are picked", () => {
    renderComposer();
    clickNext();
    // Validation error renders, still on step 1.
    expect(screen.getByText(/App và Page là bắt buộc/i)).toBeInTheDocument();
    expect(screen.getByText(/Bước 1 \/ 4/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    clickNext();
    expect(screen.getByText(/Bước 2 \/ 4/)).toBeInTheDocument();
  });

  it("walks through all 4 steps and submits with asset_codes_per_adset shape", () => {
    const onSubmit = vi.fn();
    renderComposer({ onSubmit });

    // Step 1
    fireEvent.change(screen.getByLabelText(/game/i), { target: { value: "103" } });
    fireEvent.change(screen.getByLabelText(/market/i), { target: { value: "US" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    clickNext();

    // Step 2
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    clickNext();

    // Step 3
    fireEvent.click(screen.getByRole("button", { name: /mock-pick-alpha/i }));
    clickNext();

    // Step 4 (Review)
    expect(screen.getByText(/Bước 4 \/ 4/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /build preview/i }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      game_id: "103",
      country_codes: ["US"],
      objective: "OUTCOME_APP_PROMOTION",
      adset_daily_budgets: [50],
      saved_audience_ids: ["aud_1"],
      creative_pack_ids: ["asset_alpha"],
      asset_codes_per_adset: [["asset_alpha"]],
      status: "ACTIVE",
      app_code: "app_xyz",
      page_code: "page_abc",
    }));
  });

  it("step 3 Tiếp is gated until at least one creative is picked", () => {
    renderComposer();
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    clickNext();
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    clickNext();

    // Step 3 with no creative — Tiếp blocks.
    clickNext();
    expect(screen.getByText(/ít nhất 1 creative/i)).toBeInTheDocument();
    expect(screen.getByText(/Bước 3 \/ 4/)).toBeInTheDocument();
  });

  it("step 3 supports adding and renaming creative groups", () => {
    renderComposer();
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    clickNext();
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    clickNext();

    expect(screen.getByLabelText(/adset group 1 name/i)).toHaveValue("Ad Group #1");
    fireEvent.click(screen.getByRole("button", { name: /add group/i }));
    const secondGroup = screen.getByLabelText(/adset group 2 name/i);
    expect(secondGroup).toHaveValue("Ad Group #2");

    fireEvent.change(secondGroup, { target: { value: "Video hooks" } });
    expect(secondGroup).toHaveValue("Video hooks");
    expect(screen.getAllByRole("button", { name: /mock-pick-alpha/i })).toHaveLength(2);
  });

  it("step 3 submits creative selected from an added group through existing slot contract", () => {
    const onSubmit = vi.fn();
    renderComposer({ onSubmit });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    clickNext();
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    clickNext();

    fireEvent.click(screen.getByRole("button", { name: /add group/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /mock-pick-alpha/i })[1]);
    clickNext();
    fireEvent.click(screen.getByRole("button", { name: /build preview/i }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      creative_pack_ids: ["asset_alpha"],
      asset_codes_per_adset: [["asset_alpha"]],
    }));
  });

  it("supports legacy restructure configuration and submits selected split mode", () => {
    const onSubmit = vi.fn();
    renderComposer({ onSubmit });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    clickNext();

    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    expect(screen.getByText(/Restructure created campaign/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.click(screen.getByRole("radio", { name: /split by ad group/i }));
    clickNext();

    fireEvent.click(screen.getByRole("button", { name: /mock-pick-alpha/i }));
    clickNext();
    expect(screen.getByText("Split by Ad Group")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /build preview/i }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      restructure_mode: "B",
    }));
  });

  it("Cancel calls onCancel", () => {
    const onCancel = vi.fn();
    renderComposer({ onCancel });
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("submitting flag disables stepper navigation", () => {
    renderComposer({ submitting: true });
    expect(screen.getByRole("button", { name: /^Tiếp/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /cancel/i })).toBeDisabled();
  });

  it("initialValues seed step 1 fields via prefill action", () => {
    renderComposer({
      initialValues: {
        game_id: "103",
        country_codes: ["US"],
        app_code: "app_xyz",
        page_code: "page_abc",
      },
    });
    expect((screen.getByLabelText(/game/i) as HTMLSelectElement).value).toBe("103");
    expect((screen.getByLabelText(/market/i) as HTMLSelectElement).value).toBe("US");
    expect((screen.getByLabelText(/app \*/i) as HTMLSelectElement).value).toBe("app_xyz");
    expect((screen.getByLabelText(/page \*/i) as HTMLSelectElement).value).toBe("page_abc");
  });
});
