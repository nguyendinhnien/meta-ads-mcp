import { describe, expect, it } from "vitest";

import { deriveScheduleRunResult } from "./schedule-result-state";
import type { ScheduleInboxMessage } from "./schedule-inbox-api";

const message = (
  patch: Partial<ScheduleInboxMessage> & Pick<ScheduleInboxMessage, "role" | "content">,
): ScheduleInboxMessage => ({
  message_id: `${patch.role}-${patch.created_at ?? "now"}`,
  created_at: patch.created_at ?? "2026-05-17T08:00:00Z",
  metadata: patch.metadata ?? null,
  ...patch,
});

describe("deriveScheduleRunResult", () => {
  it("uses newest assistant message as ready result", () => {
    const result = deriveScheduleRunResult([
      message({ role: "assistant", content: "old assistant output with enough detail to avoid warning", created_at: "2026-05-17T08:00:00Z" }),
      message({ role: "assistant", content: "new assistant output with enough detail to avoid warning and stay clearly complete", created_at: "2026-05-17T08:00:03Z" }),
    ]);

    expect(result.status).toBe("ready");
    expect(result.latestAssistantMessage?.content).toContain("new assistant");
    expect(result.warning).toBeNull();
  });

  it("marks missing_assistant when only system/user messages exist", () => {
    const result = deriveScheduleRunResult([
      message({ role: "system", content: "trigger" }),
      message({ role: "user", content: "run the schedule" }),
    ]);

    expect(result.status).toBe("missing_assistant");
    expect(result.latestAssistantMessage).toBeNull();
    expect(result.warning).toMatch(/no assistant output/i);
  });

  it("warns when assistant output is short or failure-like", () => {
    const result = deriveScheduleRunResult([
      message({
        role: "assistant",
        content: "error",
        metadata: { scheduled_run: { kind: "scheduled_run.error" } },
      }),
    ]);

    expect(result.status).toBe("ready");
    expect(result.warning).toMatch(/ended early/i);
  });
});
