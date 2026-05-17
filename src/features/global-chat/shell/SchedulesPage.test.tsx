import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SchedulesPage } from "./SchedulesPage";
import type { ScheduleDescriptor, ScheduleOut } from "@/lib/types/schedule";

const mocks = vi.hoisted(() => ({
  useScheduleList: vi.fn(),
  useAgentList: vi.fn(),
  useScheduleLimit: vi.fn(),
  runNowScheduleRequest: vi.fn(),
  fetchScheduleInboxMessages: vi.fn(),
}));

vi.mock("@/components/ui/sidebar", () => ({
  SidebarTrigger: () => <button type="button">Sidebar</button>,
}));

vi.mock("../lib/use-schedule-list", () => ({
  useScheduleList: mocks.useScheduleList,
}));

vi.mock("../lib/use-agent-list", () => ({
  useAgentList: mocks.useAgentList,
}));

vi.mock("../lib/use-schedule-limit", () => ({
  useScheduleLimit: mocks.useScheduleLimit,
}));

vi.mock("../lib/schedule-mutations", async (importOriginal) => {
  const original = await importOriginal<typeof import("../lib/schedule-mutations")>();
  return {
    ...original,
    runNowScheduleRequest: mocks.runNowScheduleRequest,
  };
});

vi.mock("../lib/schedule-inbox-api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../lib/schedule-inbox-api")>();
  return {
    ...original,
    fetchScheduleInboxMessages: mocks.fetchScheduleInboxMessages,
  };
});

vi.mock("./ScheduleCard", () => ({
  ScheduleCard: ({
    schedule,
    onRunNow,
    onViewResult,
    runNowPending,
    resultStatus,
    resultPreview,
  }: {
    schedule: ScheduleDescriptor;
    onRunNow: (id: string) => void;
    onViewResult: (id: string) => void;
    runNowPending?: boolean;
    resultStatus?: string;
    resultPreview?: string | null;
  }) => (
    <div>
      <button type="button" disabled={runNowPending} onClick={() => onRunNow(schedule.id)}>
        Run now {schedule.id}
      </button>
      <button type="button" onClick={() => onViewResult(schedule.id)}>
        View result {schedule.id}
      </button>
      <span data-testid={`status-${schedule.id}`}>{resultStatus}</span>
      {resultPreview ? <span>{resultPreview}</span> : null}
    </div>
  ),
}));

vi.mock("./ScheduleResultDrawer", () => ({
  ScheduleResultDrawer: ({
    open,
    result,
  }: {
    open: boolean;
    result?: { status?: string; latestAssistantMessage?: { content: string } | null };
  }) => open ? (
    <div data-testid="schedule-result-drawer">
      <span>{result?.status}</span>
      <span>{result?.latestAssistantMessage?.content}</span>
    </div>
  ) : null,
}));

vi.mock("./ScheduleWizardModal", () => ({
  ScheduleWizardModal: () => null,
}));

vi.mock("./ScheduleEditModal", () => ({
  ScheduleEditModal: () => null,
}));

const descriptor: ScheduleDescriptor = {
  id: "sched_1",
  agentId: "daily_ua_manager",
  name: "Brief sáng",
  description: null,
  active: true,
  prompt: "Brief",
  scope: {
    workspaceCode: "ws_a",
    adAccountId: "act_1",
    gameName: null,
    campaignIds: [],
    metricWindow: { preset: "yesterday", timezone: "Asia/Ho_Chi_Minh" },
  },
  frequency: "daily",
  runTime: "09:00",
  timezone: "Asia/Ho_Chi_Minh",
  createdAt: new Date("2026-05-10T10:00:00Z"),
  updatedAt: new Date("2026-05-10T10:00:00Z"),
  lastRunAt: null,
  nextRunAt: new Date("2026-05-11T02:00:00Z"),
  inboxSessionId: null,
};

