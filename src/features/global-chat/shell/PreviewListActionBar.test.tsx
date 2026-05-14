import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PreviewListActionBar } from "./PreviewListActionBar";
import type { CampaignListRow } from "../global-chat-contract";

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

    expect(onAction).toHaveBeenCalledWith("use_as_target", ["cmp_target_1"]);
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

  it("renders Campaign Manage link with helper-built URL when single row + full context", () => {
    render(
      <PreviewListActionBar
        selectedRows={[rowWithCode]}
        onAction={vi.fn()}
        onClear={vi.fn()}
        workspaceCode="WS_A"
        adAccountId="ACT_A1"
      />,
    );

    const link = screen.getByRole("link", { name: /Mở trong Campaign Manage/i });
    const href = link.getAttribute("href") ?? "";
    expect(href).toContain("/fb/campaign-manage");
    expect(href).toContain("campaignCode=cmp_001");
    expect(href).toContain("workspaceCode=WS_A");
    expect(href).toContain("adAccountId=ACT_A1");
    expect(href).not.toContain("action=");
  });

  it("omits Campaign Manage link when campaign_code missing", () => {
    render(
      <PreviewListActionBar
        selectedRows={[{ ...rowWithCode, campaign_code: undefined }]}
        onAction={vi.fn()}
        onClear={vi.fn()}
        workspaceCode="WS_A"
        adAccountId="ACT_A1"
      />,
    );

    expect(screen.queryByRole("link", { name: /Mở trong Campaign Manage/i })).not.toBeInTheDocument();
  });

  it("omits Campaign Manage link when workspaceCode missing", () => {
    render(
      <PreviewListActionBar
        selectedRows={[rowWithCode]}
        onAction={vi.fn()}
        onClear={vi.fn()}
        adAccountId="ACT_A1"
      />,
    );

    expect(screen.queryByRole("link", { name: /Mở trong Campaign Manage/i })).not.toBeInTheDocument();
  });

  it("omits Campaign Manage link when adAccountId missing", () => {
    render(
      <PreviewListActionBar
        selectedRows={[rowWithCode]}
        onAction={vi.fn()}
        onClear={vi.fn()}
        workspaceCode="WS_A"
      />,
    );

    expect(screen.queryByRole("link", { name: /Mở trong Campaign Manage/i })).not.toBeInTheDocument();
  });

  it("renders bulk Pause without Campaign Manage link in multi-select", () => {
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
});
