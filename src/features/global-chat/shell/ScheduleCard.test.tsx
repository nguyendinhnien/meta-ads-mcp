import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ScheduleCard } from "./ScheduleCard";
import type { ScheduleDescriptor } from "@/lib/types/schedule";

vi.mock("@/features/v2-scope/use-v2-scope", () => ({
  useV2Scope: () => ({
    resolveWorkspaceLabel: (workspaceCode: string) => `Workspace ${workspaceCode}`,
    resolveAdAccountLabel: (adAccountId: string) => `Ad account ${adAccountId}`,
  }),
}));

const schedule: ScheduleDescriptor = {
  id: "sched_1",
  agentId: "daily_ua_manager",
  name: "Brief sáng",
  description: null,
  active: true,
  prompt: "Brief",
  scope: {
    workspaceCode: "ws_a",
    adAccountId: "act_1",
    gameName: "cachetapro_br",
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

describe("ScheduleCard", () => {
  it("renders next run in the schedule local timezone", () => {
    render(
      <ScheduleCard
        schedule={schedule}
        agentDisplayName="Daily UA Manager"
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onRunNow={vi.fn()}
      />,
    );

    expect(
      screen.getByText("Next: 11/05/2026 09:00 Asia/Ho_Chi_Minh"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/02:00/)).not.toBeInTheDocument();
  });

  it("renders result preview and calls onViewResult", () => {
    const onViewResult = vi.fn();
    render(
      <ScheduleCard
        schedule={{ ...schedule, inboxSessionId: "inbox_1" }}
        agentDisplayName="Daily UA Manager"
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onRunNow={vi.fn()}
        onViewResult={onViewResult}
        resultStatus="ready"
        resultPreview="Latest assistant result"
      />,
    );

    fireEvent.click(screen.getByText("Latest assistant result"));

    expect(screen.getByText("View result")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open inbox/i })).toHaveAttribute(
      "href",
      "/v2/chat?session=inbox_1",
    );
    expect(onViewResult).toHaveBeenCalledWith("sched_1");
  });
});
