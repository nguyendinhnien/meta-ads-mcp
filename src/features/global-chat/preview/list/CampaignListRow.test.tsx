import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CampaignListRow } from "./CampaignListRow";

const toastMock = vi.hoisted(() => vi.fn());
const writeTextMock = vi.hoisted(() => vi.fn());

// Radix DropdownMenu uses pointer events + portals — not reliable in jsdom
// without user-event. Mock to keep content always visible so we can test
// CampaignListRow logic (URL computation, conditional rendering) directly.
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => (
    <div role="menuitem" onClick={onClick}>{children}</div>
  ),
  DropdownMenuSeparator: () => <hr />,
}));

vi.mock("sonner", () => ({
  toast: toastMock,
}));

const baseRow = {
  id: "cmp_001",
  campaign_code: "campaign_001",
  name: "Zombie Defense VN",
  status: "ACTIVE" as const,
};

beforeEach(() => {
  toastMock.mockReset();
  writeTextMock.mockReset();
  writeTextMock.mockResolvedValue(undefined);
  Object.defineProperty(window.navigator, "clipboard", {
    configurable: true,
    value: { writeText: writeTextMock },
  });
});

describe("CampaignListRow — deeplinks", () => {
  it("shows campaign_id with header deeplink and keeps campaign name as subtitle", () => {
    render(
      <CampaignListRow
        row={{
          ...baseRow,
          id: "120236646734630705",
          campaign_code: "campaign_sbxt54cikbq5yzkmw1gftux3t",
          name: "A|116||AND|IN|479|xxx|2025-04-11||BR||honv1 #4",
        }}
        isSelected={false}
        onSelect={() => {}}
        onAction={() => {}}
        workspaceCode="WS1"
        adAccountId="ACT_123"
        gameNameById={new Map([["479", "Cacheta BR"]])}
      />,
    );
    const campaignId = screen.getByText("120236646734630705");
    const gameBadge = screen.getByText("Cacheta BR");
    expect(campaignId).toBeInTheDocument();
    expect(campaignId).toHaveClass("whitespace-nowrap");
    expect(campaignId).not.toHaveClass("truncate");
    expect(gameBadge).toBeInTheDocument();
    expect(campaignId.compareDocumentPosition(gameBadge) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText("A|116||AND|IN|479|xxx|2025-04-11||BR||honv1 #4")).toBeInTheDocument();
    const headerLink = screen.getByRole("link", { name: /open campaign in legacy ui/i });
    expect(headerLink).toHaveAttribute("href", expect.stringContaining("campaignCode=campaign_sbxt54cikbq5yzkmw1gftux3t"));
    expect(headerLink).toHaveAttribute("href", expect.stringContaining("action=edit"));
  });

  it("renders ExternalLink for edit when workspaceCode + adAccountId provided", () => {
    render(
      <CampaignListRow
        row={baseRow}
        isSelected={false}
        onSelect={() => {}}
        onAction={() => {}}
        workspaceCode="WS1"
        adAccountId="ACT_123"
      />,
    );
    const link = screen.getByRole("link", { name: /open edit in legacy ui/i });
    expect(link).toHaveAttribute("href", expect.stringContaining("action=edit"));
    expect(link).toHaveAttribute("href", expect.stringContaining("campaignCode=campaign_001"));
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders ExternalLink for duplicate with action=copy", () => {
    render(
      <CampaignListRow
        row={baseRow}
        isSelected={false}
        onSelect={() => {}}
        onAction={() => {}}
        workspaceCode="WS1"
        adAccountId="ACT_123"
      />,
    );
    const link = screen.getByRole("link", { name: /open duplicate in legacy ui/i });
    expect(link).toHaveAttribute("href", expect.stringContaining("action=copy"));
    expect(link).toHaveAttribute("href", expect.stringContaining("campaignCode=campaign_001"));
  });

  it("hides ExternalLinks when campaign_code is missing", () => {
    render(
      <CampaignListRow
        row={{ id: baseRow.id, name: baseRow.name, status: baseRow.status }}
        isSelected={false}
        onSelect={() => {}}
        onAction={() => {}}
        workspaceCode="WS1"
        adAccountId="ACT_123"
      />,
    );
    expect(screen.queryByRole("link", { name: /open edit in legacy ui/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /open duplicate in legacy ui/i })).not.toBeInTheDocument();
  });

  it("hides ExternalLinks when workspaceCode is missing", () => {
    render(
      <CampaignListRow
        row={baseRow}
        isSelected={false}
        onSelect={() => {}}
        onAction={() => {}}
        adAccountId="ACT_123"
      />,
    );
    expect(screen.queryByRole("link", { name: /open edit in legacy ui/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /open duplicate in legacy ui/i })).not.toBeInTheDocument();
  });

  it("hides ExternalLinks when adAccountId is missing", () => {
    render(
      <CampaignListRow
        row={baseRow}
        isSelected={false}
        onSelect={() => {}}
        onAction={() => {}}
        workspaceCode="WS1"
      />,
    );
    expect(screen.queryByRole("link", { name: /open edit in legacy ui/i })).not.toBeInTheDocument();
  });

  it("clicking ExternalLink does not trigger onAction", () => {
    const onAction = vi.fn();
    render(
      <CampaignListRow
        row={baseRow}
        isSelected={false}
        onSelect={() => {}}
        onAction={onAction}
        workspaceCode="WS1"
        adAccountId="ACT_123"
      />,
    );
    const link = screen.getByRole("link", { name: /open edit in legacy ui/i });
    fireEvent.click(link);
    expect(onAction).not.toHaveBeenCalled();
    expect(writeTextMock).not.toHaveBeenCalled();
  });

  it("clicking row copies campaign id and shows copied toast", async () => {
    const onSelect = vi.fn();
    render(
      <CampaignListRow
        row={baseRow}
        isSelected={false}
        onSelect={onSelect}
        onAction={() => {}}
      />,
    );

    const rowButton = document.querySelector<HTMLDivElement>('div[role="button"][title="cmp_001"]');
    expect(rowButton).toBeTruthy();
    fireEvent.click(rowButton!);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(writeTextMock).toHaveBeenCalledWith("cmp_001");
    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith("Copied", expect.objectContaining({ duration: 1200 }));
    });
  });
});

