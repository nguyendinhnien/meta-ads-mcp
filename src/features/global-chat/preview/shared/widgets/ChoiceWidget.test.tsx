import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ChoiceWidget } from "./ChoiceWidget";
import type { ClarificationRequest } from "../../../global-chat-contract";

// Stub the keys provider so audience/country catalogs can be injected in tests.
// Hoisted inside the factory so `keys` has a stable ref across calls —
// production useLocalStorage preserves identity across renders, and the
// mock must match or Body's options useMemo will bust every render and
// cause the emit effect to loop with the wrapper's setState.
vi.mock("@/providers/keys-provider", () => {
  const keys = {
    audiences: [
      {
        id: "aud_1",
        name: "Lookalike 1% US/UK",
        active: true,
        targeting: { geo_locations: { countries: ["US", "UK"] } },
      },
      {
        id: "aud_2",
        name: "Lookalike 5% US/UK",
        active: true,
        targeting: { geo_locations: { countries: ["US", "UK"] } },
      },
      {
        id: "aud_4",
        name: "VN targeting",
        active: true,
        targeting: { geo_locations: { countries: ["VN"] } },
      },
      {
        id: "aud_3",
        name: "Custom CRM",
        active: true,
        targeting: { geo_locations: { countries: ["US"] } },
      },
    ],
    countries: [
      { code: "US", name: "United States" },
      { code: "UK", name: "United Kingdom" },
      { code: "BR", name: "Brazil" },
    ],
    apps: [
      { appCode: "app_mai", name: "Install-only App", platform: "Android", haveEvent: 0 },
      { appCode: "app_evt", name: "Event-tracked App", platform: "iOS", haveEvent: 1 },
      { appCode: "app_other_ws", name: "Other Workspace App", platform: "Android", haveEvent: 1 },
    ],
    workspace: {
      manageAudienceIds: ["aud_1", "aud_2", "aud_4"],
      manageCountries: ["US", "UK"],
      manageApps: ["app_mai", "app_evt"],
    },
  };
  return { useKeys: () => ({ keys }) };
});

function makeRequest(partial: Partial<ClarificationRequest> = {}): ClarificationRequest {
  return {
    request_id: "req_test",
    question: "Pick one",
    severity: "soft",
    options: [
      { id: "a", label: "Alpha" },
      { id: "b", label: "Beta" },
    ],
    ...partial,
  };
}

