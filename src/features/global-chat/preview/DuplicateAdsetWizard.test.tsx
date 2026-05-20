import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DuplicateAdsetWizard } from "./DuplicateAdsetWizard";

const getListCampaigns = vi.fn();

vi.mock("@/lib/hooks/use-api-campaign", () => ({
  useApiCampaign: () => ({
    getListCampaigns,
    isLoading: false,
    isError: false,
  }),
}));

const source = {
  index: 0,
  source_adset_id: "adset_1",
  source_campaign_id: "camp_1",
  name: "Adset One",
  daily_budget: 25,
  status: true,
};

function renderWizard(overrides = {}) {
  const onSubmitIntent = vi.fn();
  render(
    <DuplicateAdsetWizard
      open={true}
      onOpenChange={vi.fn()}
      source={source}
      workspaceCode="ws"
      adAccountId="act_1"
      onSubmitIntent={onSubmitIntent}
      {...overrides}
    />,
  );
  return { onSubmitIntent };
}

describe("DuplicateAdsetWizard", () => {
  beforeEach(() => {
    getListCampaigns.mockReset();
  });

  it("submits original campaign as the target by default", async () => {
    getListCampaigns.mockResolvedValueOnce({ campaigns: [] });
    const { onSubmitIntent } = renderWizard();

    fireEvent.click(screen.getByRole("button", { name: /^duplicate$/i }));

    expect(onSubmitIntent).toHaveBeenCalledTimes(1);
    const payload = JSON.parse(onSubmitIntent.mock.calls[0][0].slice(onSubmitIntent.mock.calls[0][0].indexOf("{")));
    expect(payload.target_campaign_ids).toEqual(["camp_1"]);
    expect(payload.include_ads).toBe(true);
    expect(payload.number_of_copies).toBe(1);
  });

  it("loads existing campaigns with legacy source filters when available", async () => {
    getListCampaigns.mockResolvedValueOnce({ campaigns: [] });
    renderWizard({
      campaignQuery: {
        platform: "IOS",
        gameId: "479",
        budgetStrategy: "campaign",
      },
    });

    expect(getListCampaigns).toHaveBeenCalledWith(expect.objectContaining({
      workspaceCode: "ws",
      adAccountId: "act_1",
      platform: "IOS",
      gameId: "479",
      budgetStrategy: "campaign",
      limit: 10000,
    }));
  });

  it("does not reload campaigns when campaignQuery object identity changes but values stay the same", async () => {
    getListCampaigns.mockResolvedValue({ campaigns: [] });
    const { rerender } = render(
      <DuplicateAdsetWizard
        open={true}
        onOpenChange={vi.fn()}
        source={source}
        workspaceCode="ws"
        adAccountId="act_1"
        campaignQuery={{ platform: "AND", gameId: "103", budgetStrategy: "adset" }}
        onSubmitIntent={vi.fn()}
      />,
    );

    rerender(
      <DuplicateAdsetWizard
        open={true}
        onOpenChange={vi.fn()}
        source={source}
        workspaceCode="ws"
        adAccountId="act_1"
        campaignQuery={{ platform: "AND", gameId: "103", budgetStrategy: "adset" }}
        onSubmitIntent={vi.fn()}
      />,
    );

    expect(getListCampaigns).toHaveBeenCalledTimes(1);
  });

  it("requires at least one existing campaign in existing mode", async () => {
    getListCampaigns.mockResolvedValueOnce({ campaigns: [] });
    renderWizard();

    fireEvent.click(screen.getByLabelText(/existing campaigns/i));

    expect(screen.getByRole("button", { name: /^duplicate$/i })).toBeDisabled();
  });

  it("submits multiple existing campaigns and copy count", async () => {
    getListCampaigns.mockResolvedValueOnce({
      campaigns: [
        { campaignPlatformId: "camp_2", campaignName: "Target Two", optimizationGoal: "APP_INSTALLS", dailyBudget: 0, totalAdsets: 1 },
        { campaignPlatformId: "camp_3", campaignName: "Target Three", optimizationGoal: "APP_INSTALLS", dailyBudget: 0, totalAdsets: 1 },
      ],
    });
    const { onSubmitIntent } = renderWizard();

    fireEvent.click(screen.getByLabelText(/existing campaigns/i));
    await screen.findByRole("checkbox", { name: /target two/i });
    fireEvent.click(screen.getByRole("checkbox", { name: /target two/i }));
    fireEvent.click(screen.getByRole("checkbox", { name: /target three/i }));
    fireEvent.change(screen.getByLabelText(/number of copies/i), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: /^duplicate$/i }));

    const payload = JSON.parse(onSubmitIntent.mock.calls[0][0].slice(onSubmitIntent.mock.calls[0][0].indexOf("{")));
    expect(payload.target_campaign_ids).toEqual(["camp_2", "camp_3"]);
    expect(payload.number_of_copies).toBe(2);
    expect(payload.new_name_strategy).toBe("legacy_copy_suffix");
  });

  it("clamps copies to 10 before submit", async () => {
    getListCampaigns.mockResolvedValueOnce({ campaigns: [] });
    const { onSubmitIntent } = renderWizard();

    fireEvent.change(screen.getByLabelText(/number of copies/i), { target: { value: "99" } });
    fireEvent.click(screen.getByRole("button", { name: /^duplicate$/i }));

    const payload = JSON.parse(onSubmitIntent.mock.calls[0][0].slice(onSubmitIntent.mock.calls[0][0].indexOf("{")));
    expect(payload.number_of_copies).toBe(10);
  });

  it("shows no campaign when search removes all candidates", async () => {
    getListCampaigns.mockResolvedValueOnce({
      campaigns: [
        { campaignPlatformId: "camp_2", campaignName: "Target Two", optimizationGoal: "APP_INSTALLS", dailyBudget: 0, totalAdsets: 1 },
      ],
    });
    renderWizard();

    fireEvent.click(screen.getByLabelText(/existing campaigns/i));
    await screen.findByRole("checkbox", { name: /target two/i });
    fireEvent.change(screen.getByPlaceholderText(/search campaigns/i), { target: { value: "zzz" } });

    await waitFor(() => {
      expect(screen.getByText(/no campaign found/i)).toBeInTheDocument();
    });
  });

  it("pre-selects existing campaign when targetCampaignId is provided", async () => {
    getListCampaigns.mockResolvedValueOnce({
      campaigns: [
        { campaignPlatformId: "camp_2", campaignName: "Target Two", optimizationGoal: "APP_INSTALLS", dailyBudget: 0, totalAdsets: 1 },
      ],
    });
    const { onSubmitIntent } = renderWizard({ targetCampaignId: "camp_2" });

    expect(getListCampaigns).toHaveBeenCalledWith(expect.objectContaining({
      include_ids: ["camp_2"],
    }));

    await screen.findByRole("checkbox", { name: /target two/i });
    expect(screen.getByRole("checkbox", { name: /target two/i })).toBeChecked();

    const duplicateButton = screen.getByRole("button", { name: /^duplicate$/i });
    expect(duplicateButton).not.toBeDisabled();

    fireEvent.click(duplicateButton);

    expect(onSubmitIntent).toHaveBeenCalledTimes(1);
    const payload = JSON.parse(onSubmitIntent.mock.calls[0][0].slice(onSubmitIntent.mock.calls[0][0].indexOf("{")));
    expect(payload.target_campaign_ids).toEqual(["camp_2"]);
  });
});
