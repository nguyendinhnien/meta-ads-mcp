import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ScheduleWizardModal } from "./ScheduleWizardModal";

const fetchMock = vi.fn();

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: { workspace: { workspaceCode: "ws_a" } } }),
}));
vi.mock("@/features/v2-scope/use-v2-scope", () => ({
  useV2Scope: () => ({
    selectedWorkspaceCode: "ws_a",
    selectedAdAccountId: "act_1",
    workspaceOptions: [{ workspaceCode: "ws_a", label: "Workspace A" }],
    adAccountOptionsByWorkspace: { ws_a: [{ adAccountId: "act_1", label: "act_1" }] },
    resolveAdAccountLabel: (adAccountId: string) => adAccountId,
    setScope: vi.fn(),
  }),
}));

vi.mock("../lib/use-agent-scope", () => ({
  useAgentScope: () => ({
    scope: {
      activeAgentId: "daily_ua_manager",
      workspaceCode: "ws_a",
      gameSlug: "g1",
      adAccountIds: ["act_1"],
      campaignIds: [],
      metricWindow: { preset: "yesterday", timezone: "Asia/Ho_Chi_Minh" },
    },
  }),
}));

vi.mock("./ScopeChipPopovers", () => ({
  GameChip: () => <div data-testid="game-chip" />,
  AdAccountChip: () => <div data-testid="ad-account-chip" />,
}));

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("ScheduleWizardModal", () => {
  it("happy path: Step 1 → Step 2 → Submit calls createScheduleRequest with correct shape", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: "s1" }),
    });
    const onCreated = vi.fn();
    render(
      <ScheduleWizardModal open={true} onClose={() => {}} onCreated={onCreated} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Tiếp/i }));
    fireEvent.change(screen.getByLabelText(/Tên/i), { target: { value: "Brief" } });
    fireEvent.click(screen.getByRole("button", { name: /Tạo lịch/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [, init] = fetchMock.mock.calls[0];
    const body = JSON.parse(init.body as string);
    expect(body.agent_id).toBe("daily_ua_manager");
    expect(body.scope.workspace_code).toBe("ws_a");
    expect(body.scope.ad_account_id).toBe("act_1");
    expect(body.prompt).toMatch(/.+/);
    expect(body.scope.metric_window.preset).toBe("yesterday");
    await waitFor(() => expect(onCreated).toHaveBeenCalled());
  });
});