describe("ChoiceWidget", () => {
  it("single-select chips renders one button per option; picking + Confirm submits 1 choice_id", () => {
    const onConfirm = vi.fn();
    render(<ChoiceWidget request={makeRequest()} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("button", { name: "Alpha" }));
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      "Alpha",
      { kind: "choice", choice_ids: ["a"] },
    );
  });

  it("switches to dropdown when options > 6", () => {
    const options = Array.from({ length: 8 }, (_, i) => ({ id: `o${i}`, label: `Opt ${i}` }));
    render(<ChoiceWidget request={makeRequest({ options })} onConfirm={vi.fn()} />);
    expect(screen.getByRole("combobox")).toBeInTheDocument();
    // No chip buttons.
    expect(screen.queryByRole("button", { name: "Opt 0" })).not.toBeInTheDocument();
  });

  it("multi-select: checkboxes render; picking 2 + Confirm submits both choice_ids", () => {
    const onConfirm = vi.fn();
    render(
      <ChoiceWidget
        request={makeRequest({ multiple: true })}
        onConfirm={onConfirm}
      />,
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "Alpha" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Beta" }));
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      "Alpha · Beta",
      { kind: "choice", choice_ids: ["a", "b"] },
    );
  });

  it("allow_custom shows a 'Khác' text input; submitting with only custom text works", () => {
    const onConfirm = vi.fn();
    render(
      <ChoiceWidget
        request={makeRequest({ allow_custom: true })}
        onConfirm={onConfirm}
      />,
    );
    fireEvent.change(screen.getByPlaceholderText(/khác/i), {
      target: { value: "Ý khác" },
    });
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      "Ý khác",
      { kind: "choice", choice_ids: [], custom: "Ý khác" },
    );
  });

  it("default option pre-selects on mount", () => {
    const req = makeRequest({
      options: [
        { id: "a", label: "Alpha", default: true },
        { id: "b", label: "Beta" },
      ],
    });
    render(<ChoiceWidget request={req} onConfirm={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Alpha" })).toHaveAttribute("aria-pressed", "true");
  });

  it("Confirm disabled when nothing selected and no custom text", () => {
    render(<ChoiceWidget request={makeRequest({ allow_custom: true })} onConfirm={vi.fn()} />);
    expect(screen.getByRole("button", { name: /xác nhận/i })).toBeDisabled();
  });

  it("options_source='audiences' reads from keys + filters by manageAudienceIds", () => {
    render(
      <ChoiceWidget
        request={makeRequest({ options: undefined, options_source: "audiences", multiple: true })}
        onConfirm={vi.fn()}
      />,
    );
    // manageAudienceIds = [aud_1, aud_2, aud_4]; aud_3 is filtered out.
    expect(screen.getByRole("checkbox", { name: "Lookalike 1% US/UK" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Lookalike 5% US/UK" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "VN targeting" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Custom CRM" })).not.toBeInTheDocument();
  });

  it("options_source='countries' reads from keys + filters by manageCountries", () => {
    render(
      <ChoiceWidget
        request={makeRequest({ options: undefined, options_source: "countries", multiple: true })}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.getByRole("checkbox", { name: "United States" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "United Kingdom" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Brazil" })).not.toBeInTheDocument();
  });

  it("options_source='platforms' renders hardcoded iOS/Android/Both", () => {
    render(
      <ChoiceWidget
        request={makeRequest({ options: undefined, options_source: "platforms" })}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "iOS" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Android" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /cả hai/i })).toBeInTheDocument();
  });

  it("filter_by.country_codes hides audiences whose targeting doesn't match", () => {
    render(
      <ChoiceWidget
        request={makeRequest({
          options: undefined,
          options_source: "audiences",
          multiple: true,
          context: { filter_by: { country_codes: ["US", "UK"] } },
        })}
        onConfirm={vi.fn()}
      />,
    );
    // US/UK targeted audiences remain picked-able.
    expect(screen.getByRole("checkbox", { name: "Lookalike 1% US/UK" })).not.toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Lookalike 5% US/UK" })).not.toBeDisabled();
    // VN-only audience is filtered out entirely — no disabled row, no red reason.
    expect(screen.queryByRole("checkbox", { name: "VN targeting" })).not.toBeInTheDocument();
    expect(screen.queryByText(/no matching countries/i)).not.toBeInTheDocument();
  });

  it("filter_by absent → all active audiences visible (no cross-field filter applied)", () => {
    render(
      <ChoiceWidget
        request={makeRequest({
          options: undefined,
          options_source: "audiences",
          multiple: true,
        })}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.getByRole("checkbox", { name: "VN targeting" })).not.toBeDisabled();
  });

  it("BE-supplied disabled option is rendered disabled with its reason", () => {
    render(
      <ChoiceWidget
        request={makeRequest({
          options: [
            { id: "a", label: "Alpha" },
            { id: "b", label: "Beta", disabled: true, disabled_reason: "Locked by BE" },
          ],
        })}
        onConfirm={vi.fn()}
      />,
    );
    const beta = screen.getByRole("button", { name: /beta/i });
    expect(beta).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText(/locked by be/i)).toBeInTheDocument();
  });

  it("options_source='apps' reads keys.apps + filters by manageApps", () => {
    render(
      <ChoiceWidget
        request={makeRequest({ options: undefined, options_source: "apps" })}
        onConfirm={vi.fn()}
      />,
    );
    // Workspace manages app_mai + app_evt only — app_other_ws is hidden.
    expect(screen.getByRole("button", { name: /install-only app/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /event-tracked app/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /other workspace app/i })).not.toBeInTheDocument();
  });

  it("filter_by.optimization_goal=APP_INSTALLS → shows all workspace apps (no event gating)", () => {
    render(
      <ChoiceWidget
        request={makeRequest({
          options: undefined,
          options_source: "apps",
          context: { filter_by: { optimization_goal: "APP_INSTALLS" } },
        })}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /install-only app/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /event-tracked app/i })).toBeInTheDocument();
  });

  it("filter_by.optimization_goal=OUTCOME_APP_PROMOTION → hides apps with haveEvent=0", () => {
    render(
      <ChoiceWidget
        request={makeRequest({
          options: undefined,
          options_source: "apps",
          context: { filter_by: { optimization_goal: "OUTCOME_APP_PROMOTION" } },
        })}
        onConfirm={vi.fn()}
      />,
    );
    // Install-only app gets filtered out; event-tracked stays.
    expect(screen.queryByRole("button", { name: /install-only app/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /event-tracked app/i })).toBeInTheDocument();
  });

  it("optimization_goal key omitted → no event gating applied (BE 'not confirmed yet' convention)", () => {
    render(
      <ChoiceWidget
        request={makeRequest({
          options: undefined,
          options_source: "apps",
          context: { filter_by: {} },
        })}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /install-only app/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /event-tracked app/i })).toBeInTheDocument();
  });

  it("legacy inline options for apps still render (catalog-unavailable fallback)", () => {
    render(
      <ChoiceWidget
        request={makeRequest({
          // No options_source → take inline options path; back-compat with
          // agents that still send the list inline instead of using the catalog.
          options: [
            { id: "app_legacy_1", label: "Legacy App 1" },
            { id: "app_legacy_2", label: "Legacy App 2" },
          ],
        })}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /legacy app 1/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /legacy app 2/i })).toBeInTheDocument();
  });
});
