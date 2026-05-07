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
      <button
        onClick={() =>
          onChange([
            { assetCode: "asset_beta", assetName: "Beta", assetType: "video" },
          ])
        }
      >
        mock-pick-beta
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
  {
    id: "aud_2",
    name: "broad_us",
    active: true,
    targeting: { geo_locations: { countries: ["US"] } },
  },
  {
    id: "aud_multi",
    name: "broad_us_uk",
    active: true,
    targeting: { geo_locations: { countries: ["US", "UK"] } },
  },
];
const sampleApps = [
  { code: "app_xyz", name: "Hay Day", platform: "iOS", haveEvent: 0 },
  { code: "app_evt", name: "Hay Day Events", platform: "iOS", haveEvent: 1 },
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
const selectMarket = (name: string) => {
  fireEvent.click(screen.getByRole("combobox", { name: /market/i }));
  fireEvent.click(screen.getByText(name));
};

describe("ComposerForm — stepper flow", () => {
  it("step 1 renders campaign basics fields", () => {
    renderComposer();
    expect(screen.getByLabelText(/game/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/market/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/platform \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/app \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/page \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/optimization goal/i)).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeInTheDocument();
    expect(screen.getByText(/Bước 1 \/ 4/)).toBeInTheDocument();
  });

  it("step 1 Tiếp is gated until platform + app + page are picked", () => {
    renderComposer();
    clickNext();
    // Validation error renders, still on step 1.
    expect(screen.getByText(/Platform, App và Page là bắt buộc/i)).toBeInTheDocument();
    expect(screen.getByText(/Bước 1 \/ 4/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    clickNext();
    expect(screen.getByText(/Bước 2 \/ 4/)).toBeInTheDocument();
  });

  it("platform selection filters apps and clears a stale app when changed", () => {
    renderComposer();

    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
    expect(screen.getByRole("option", { name: "Hay Day (iOS)" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Hay Day Android (Android)" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    expect((screen.getByLabelText(/app \*/i) as HTMLSelectElement).value).toBe("app_xyz");

    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "Android" } });
    expect((screen.getByLabelText(/app \*/i) as HTMLSelectElement).value).toBe("");
    expect(screen.queryByRole("option", { name: "Hay Day (iOS)" })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Hay Day Android (Android)" })).toBeInTheDocument();
  });

  it("clears selected app when optimization goal requires event tracking", () => {
    renderComposer();

    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    expect((screen.getByLabelText(/app \*/i) as HTMLSelectElement).value).toBe("app_xyz");

    fireEvent.change(screen.getByLabelText(/optimization goal/i), { target: { value: "OFFSITE_CONVERSIONS" } });

    expect((screen.getByLabelText(/app \*/i) as HTMLSelectElement).value).toBe("");
    expect(screen.queryByRole("option", { name: "Hay Day (iOS)" })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Hay Day Events (iOS)" })).toBeInTheDocument();
    clickNext();
    expect(screen.getByText(/Bước 1 \/ 4/)).toBeInTheDocument();
  });

  it("blocks step 1 when the selected app disappears from the filtered catalog", () => {
    const { rerender } = renderComposer();

    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });

    rerender(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={[{ code: "app_evt", name: "Hay Day Events", platform: "iOS", haveEvent: 1 }]}
        pages={samplePages}
        audiences={sampleAudiences}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect((screen.getByLabelText(/app \*/i) as HTMLSelectElement).value).toBe("");
    clickNext();
    expect(screen.getByText(/Platform, App và Page là bắt buộc/i)).toBeInTheDocument();
    expect(screen.getByText(/Bước 1 \/ 4/)).toBeInTheDocument();
  });

  it("walks through all 4 steps and submits with asset_codes_per_adset shape", () => {
    const onSubmit = vi.fn();
    renderComposer({ onSubmit });

    // Step 1
    fireEvent.change(screen.getByLabelText(/game/i), { target: { value: "103" } });
    selectMarket("United States");
    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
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

  it("step 1 supports selecting multiple markets and submits country_codes", () => {
    const onSubmit = vi.fn();
    renderComposer({ onSubmit });

    fireEvent.change(screen.getByLabelText(/game/i), { target: { value: "103" } });
    selectMarket("United States");
    fireEvent.click(screen.getByText("United Kingdom"));
    expect(screen.getByRole("combobox", { name: /market/i })).toHaveTextContent("2 selected");

    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    clickNext();

    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_multi" } });
    clickNext();

    fireEvent.click(screen.getByRole("button", { name: /mock-pick-alpha/i }));
    clickNext();
    fireEvent.click(screen.getByRole("button", { name: /build preview/i }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      country_codes: ["US", "UK"],
    }));
  });

  it("blocks step 2 when selected audience no longer matches selected markets", () => {
    renderComposer();

    selectMarket("United States");
    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    clickNext();

    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    fireEvent.click(screen.getByRole("button", { name: /trước/i }));
    fireEvent.click(screen.getByRole("combobox", { name: /market/i }));
    fireEvent.click(screen.getByText("United Kingdom"));
    clickNext();

    expect((screen.getByLabelText(/saved audience/i) as HTMLSelectElement).value).toBe("");
    clickNext();
    expect(screen.getByText(/Mỗi adset phải chọn audience/i)).toBeInTheDocument();
    expect(screen.getByText(/Bước 2 \/ 4/)).toBeInTheDocument();
  });

  it("step 3 Tiếp is gated until at least one creative is picked", () => {
    renderComposer();
    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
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
    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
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

  it("step 3 edit group details are submitted with the ad group structure", () => {
    const onSubmit = vi.fn();
    renderComposer({ onSubmit });
    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    clickNext();
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    clickNext();

    fireEvent.click(screen.getByRole("button", { name: /edit ad group #1/i }));
    fireEvent.change(screen.getByLabelText(/ad group #1 primary text/i), {
      target: { value: "Play Cacheta today" },
    });
    fireEvent.change(screen.getByLabelText(/ad group #1 headline/i), {
      target: { value: "Install now" },
    });
    fireEvent.change(screen.getByLabelText(/ad group #1 call to action/i), {
      target: { value: "INSTALL_MOBILE_APP" },
    });
    fireEvent.click(screen.getByRole("button", { name: /mock-pick-alpha/i }));
    clickNext();
    fireEvent.click(screen.getByRole("button", { name: /build preview/i }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      creative_groups_per_adset: [
        [
          expect.objectContaining({
            name: "Ad Group #1",
            asset_codes: ["asset_alpha"],
            titles: ["Install now"],
            bodies: ["Play Cacheta today"],
            call_to_action: "INSTALL_MOBILE_APP",
          }),
        ],
      ],
    }));
  });

  it("step 3 submits creative selected from an added group through existing slot contract", () => {
    const onSubmit = vi.fn();
    renderComposer({ onSubmit });
    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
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

  it("supports selecting multiple unique saved audiences", () => {
    const onSubmit = vi.fn();
    renderComposer({ onSubmit });
    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    clickNext();

    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    fireEvent.click(screen.getByRole("button", { name: /add audience/i }));
    fireEvent.change(screen.getByLabelText(/saved audience 2/i), { target: { value: "aud_1" } });
    expect((screen.getByLabelText(/saved audience 2/i) as HTMLSelectElement).value).toBe("");
    fireEvent.change(screen.getByLabelText(/saved audience 2/i), { target: { value: "aud_2" } });
    clickNext();

    fireEvent.click(screen.getAllByRole("button", { name: /mock-pick-alpha/i })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: /mock-pick-alpha/i })[1]);
    clickNext();
    fireEvent.click(screen.getByRole("button", { name: /build preview/i }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      saved_audience_ids: ["aud_1", "aud_2"],
      asset_codes_per_adset: [["asset_alpha"], ["asset_alpha"]],
    }));
  });

  it("clamps adset daily budget to the workspace limit", () => {
    renderComposer({ adsetBudgetLimit: 75 });
    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    clickNext();

    fireEvent.change(screen.getByLabelText(/daily budget per adset/i), { target: { value: "999" } });

    expect(screen.getByLabelText(/daily budget per adset/i)).toHaveValue(75);
  });

  it("supports legacy restructure configuration and submits selected split mode", () => {
    const onSubmit = vi.fn();
    renderComposer({ onSubmit });
    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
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

  it("split by ad group submits two separate creative groups for one adset", () => {
    const onSubmit = vi.fn();
    renderComposer({ onSubmit });
    fireEvent.change(screen.getByLabelText(/platform \*/i), { target: { value: "iOS" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    clickNext();

    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.click(screen.getByRole("radio", { name: /split by ad group/i }));
    clickNext();

    fireEvent.click(screen.getByRole("button", { name: /mock-pick-alpha/i }));
    fireEvent.click(screen.getByRole("button", { name: /add group/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /mock-pick-beta/i })[1]);
    clickNext();
    fireEvent.click(screen.getByRole("button", { name: /build preview/i }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      restructure_mode: "B",
      creative_pack_ids: ["asset_alpha", "asset_beta"],
      asset_codes_per_adset: [["asset_alpha", "asset_beta"]],
      creative_groups_per_adset: [[
        expect.objectContaining({ name: "Ad Group #1", asset_codes: ["asset_alpha"] }),
        expect.objectContaining({ name: "Ad Group #2", asset_codes: ["asset_beta"] }),
      ]],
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
    expect(screen.getByRole("combobox", { name: /market/i })).toHaveTextContent("1 selected");
    expect(screen.getByText("United States")).toBeInTheDocument();
    expect((screen.getByLabelText(/platform \*/i) as HTMLSelectElement).value).toBe("iOS");
    expect((screen.getByLabelText(/app \*/i) as HTMLSelectElement).value).toBe("app_xyz");
    expect((screen.getByLabelText(/page \*/i) as HTMLSelectElement).value).toBe("page_abc");
  });
});
