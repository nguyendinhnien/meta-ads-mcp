import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChatPreviewList } from "./ChatPreviewList";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";

// Same mock rationale as CampaignListRow.test.tsx — keep dropdown content visible.
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => (
    <div role="menuitem" onClick={onClick}>{children}</div>
  ),
  DropdownMenuSeparator: () => <hr />,
}));

const makeBundle = (overrides?: Partial<CampaignManagePreviewPayload>): CampaignManagePreviewPayload => ({
  type: "campaign_manage",
  previewId: "prev_1",
  list_rows: [{ id: "cmp_001", name: "Test Campaign", status: "ACTIVE" }],
  list_total_count: 1,
  list_truncated: false,
  list_has_more: false,
  list_filters_applied: {
    workspace_code: "WS1",
    ad_account_id: "ACT_123",
  },
  ...overrides,
});

describe("ChatPreviewList — deeplink prop passthrough", () => {
  it("passes workspace_code and ad_account_id from bundle to CampaignListRow", () => {
    render(
      <ChatPreviewList
        bundle={makeBundle()}
        selectedIds={new Set()}
        onToggleSelect={() => {}}
        onRowAction={() => {}}
      />,
    );
    expect(screen.getByRole("link", { name: /open edit in legacy ui/i })).toBeInTheDocument();
  });

  it("omits ExternalLinks when list_filters_applied is missing workspace_code", () => {
    render(
      <ChatPreviewList
        bundle={makeBundle({ list_filters_applied: { ad_account_id: "ACT_123" } })}
        selectedIds={new Set()}
        onToggleSelect={() => {}}
        onRowAction={() => {}}
      />,
    );
    expect(screen.queryByRole("link", { name: /open edit in legacy ui/i })).not.toBeInTheDocument();
  });

  it("omits ExternalLinks when list_filters_applied is undefined", () => {
    render(
      <ChatPreviewList
        bundle={makeBundle({ list_filters_applied: undefined })}
        selectedIds={new Set()}
        onToggleSelect={() => {}}
        onRowAction={() => {}}
      />,
    );
    expect(screen.queryByRole("link", { name: /open edit in legacy ui/i })).not.toBeInTheDocument();
  });
});
