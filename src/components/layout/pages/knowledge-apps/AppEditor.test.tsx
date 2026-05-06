import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
}));

const createMock = vi.fn();
const updateMock = vi.fn();
const archiveMock = vi.fn();
vi.mock("@/lib/hooks/use-api-app-v2", () => ({
  useApiAppV2: () => ({
    isLoading: false,
    isError: false,
    listApps: vi.fn(),
    getApp: vi.fn(),
    createApp: createMock,
    updateApp: updateMock,
    archiveApp: archiveMock,
    getAppHistory: vi.fn(),
  }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const keysMock: { keys: Record<string, unknown> } = { keys: {} };
vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => keysMock,
}));

import { AppEditor } from "./AppEditor";

const scopedKeys = (
  manageGames: string[] = ["g1", "g2"],
  userManageGames: string[] = ["g1", "g2"],
  isAdmin = false,
) => ({
  games: [
    { appNameID: "g1", appName: "tonk_us", files: [], introduction: "" },
    { appNameID: "g2", appName: "cacheta_br", files: [], introduction: "" },
    { appNameID: "g3", appName: "mahjong_jp", files: [], introduction: "" },
  ],
  workspace: { manageGames },
  userInfo: {
    permission: { admin: isAdmin ? 1 : 0 },
    manageGames: userManageGames,
  },
});

beforeEach(() => {
  pushMock.mockReset();
  createMock.mockReset();
  updateMock.mockReset();
  archiveMock.mockReset();
  keysMock.keys = scopedKeys();
});

describe("AppEditor (mode=create)", () => {
  it("renders Vietnamese form fields + submit button", () => {
    render(<AppEditor mode="create" isAdmin={true} />);
    expect(screen.getByText("Tên app")).toBeInTheDocument();
    expect(screen.getByText("Thị trường mục tiêu")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tạo app" })).toBeInTheDocument();
  });

  it("populates appName dropdown with scoped game slugs only (intersection of workspace + user manageGames)", () => {
    keysMock.keys = scopedKeys(["g1", "g2", "g3"], ["g1", "g2"], false);
    render(<AppEditor mode="create" isAdmin={true} />);
    fireEvent.click(screen.getByRole("combobox", { name: "Tên app" }));
    const listbox = screen.getByRole("listbox");
    expect(within(listbox).getByText("tonk_us")).toBeInTheDocument();
    expect(within(listbox).getByText("cacheta_br")).toBeInTheDocument();
    expect(within(listbox).queryByText("mahjong_jp")).not.toBeInTheDocument();
  });

  it("admin sees the full workspace pool regardless of personal manageGames", () => {
    keysMock.keys = scopedKeys(["g1", "g2", "g3"], [], true);
    render(<AppEditor mode="create" isAdmin={true} />);
    fireEvent.click(screen.getByRole("combobox", { name: "Tên app" }));
    const listbox = screen.getByRole("listbox");
    expect(within(listbox).getByText("tonk_us")).toBeInTheDocument();
    expect(within(listbox).getByText("cacheta_br")).toBeInTheDocument();
    expect(within(listbox).getByText("mahjong_jp")).toBeInTheDocument();
  });

  it("disables appName trigger and shows no-scope helper when user has no scoped games", () => {
    keysMock.keys = scopedKeys(["g1"], ["g999"], false);
    render(<AppEditor mode="create" isAdmin={true} />);
    expect(screen.getByRole("combobox", { name: "Tên app" })).toBeDisabled();
    expect(
      screen.getByText(/Không có game trong scope của bạn/i),
    ).toBeInTheDocument();
  });

  it("submits the chosen game.appName slug as the form value", async () => {
    createMock.mockResolvedValue({ result: "success" });
    render(<AppEditor mode="create" isAdmin={true} />);
    fireEvent.click(screen.getByRole("combobox", { name: "Tên app" }));
    fireEvent.click(screen.getByRole("option", { name: "tonk_us" }));

    // Add a target market so zod min(1) passes
    const marketInput = screen.getByPlaceholderText(/VD: US, TH, VN/i);
    fireEvent.change(marketInput, { target: { value: "US" } });
    fireEvent.keyDown(marketInput, { key: "Enter" });

    fireEvent.click(screen.getByRole("button", { name: "Tạo app" }));

    await waitFor(() => {
      expect(createMock).toHaveBeenCalledWith(
        expect.objectContaining({
          appName: "tonk_us",
          target_markets: ["US"],
        }),
      );
    });
  });

  it("hides submit + archive buttons for non-admin", () => {
    render(<AppEditor mode="create" isAdmin={false} />);
    expect(
      screen.queryByRole("button", { name: "Tạo app" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Lưu trữ app" }),
    ).not.toBeInTheDocument();
  });
});

describe("AppEditor (mode=edit)", () => {
  const sampleApp = {
    id: "a_1",
    appName: "subway_surfers",
    genre: "endless_runner",
    target_markets: ["US", "TH"],
    current_ltv_d30: 1.23,
    ltv_currency: "USD",
    active: true,
    updated_at: null,
  };

  it("disables appName field on edit per F-5 immutable BE constraint", () => {
    render(<AppEditor mode="edit" initial={sampleApp} isAdmin={true} />);
    const inputs = screen.getAllByRole("textbox");
    expect(inputs[0]).toBeDisabled();
    expect(inputs[0]).toHaveValue("subway_surfers");
    expect(
      screen.getByText(/Tên định danh không thể đổi/i),
    ).toBeInTheDocument();
  });

  it("shows archive button only when active=true + admin", () => {
    render(<AppEditor mode="edit" initial={sampleApp} isAdmin={true} />);
    expect(
      screen.getByRole("button", { name: "Lưu trữ app" }),
    ).toBeInTheDocument();
  });

  it("hides archive button when app already archived (active=false)", () => {
    render(
      <AppEditor
        mode="edit"
        initial={{ ...sampleApp, active: false }}
        isAdmin={true}
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Lưu trữ app" }),
    ).not.toBeInTheDocument();
  });
});
