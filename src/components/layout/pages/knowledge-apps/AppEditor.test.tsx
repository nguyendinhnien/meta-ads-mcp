import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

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

import { AppEditor } from "./AppEditor";

beforeEach(() => {
  pushMock.mockReset();
  createMock.mockReset();
  updateMock.mockReset();
  archiveMock.mockReset();
});

describe("AppEditor (mode=create)", () => {
  it("renders Vietnamese form fields + submit button", () => {
    render(<AppEditor mode="create" isAdmin={true} />);
    expect(screen.getByText("Tên app")).toBeInTheDocument();
    expect(screen.getByText("Thị trường mục tiêu")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tạo app" })).toBeInTheDocument();
  });

  it("rejects non-snake_case appName via zod regex", async () => {
    render(<AppEditor mode="create" isAdmin={true} />);
    const inputs = screen.getAllByRole("textbox");
    fireEvent.change(inputs[0], { target: { value: "Subway Surfers" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo app" }));
    await waitFor(() => {
      expect(
        screen.getByText(/Chỉ chữ thường \+ số \+ underscore/i),
      ).toBeInTheDocument();
    });
    expect(createMock).not.toHaveBeenCalled();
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
