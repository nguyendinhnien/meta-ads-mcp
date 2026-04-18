import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ContextBlock } from "./ContextBlock";

const mockSetKeys = vi.fn();
const mockKeys = {
  workspace: {
    workspaceCode: "ws_a",
    name: "Workspace A",
    manageAdAccounts: [
      { id: "act_1", name: "Acc 1", type: "facebook" },
      { id: "act_2", name: "Acc 2", type: "facebook" },
    ],
  },
  workspaces: [
    { workspaceCode: "ws_a", name: "Workspace A" },
    { workspaceCode: "ws_b", name: "Workspace B" },
  ],
};

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: mockKeys, setKeys: mockSetKeys }),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/chat",
}));

describe("ContextBlock", () => {
  beforeEach(() => {
    mockSetKeys.mockClear();
  });

  it("renders workspace + ad account selectors", () => {
    render(<ContextBlock isStreaming={false} />);
    expect(screen.getByText(/Workspace A/)).toBeInTheDocument();
    expect(screen.getByText(/Acc 1/)).toBeInTheDocument();
  });

  it("disables selectors when isStreaming=true", () => {
    render(<ContextBlock isStreaming={true} />);
    const triggers = screen.getAllByRole("combobox");
    triggers.forEach((t) => expect(t).toBeDisabled());
  });

  it("renders 2 combobox triggers", () => {
    render(<ContextBlock isStreaming={false} />);
    const triggers = screen.getAllByRole("combobox");
    expect(triggers).toHaveLength(2);
  });
});
