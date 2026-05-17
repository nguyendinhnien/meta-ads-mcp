import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PreviewListActionBar } from "./PreviewListActionBar";
import type { CampaignListRow } from "../global-chat-contract";

afterEach(() => {
  cleanup();
});

const activeRow: CampaignListRow = {
  id: "cmp_target_1",
  name: "Target Campaign",
  status: "ACTIVE",
};

const rowWithCode: CampaignListRow = {
  id: "row_1",
  campaign_code: "cmp_001",
  name: "Campaign One",
  status: "ACTIVE",
};

describe("PreviewListActionBar", () => {
  it("lets a single selected campaign become the adset duplicate target", () => {
    const onAction = vi.fn();

    render(
      <PreviewListActionBar
        selectedRows={[activeRow]}
        onAction={onAction}
        onClear={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /use as target/i }));

    expect(onAction).toHaveBeenCalledWith("use_as_target", ["cmp_target_1"], undefined);
  });

  it("does not show target selection for multiple campaigns", () => {
    render(
      <PreviewListActionBar
        selectedRows={[activeRow, { ...activeRow, id: "cmp_target_2" }]}
        onAction={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: /use as target/i })).not.toBeInTheDocument();
  });

  it("keeps single-select footer compact (no Campaign Manage / Duplicate)", () => {
    render(
      <PreviewListActionBar
        selectedRows={[rowWithCode]}
        onAction={vi.fn()}
        onClear={vi.fn()}
        workspaceCode="WS_A"
        adAccountId="ACT_A1"
      />,
    );

    expect(screen.queryByRole("link", { name: /Mở trong Campaign Manage/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /duplicate/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^duplicate$/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /quick edit/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /pause/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /use as target/i })).toBeInTheDocument();
  });

  it("resolves row scope and passes canonical scope to quick edit action", () => {
    const onAction = vi.fn();
    const resolveScope = vi.fn((hint: { workspace_code?: string; ad_account_id?: string }) => {
      if (hint.ad_account_id === "ACT_ONLY") {
        return { workspace_code: "WS_CANON", ad_account_id: "ACT_ONLY" };
      }
      return null;
    });

    render(
      <PreviewListActionBar
        selectedRows={[{
          ...rowWithCode,
          scope: { ad_account_id: "ACT_ONLY" },
        }]}
        onAction={onAction}
        onClear={vi.fn()}
        workspaceCode="WS_FALLBACK"
        adAccountId="ACT_FALLBACK"
        resolveScope={resolveScope}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /quick edit/i }));
    expect(resolveScope).toHaveBeenCalledWith({ ad_account_id: "ACT_ONLY", workspace_code: undefined });
    expect(onAction).toHaveBeenCalledWith(
      "edit",
      ["row_1"],
      { workspace_code: "WS_CANON", ad_account_id: "ACT_ONLY" },
    );
  });

  it("resolves owner_scope when row.scope/source_ref are missing", () => {
    const onAction = vi.fn();
    render(
      <PreviewListActionBar
        selectedRows={[{
          ...rowWithCode,
          owner_scope: { workspace_code: "WS_OWNER", ad_account_id: "ACT_OWNER" },
        } as CampaignListRow]}
        onAction={onAction}
        onClear={vi.fn()}
        workspaceCode="WS_FALLBACK"
        adAccountId="ACT_FALLBACK"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /pause/i }));
    expect(onAction).toHaveBeenCalledWith(
      "pause",
      ["row_1"],
      { workspace_code: "WS_OWNER", ad_account_id: "ACT_OWNER" },
    );
  });

  it("renders bulk Pause without manage/deeplink actions in multi-select", () => {
    render(
      <PreviewListActionBar
        selectedRows={[rowWithCode, { ...rowWithCode, id: "row_2", campaign_code: "cmp_002" }]}
        onAction={vi.fn()}
        onClear={vi.fn()}
        workspaceCode="WS_A"
        adAccountId="ACT_A1"
      />,
    );

    expect(screen.queryByRole("link", { name: /Mở trong Campaign Manage/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pause all/i })).toBeInTheDocument();
  });

  it("passes each row's resolved scope when bulk pausing mixed-scope rows", () => {
    const onAction = vi.fn();
    render(
      <PreviewListActionBar
        selectedRows={[
          {
            ...rowWithCode,
            owner_scope: { workspace_code: "WS_A", ad_account_id: "ACT_A1" },
          } as CampaignListRow,
          {
            ...rowWithCode,
            id: "row_2",
            campaign_code: "cmp_002",
            owner_scope: { workspace_code: "WS_B", ad_account_id: "ACT_B1" },
          } as CampaignListRow,
        ]}
        onAction={onAction}
        onClear={vi.fn()}
        workspaceCode="WS_FALLBACK"
        adAccountId="ACT_FALLBACK"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Pause all/i }));

    expect(onAction).toHaveBeenNthCalledWith(
      1,
      "pause",
      ["row_1"],
      { workspace_code: "WS_A", ad_account_id: "ACT_A1" },
    );
    expect(onAction).toHaveBeenNthCalledWith(
      2,
      "pause",
      ["row_2"],
      { workspace_code: "WS_B", ad_account_id: "ACT_B1" },
    );
  });
});
