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
  list_rows: [{ id: "cmp_001", campaign_code: "campaign_001", name: "Test Campaign", status: "ACTIVE" }],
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

  it("omits ExternalLinks when campaign_code is missing", () => {
    render(
      <ChatPreviewList
        bundle={makeBundle({
          list_rows: [{ id: "cmp_001", name: "Test Campaign", status: "ACTIVE" }],
        })}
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

  it("uses row source_ref scope for deeplinks when bundle filters are missing", () => {
    render(
      <ChatPreviewList
        bundle={makeBundle({
          list_rows: [{
            id: "cmp_001",
            campaign_code: "campaign_001",
            name: "Test Campaign",
            status: "ACTIVE",
            source_ref: {
              workspace_code: "WS_ROW",
              ad_account_id: "ACT_ROW",
            },
          } as NonNullable<CampaignManagePreviewPayload["list_rows"]>[number]],
          list_filters_applied: undefined,
        })}
        selectedIds={new Set()}
        onToggleSelect={() => {}}
        onRowAction={() => {}}
      />,
    );

    expect(screen.getByRole("link", { name: /open edit in legacy ui/i })).toBeInTheDocument();
  });

  it("uses row owner_scope scope for deeplinks when scope/source_ref are missing", () => {
    render(
      <ChatPreviewList
        bundle={makeBundle({
          list_rows: [{
            id: "cmp_001",
            campaign_code: "campaign_001",
            name: "Test Campaign",
            status: "ACTIVE",
            owner_scope: {
              workspace_code: "WS_OWNER",
              ad_account_id: "ACT_OWNER",
            },
          } as NonNullable<CampaignManagePreviewPayload["list_rows"]>[number]],
          list_filters_applied: {
            workspace_code: "WS_FALLBACK",
            ad_account_id: "ACT_FALLBACK",
          },
        })}
        selectedIds={new Set()}
        onToggleSelect={() => {}}
        onRowAction={() => {}}
      />,
    );

    const link = screen.getByRole("link", { name: /open edit in legacy ui/i });
    const href = link.getAttribute("href") ?? "";
    expect(href).toContain("workspaceCode=WS_OWNER");
    expect(href).toContain("adAccountId=ACT_OWNER");
  });

  it("resolves canonical row scope from ad_account_id-only row.scope", () => {
    const resolveScope = vi.fn((hint: { workspace_code?: string; ad_account_id?: string }) => {
      if (hint.ad_account_id === "ACT_ROW") {
        return { workspace_code: "WS_CANON", ad_account_id: "ACT_ROW" };
      }
      return null;
    });

    render(
      <ChatPreviewList
        bundle={makeBundle({
          list_rows: [{
            id: "cmp_001",
            campaign_code: "campaign_001",
            name: "Test Campaign",
            status: "ACTIVE",
            scope: { ad_account_id: "ACT_ROW" },
            source_ref: { workspace_code: "WS_SRC", ad_account_id: "ACT_SRC" },
          } as NonNullable<CampaignManagePreviewPayload["list_rows"]>[number]],
          list_filters_applied: {
            workspace_code: "WS_FALLBACK",
            ad_account_id: "ACT_FALLBACK",
          },
        })}
        selectedIds={new Set()}
        onToggleSelect={() => {}}
        onRowAction={() => {}}
        resolveScope={resolveScope}
      />,
    );

    expect(resolveScope).toHaveBeenCalledWith({ ad_account_id: "ACT_ROW", workspace_code: undefined });
    const link = screen.getByRole("link", { name: /open edit in legacy ui/i });
    const href = link.getAttribute("href") ?? "";
    expect(href).toContain("workspaceCode=WS_CANON");
    expect(href).toContain("adAccountId=ACT_ROW");
  });

  it("sorts rows by ACTIVE first, then budget descending", () => {
    const { container } = render(
      <ChatPreviewList
        bundle={makeBundle({
          list_rows: [
            { id: "cmp_paused_1", name: "Paused 1", status: "PAUSED", daily_budget: { amount: 300, currency: "USD" } },
            { id: "cmp_active_1", name: "Active 1", status: "ACTIVE", daily_budget: { amount: 200, currency: "USD" } },
            { id: "cmp_archived_1", name: "Archived 1", status: "ARCHIVED", daily_budget: { amount: 500, currency: "USD" } },
            { id: "cmp_active_2", name: "Active 2", status: "ACTIVE", daily_budget: { amount: 400, currency: "USD" } },
          ],
        })}
        selectedIds={new Set()}
        onToggleSelect={() => {}}
        onRowAction={() => {}}
      />,
    );

    const rowCards = Array.from(container.querySelectorAll('div[role="button"][title^="cmp_"]'));
    const order = rowCards.map((node) => node.getAttribute("title"));
    expect(order).toEqual([
      "cmp_active_2",
      "cmp_active_1",
      "cmp_archived_1",
      "cmp_paused_1",
    ]);
  });

  it("shows game badge by mapping game_id parsed from campaign_name", () => {
    render(
      <ChatPreviewList
        bundle={makeBundle({
          list_rows: [{
            id: "cmp_001",
            campaign_code: "campaign_001",
            name: "A|116||AND|IN|479|xxx|2025-04-11||BR||honv1 #4",
            status: "ACTIVE",
          }],
        })}
        selectedIds={new Set()}
        onToggleSelect={() => {}}
        onRowAction={() => {}}
        games={[{ id: "479", name: "Cacheta BR" }]}
      />,
    );

    expect(screen.getByText("Cacheta BR")).toBeInTheDocument();
  });
});