describe("CampaignListRow — budget formatting", () => {
  it("renders daily_budget.amount in cents as dollars", () => {
    render(
      <CampaignListRow
        row={{
          ...baseRow,
          daily_budget: { amount: 5400, currency: "USD" },
        }}
        isSelected={false}
        onSelect={() => {}}
        onAction={() => {}}
      />,
    );
    expect(screen.getByText("$54/d")).toBeInTheDocument();
  });

  it("renders compact inline 7d insight preview on unselected rows", () => {
    render(
      <CampaignListRow
        row={{
          ...baseRow,
          objective: "OUTCOME_APP_PROMOTION",
          insights: {
            date_from: "2026-05-01",
            date_to: "2026-05-07",
            spend: 123.45,
            installs: 99,
            cpi: 1.25,
            ctr: 3.4,
            currency: "USD",
          },
        }}
        isSelected={false}
        onSelect={() => {}}
        onAction={() => {}}
      />,
    );

    expect(screen.getByText("7d")).toBeInTheDocument();
    expect(screen.getByText("$123.45 spend")).toBeInTheDocument();
    expect(screen.getByText("$1.25 CPI")).toBeInTheDocument();
    expect(screen.queryByText("99 inst")).not.toBeInTheDocument();
    expect(screen.queryByText("3.4% CTR")).not.toBeInTheDocument();
    expect(screen.queryByText("App installs")).not.toBeInTheDocument();
  });

  it("expands secondary metrics when row is selected", () => {
    render(
      <CampaignListRow
        row={{
          ...baseRow,
          insights: {
            date_from: "2026-05-01",
            date_to: "2026-05-07",
            spend: 123.45,
            installs: 99,
            cpi: 1.25,
            ctr: 3.4,
            currency: "USD",
          },
        }}
        isSelected
        onSelect={() => {}}
        onAction={() => {}}
      />,
    );

    expect(screen.getByText("99 inst")).toBeInTheDocument();
    expect(screen.getByText("3.4% CTR")).toBeInTheDocument();
  });
});