const scheduleOut = (inboxSessionId: string | null): ScheduleOut => ({
  id: "sched_1",
  user_id: "user_1",
  agent_id: "daily_ua_manager",
  name: "Brief sáng",
  description: null,
  active: true,
  prompt: "Brief",
  scope: {
    workspace_code: "ws_a",
    ad_account_id: "act_1",
    game_name: null,
    campaign_ids: [],
    metric_window: { preset: "yesterday", timezone: "Asia/Ho_Chi_Minh" },
  },
  frequency: "daily",
  run_time: "09:00",
  timezone: "Asia/Ho_Chi_Minh",
  created_at: "2026-05-10T10:00:00Z",
  updated_at: "2026-05-17T08:00:00Z",
  last_run_at: "2026-05-17T08:00:00Z",
  next_run_at: "2026-05-18T02:00:00Z",
  inbox_session_id: inboxSessionId,
});

beforeEach(() => {
  mocks.useScheduleList.mockReturnValue({
    items: [descriptor],
    loading: false,
    error: null,
    reload: vi.fn(),
  });
  mocks.useAgentList.mockReturnValue({});
  mocks.useScheduleLimit.mockReturnValue({
    count: 1,
    limit: 5,
    atLimit: false,
  });
  mocks.runNowScheduleRequest.mockReset();
  mocks.fetchScheduleInboxMessages.mockReset();
});

describe("SchedulesPage run-now result flow", () => {
  it("fetches inbox messages after run-now returns inbox_session_id", async () => {
    mocks.runNowScheduleRequest.mockResolvedValue({
      fired: true,
      schedule: scheduleOut("inbox_1"),
    });
    mocks.fetchScheduleInboxMessages.mockResolvedValue({
      status: "ok",
      messages: [
        {
          message_id: "m1",
          role: "assistant",
          content: "Assistant result with enough detail to render as complete.",
          metadata: null,
          created_at: "2026-05-17T08:00:01Z",
        },
      ],
      next_cursor: null,
      has_more: false,
    });

    render(<SchedulesPage />);
    fireEvent.click(screen.getByText("Run now sched_1"));

    await waitFor(() => {
      expect(mocks.fetchScheduleInboxMessages).toHaveBeenCalledWith(
        "inbox_1",
        { limit: 50 },
      );
    });
    expect(screen.getByTestId("schedule-result-drawer")).toHaveTextContent("ready");
    expect(screen.getByTestId("schedule-result-drawer")).toHaveTextContent(/Assistant result/);
  });

  it("shows waiting state when run-now returns null inbox_session_id", async () => {
    mocks.runNowScheduleRequest.mockResolvedValue({
      fired: true,
      schedule: scheduleOut(null),
    });

    render(<SchedulesPage />);
    fireEvent.click(screen.getByText("Run now sched_1"));

    await waitFor(() => {
      expect(screen.getByTestId("schedule-result-drawer")).toHaveTextContent("waiting_inbox");
    });
    expect(mocks.fetchScheduleInboxMessages).not.toHaveBeenCalled();
  });

  it("surfaces session_not_found when inbox messages endpoint returns 404 state", async () => {
    mocks.runNowScheduleRequest.mockResolvedValue({
      fired: true,
      schedule: scheduleOut("missing_inbox"),
    });
    mocks.fetchScheduleInboxMessages.mockResolvedValue({
      status: "session_not_found",
      messages: [],
      next_cursor: null,
      has_more: false,
    });

    render(<SchedulesPage />);
    fireEvent.click(screen.getByText("Run now sched_1"));

    await waitFor(() => {
      expect(screen.getByTestId("schedule-result-drawer")).toHaveTextContent("session_not_found");
    });
  });

  it("ignores duplicate run-now clicks while request is in flight", () => {
    mocks.runNowScheduleRequest.mockReturnValue(new Promise(() => {}));

    render(<SchedulesPage />);
    const button = screen.getByText("Run now sched_1");
    fireEvent.click(button);
    fireEvent.click(button);

    expect(mocks.runNowScheduleRequest).toHaveBeenCalledTimes(1);
  });
});
