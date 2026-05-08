import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChatContextBreadcrumb } from "./ChatContextBreadcrumb";

const mockState = {
  keys: { workspace: undefined as any, adAccounts: [] as any[] },
};

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: mockState.keys, setKeys: vi.fn() }),
}));

vi.mock("@/lib/hooks/use-api-workspace", () => ({
  useApiWorkspace: () => ({
    getListWorkspaces: vi.fn().mockResolvedValue({ workspaces: [] }),
  }),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(""),
  usePathname: () => "/chat",
  useRouter: () => ({ push: vi.fn() }),
}));

const ORIGINAL_ENV = process.env.NEXT_PUBLIC_ENVIRONMENT;

beforeEach(() => {
  vi.useFakeTimers();
  mockState.keys = { workspace: undefined, adAccounts: [] };
});

afterEach(() => {
  vi.useRealTimers();
  process.env.NEXT_PUBLIC_ENVIRONMENT = ORIGINAL_ENV;
});

describe("ChatContextBreadcrumb — env chip", () => {
  it("renders 'qc' chip with muted styling for qc env", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "qc";
    render(<ChatContextBreadcrumb />);
    const chip = screen.getByTestId("chat-context-env-chip");
    expect(chip).toHaveTextContent("qc");
    expect(chip.className).toContain("text-muted-foreground");
  });

  it("renders 'prod' chip with primary styling for production env", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "production";
    render(<ChatContextBreadcrumb />);
    const chip = screen.getByTestId("chat-context-env-chip");
    expect(chip).toHaveTextContent("prod");
    expect(chip.className).toContain("text-primary");
  });

  it("renders 'dev' chip for development env", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "development";
    render(<ChatContextBreadcrumb />);
    const chip = screen.getByTestId("chat-context-env-chip");
    expect(chip).toHaveTextContent("dev");
  });

  it("hides env chip when NEXT_PUBLIC_ENVIRONMENT is not set", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "";
    render(<ChatContextBreadcrumb />);
    expect(screen.queryByTestId("chat-context-env-chip")).toBeNull();
  });
});

describe("ChatContextBreadcrumb — fallback states", () => {
  it("shows 'Loading…' when workspace is not yet populated", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "qc";
    render(<ChatContextBreadcrumb />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });
});

describe("ChatContextBreadcrumb — account segment", () => {
  it("shows 'Select account…' when workspace has no ad accounts", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "qc";
    mockState.keys = {
      workspace: {
        workspaceCode: "ws_1",
        name: "Test WS",
        manageAdAccounts: [],
      } as any,
      adAccounts: [],
    };
    render(<ChatContextBreadcrumb />);
    expect(screen.getByText("Select account…")).toBeInTheDocument();
  });

  it("shows account name with platform icon when account is selected", () => {
    process.env.NEXT_PUBLIC_ENVIRONMENT = "qc";
    mockState.keys = {
      workspace: {
        workspaceCode: "ws_1",
        name: "Test WS",
        manageAdAccounts: [
          { id: "act_1", name: "Account One", type: "facebook" },
        ],
      } as any,
      adAccounts: [{ adAccountId: "act_1" } as any],
    };
    render(<ChatContextBreadcrumb />);
    expect(screen.getByText("Account One")).toBeInTheDocument();
  });
});
