import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CampaignListRow } from "./CampaignListRow";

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

const baseRow = {
  id: "cmp_001",
  name: "Zombie Defense VN",
  status: "ACTIVE" as const,
};

describe("CampaignListRow — deeplinks", () => {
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
    expect(link).toHaveAttribute("href", expect.stringContaining("campaignCode=cmp_001"));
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
    expect(link).toHaveAttribute("href", expect.stringContaining("campaignCode=cmp_001"));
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
  });
});
