import { render, screen } from "@testing-library/react";
import type React from "react";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import { GlobalChatProvider, useGlobalChat } from "../GlobalChatContext";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";
import { ChatPreviewPane } from "./ChatPreviewPane";

const getListCampaigns = vi.fn();

vi.mock("@/lib/hooks/use-api-campaign", () => ({
  useApiCampaign: () => ({
    getListCampaigns,
    isLoading: false,
    isError: false,
  }),
}));

function bundle(overrides: Partial<CampaignManagePreviewPayload> = {}): CampaignManagePreviewPayload {
  return {
    type: "campaign_manage",
    previewId: "cmpm_1",
    artifact_kind: "edit_preview",
    preview_state: "locked",
    riskSummary: {
      kind: "risk_summary",
      preview_id: "cmpm_1",
      auto_run_eligible: true,
      blocked_reasons: [],
      warnings: [],
      drift_status: "clean",
      threshold_profile: "conservative",
      totals: { campaigns: 1, adsets: 1, ads: 1 },
    },
    queueResult: {
      kind: "queue_result",
      preview_id: "cmpm_1",
      queue_group_id: 42,
      stats: {},
      approval_state: "auto",
    },
    ...overrides,
  };
}

function StashListForBanner() {
  const { setActiveListId, upsertPreviewArtifact } = useGlobalChat();
  useEffect(() => {
    upsertPreviewArtifact("list_1", {
      type: "campaign_manage",
      previewId: "list_1",
      artifact_kind: "list_preview",
      list_rows: [{ id: "cmp_1", name: "Campaign 1", status: "ACTIVE" }],
    });
    setActiveListId("list_1");
  }, [setActiveListId, upsertPreviewArtifact]);
  return null;
}

function renderPane(
  overrides: Partial<React.ComponentProps<typeof ChatPreviewPane>> = {},
  options: { stashList?: boolean } = {},
) {
  return render(
    <GlobalChatProvider>
      {options.stashList ? <StashListForBanner /> : null}
      <ChatPreviewPane
        bundle={bundle()}
        isConfirming={false}
        queueGroupId={42}
        composerOpen={false}
        composerSubmitting={false}
        games={[]}
        countries={[]}
        apps={[]}
        pages={[]}
        audiences={[]}
        onComposerSubmit={vi.fn()}
        onComposerClose={vi.fn()}
        onConfirm={vi.fn()}
        onRebuild={vi.fn()}
        onDiscard={vi.fn()}
        {...overrides}
      />
    </GlobalChatProvider>,
  );
}

describe("ChatPreviewPane", () => {
  it("renders published card without publish footer actions", () => {
    renderPane();

    expect(screen.getByText(/Campaign đã submit/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /publish/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /rebuild/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /discard/i })).not.toBeInTheDocument();
  });

  it("does not show back-to-list banner over a published preview", () => {
    renderPane({}, { stashList: true });

    expect(screen.getByText(/Campaign đã submit/i)).toBeInTheDocument();
    expect(screen.queryByText(/Đang edit từ list/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Quay lại danh sách/i })).not.toBeInTheDocument();
  });

  it("routes open_duplicate_adset_wizard ui_action to the mini wizard without publish footer", async () => {
    getListCampaigns.mockResolvedValueOnce({ campaigns: [] });
    renderPane({
      queueGroupId: undefined,
      onSendChatMessage: vi.fn(),
      bundle: bundle({
        artifact_kind: undefined,
        preview_state: "proposed",
        queueResult: undefined,
        ui_action: {
          type: "open_duplicate_adset_wizard",
          source: {
            source_adset_id: "adset_1",
            source_campaign_id: "camp_1",
            name: "Adset One",
          },
          campaign_query: {
            workspace_code: "ws_1",
            ad_account_id: "act_1",
          },
        },
      }),
    });

    expect(await screen.findByRole("dialog", { name: /duplicate your adset/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /publish/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /rebuild/i })).not.toBeInTheDocument();
  });
});
