import { fireEvent, render, screen } from "@testing-library/react";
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

  it("loads the target campaign with correct parameters", async () => {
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
      limit: 1,
      include_ids: ["camp_1"],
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

  it("submits the target campaign with custom copy count", async () => {
    getListCampaigns.mockResolvedValueOnce({
      campaigns: [
        { campaignPlatformId: "camp_1", campaignName: "Target One", optimizationGoal: "APP_INSTALLS", dailyBudget: 0, totalAdsets: 1 },
      ],
    });
    const { onSubmitIntent } = renderWizard();

    fireEvent.change(screen.getByLabelText(/number of copies/i), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: /^duplicate$/i }));

    const payload = JSON.parse(onSubmitIntent.mock.calls[0][0].slice(onSubmitIntent.mock.calls[0][0].indexOf("{")));
    expect(payload.target_campaign_ids).toEqual(["camp_1"]);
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

  it("loads targetCampaignId when provided", async () => {
    getListCampaigns.mockResolvedValueOnce({
      campaigns: [
        { campaignPlatformId: "camp_2", campaignName: "Target Two", optimizationGoal: "APP_INSTALLS", dailyBudget: 0, totalAdsets: 1 },
      ],
    });
    const { onSubmitIntent } = renderWizard({ targetCampaignId: "camp_2" });

    expect(getListCampaigns).toHaveBeenCalledWith(expect.objectContaining({
      include_ids: ["camp_2"],
    }));

    await screen.findByText("Target Two");
    expect(screen.getByText("Target Two")).toBeInTheDocument();

    const duplicateButton = screen.getByRole("button", { name: /^duplicate$/i });
    expect(duplicateButton).not.toBeDisabled();

    fireEvent.click(duplicateButton);

    expect(onSubmitIntent).toHaveBeenCalledTimes(1);
    const payload = JSON.parse(onSubmitIntent.mock.calls[0][0].slice(onSubmitIntent.mock.calls[0][0].indexOf("{")));
    expect(payload.target_campaign_ids).toEqual(["camp_2"]);
  });
});
