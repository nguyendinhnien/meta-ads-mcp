import { describe, it, expect, vi } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { StepCampaignBasics } from "./StepCampaignBasics";
import { INITIAL_COMPOSER_STATE, type ComposerState } from "../composer-state";

const APPS = [
  { code: "APP_GOOD", name: "Good", platform: "iOS", haveEvent: 1 },
];
const PAGES = [{ code: "PAGE_GOOD", name: "Good Page" }];
const GAMES = [{ id: "129", name: "Cacheta BR" }];
const COUNTRIES = [{ code: "VN", name: "Vietnam" }];

function makeState(overrides: Partial<ComposerState> = {}): ComposerState {
  return { ...INITIAL_COMPOSER_STATE, ...overrides };
}

describe("StepCampaignBasics — prefill mismatch warning", () => {
  it("shows app warning when prefill app_code is not in the visible catalog", () => {
    const dispatch = vi.fn();
    const state = makeState({ platform: "iOS", app_code: "APP_STALE" });
    render(
      <StepCampaignBasics
        state={state}
        dispatch={dispatch}
        games={GAMES}
        countries={COUNTRIES}
        apps={APPS}
        pages={PAGES}
      />,
    );
    expect(
      screen.getByText(/Agent đề xuất app này nhưng workspace của bạn không có quyền truy cập/),
    ).toBeInTheDocument();
    // The clearing dispatch fires on the same effect tick.
    expect(dispatch).toHaveBeenCalledWith({ type: "set_field", field: "app_code", value: "" });
  });

  it("shows page warning when prefill page_code is not in catalog", () => {
    const dispatch = vi.fn();
    const state = makeState({ page_code: "PAGE_STALE" });
    render(
      <StepCampaignBasics
        state={state}
        dispatch={dispatch}
        games={GAMES}
        countries={COUNTRIES}
        apps={APPS}
        pages={PAGES}
      />,
    );
    expect(
      screen.getByText(/Fanpage được agent đề xuất không khả dụng/),
    ).toBeInTheDocument();
    expect(dispatch).toHaveBeenCalledWith({ type: "set_field", field: "page_code", value: "" });
  });

  it("does not warn when prefill matches catalog", () => {
    const dispatch = vi.fn();
    const state = makeState({ platform: "iOS", app_code: "APP_GOOD", page_code: "PAGE_GOOD" });
    render(
      <StepCampaignBasics
        state={state}
        dispatch={dispatch}
        games={GAMES}
        countries={COUNTRIES}
        apps={APPS}
        pages={PAGES}
      />,
    );
    expect(
      screen.queryByText(/Agent đề xuất app này/),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Fanpage được agent đề xuất không khả dụng/),
    ).not.toBeInTheDocument();
  });

  it("clears app warning when state updates to a valid app code", () => {
    const dispatch = vi.fn();
    const staleState = makeState({ platform: "iOS", app_code: "APP_STALE" });
    const { rerender } = render(
      <StepCampaignBasics
        state={staleState}
        dispatch={dispatch}
        games={GAMES}
        countries={COUNTRIES}
        apps={APPS}
        pages={PAGES}
      />,
    );
    expect(
      screen.getByText(/Agent đề xuất app này/),
    ).toBeInTheDocument();
    // User picks a valid app — parent updates state.app_code.
    const validState = makeState({ platform: "iOS", app_code: "APP_GOOD" });
    act(() => {
      rerender(
        <StepCampaignBasics
          state={validState}
          dispatch={dispatch}
          games={GAMES}
          countries={COUNTRIES}
          apps={APPS}
          pages={PAGES}
        />,
      );
    });
    expect(
      screen.queryByText(/Agent đề xuất app này/),
    ).not.toBeInTheDocument();
  });

  it("market popover Done button closes the popover", () => {
    const dispatch = vi.fn();
    const state = makeState();
    render(
      <StepCampaignBasics
        state={state}
        dispatch={dispatch}
        games={GAMES}
        countries={COUNTRIES}
        apps={APPS}
        pages={PAGES}
      />,
    );
    const trigger = screen.getByRole("combobox", { name: /market/i });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const doneBtn = screen.getByRole("button", { name: /^xong/i });
    fireEvent.click(doneBtn);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("clears ad account when workspace changes", () => {
    const dispatch = vi.fn();
    const state = makeState({ workspace_code: "ws_a", ad_account_id: "1001" });
    render(
      <StepCampaignBasics
        state={state}
        dispatch={dispatch}
        games={GAMES}
        countries={COUNTRIES}
        apps={APPS}
        pages={PAGES}
        workspaces={[
          { workspaceCode: "ws_a", name: "Workspace A" },
          { workspaceCode: "ws_b", name: "Workspace B" },
        ]}
        adAccounts={[{ id: "1001", name: "Act 1001" }]}
      />,
    );

    fireEvent.change(screen.getByLabelText(/workspace/i), { target: { value: "ws_b" } });
    expect(dispatch).toHaveBeenCalledWith({ type: "set_field", field: "workspace_code", value: "ws_b" });
    expect(dispatch).toHaveBeenCalledWith({ type: "set_field", field: "ad_account_id", value: "" });
  });

  it("does not warn while the catalog is still empty (loading phase)", () => {
    const dispatch = vi.fn();
    const state = makeState({ platform: "iOS", app_code: "APP_STALE", page_code: "PAGE_STALE" });
    render(
      <StepCampaignBasics
        state={state}
        dispatch={dispatch}
        games={GAMES}
        countries={COUNTRIES}
        apps={[]}
        pages={[]}
      />,
    );
    expect(
      screen.queryByText(/Agent đề xuất app này/),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Fanpage được agent đề xuất không khả dụng/),
    ).not.toBeInTheDocument();
  });

  it("filters invalid countries from market dropdown options", () => {
    const dispatch = vi.fn();
    const state = makeState();
    render(
      <StepCampaignBasics
        state={state}
        dispatch={dispatch}
        games={GAMES}
        countries={[
          { code: "VN", name: "Vietnam" },
          { code: "", name: "Broken" },
          { code: "US", name: "" },
        ]}
        apps={APPS}
        pages={PAGES}
      />,
    );

    fireEvent.click(screen.getByRole("combobox", { name: /market/i }));
    expect(screen.getByText("Vietnam")).toBeInTheDocument();
    expect(screen.queryByText("Broken")).not.toBeInTheDocument();
  });
});
