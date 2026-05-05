import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { EditComposerForm } from "./EditComposerForm";
import { mapRedirectToEditSeed } from "./edit-composer-state";
import type { ComposerRedirect } from "../global-chat-contract";

const buildSeed = () => {
  const redirect: ComposerRedirect = {
    reason: "edit reason",
    intent_summary: "Edit campaign cacheta_br BR",
    mode: "EDIT",
    campaign_ref: { campaign_code: "campaign_aaa", campaign_platform_id: "1202" },
    prefilled: {
      current_state: {
        campaign_id: "1202",
        campaign_name: "OLD NAME",
        status: "ACTIVE",
        total_daily_budget: 5000,
        objective: "OUTCOME_APP_PROMOTION",
        adsets: [
          { adset_id: "adset_1", adset_name: "Adset 1", status: "ACTIVE", daily_budget: 2000, optimization_goal: "APP_INSTALLS", saved_audience_id: "aud_1" },
          { adset_id: "adset_2", adset_name: "Adset 2", status: "PAUSED", daily_budget: 3000, optimization_goal: "APP_INSTALLS", saved_audience_id: null },
        ],
        ads: [
          { ad_id: "ad_1", adset_id: "adset_1", ad_name: "Ad one", status: "ACTIVE", creative_ref: { code: "asset_old" }, text_payload: null },
        ],
      },
    },
  };
  return mapRedirectToEditSeed(redirect)!;
};

const audiences = [
  { id: "aud_1", name: "Buraco Trinh audience" },
  { id: "aud_2", name: "Buraco lookalike" },
];

describe("EditComposerForm", () => {
  it("renders campaign + adsets + ads with seed values", () => {
    const seed = buildSeed();
    render(
      <EditComposerForm seed={seed} audiences={audiences} onSubmit={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(screen.getByLabelText(/campaign name/i)).toHaveValue("OLD NAME");
    expect(screen.getByLabelText(/campaign daily budget/i)).toHaveValue(50);
    expect(screen.getByText("Adset 1")).toBeInTheDocument();
    expect(screen.getByText("Ad one")).toBeInTheDocument();
  });

  it("disables Submit when no diff", () => {
    const seed = buildSeed();
    render(
      <EditComposerForm seed={seed} audiences={audiences} onSubmit={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: /submit edit$/i })).toBeDisabled();
  });

  it("enables Submit + counts changes when user edits a field", () => {
    const seed = buildSeed();
    render(
      <EditComposerForm seed={seed} audiences={audiences} onSubmit={vi.fn()} onCancel={vi.fn()} />,
    );
    const nameInput = screen.getByLabelText(/campaign name/i);
    fireEvent.change(nameInput, { target: { value: "NEW NAME" } });
    expect(screen.getByRole("button", { name: /submit edit \(1 change\)/i })).toBeEnabled();
  });

  it("shows 'was: <old>' hint when a field differs from original", () => {
    const seed = buildSeed();
    render(
      <EditComposerForm seed={seed} audiences={audiences} onSubmit={vi.fn()} onCancel={vi.fn()} />,
    );
    fireEvent.change(screen.getByLabelText(/campaign daily budget/i), { target: { value: "75" } });
    expect(screen.getByText(/was:/i)).toBeInTheDocument();
    expect(screen.getByText("$50")).toBeInTheDocument();
  });

  it("submits diff payload with campaign_ref + only changed fields", () => {
    const seed = buildSeed();
    const onSubmit = vi.fn();
    render(
      <EditComposerForm seed={seed} audiences={audiences} onSubmit={onSubmit} onCancel={vi.fn()} />,
    );
    fireEvent.change(screen.getByLabelText(/campaign daily budget/i), { target: { value: "75" } });
    fireEvent.click(screen.getByRole("button", { name: /submit edit \(1 change\)/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toEqual({
      campaign_ref: { campaign_code: "campaign_aaa", campaign_platform_id: "1202" },
      patch: { daily_budget: 7500 },
    });
  });

  it("renders error banner when errorMessage prop is set", () => {
    const seed = buildSeed();
    render(
      <EditComposerForm
        seed={seed}
        audiences={audiences}
        errorMessage="session_not_found"
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByText(/session_not_found/i)).toBeInTheDocument();
  });
});
