import { describe, expect, test } from "vitest";

import {
  isKnownStreamEventType,
  shouldRenderForTab,
  type StreamEvent,
} from "./stream-event-types";

describe("isKnownStreamEventType", () => {
  test("accepts every type in BE v2 canonical 16 (sse_events.py @ 7c36719)", () => {
    const beV2 = [
      "connected", "done", "aborted",
      "message_added",
      "agent_thinking_started", "agent_switched",
      "text", "thinking", "stream_delta",
      "tool_use", "tool_result",
      "artifact_created",
      "error", "result",
      "decision_attempt", "decision_event",
    ];
    for (const t of beV2) {
      expect(isKnownStreamEventType(t)).toBe(true);
    }
  });

  test("rejects v1-only types that BE confirmed don't reach /stream/sessions", () => {
    // BE confirmed (post-Phase-3.1): these are v1-only and the v2
    // dispatcher will never see them. `isKnownStreamEventType` now
    // rejects them so the hook breadcrumbs `sse.unknown_event_type` if
    // a stale BE deployment somehow forwards one.
    const v1Only = [
      "preview", "clarification_request",
      "task_started", "task_progress", "task_done",
      "presence", "assistant_text", "text_delta",
      "tool_result_user",
    ];
    for (const t of v1Only) {
      expect(isKnownStreamEventType(t)).toBe(false);
    }
  });

  test("rejects unknown / drifted type strings", () => {
    expect(isKnownStreamEventType("future_event")).toBe(false);
    expect(isKnownStreamEventType("")).toBe(false);
    expect(isKnownStreamEventType(undefined)).toBe(false);
    expect(isKnownStreamEventType(null)).toBe(false);
    expect(isKnownStreamEventType(42)).toBe(false);
    // Tool naming convention drift — make sure typos / case shifts are caught.
    expect(isKnownStreamEventType("Tool_Use")).toBe(false);
    expect(isKnownStreamEventType("tool-use")).toBe(false);
  });
});

describe("StreamEvent discriminated union", () => {
  test("narrowing on `type` exposes the right per-branch fields", () => {
    // This is a compile-time test: if any of these accesses fails to
    // compile, the union has drifted from BE wire shape and the runtime
    // will probably break too.
    const samples: StreamEvent[] = [
      { type: "connected", event_id: "evt_1" },
      { type: "done" },
      { type: "aborted", reason: "user_cancelled" },
      { type: "result", session_id: "be_session", output: "hello" },
      { type: "error", code: "UNKNOWN_AGENT", message: "x", blocking: false },
      { type: "text", content: "hi", finalized: true },
      { type: "stream_delta", content: "Ch" },
      { type: "thinking", content: "reasoning..." },
      { type: "tool_use", id: "call_1", name: "list_camps", input: {} },
      { type: "tool_result", tool_use_id: "call_1", content: "..." },
      { type: "agent_thinking_started", stage: "calling_model" },
      { type: "agent_switched", from_agent_id: "specialist", to_agent_id: "generalist" },
      { type: "message_added", role: "assistant", content: "x" },
      { type: "artifact_created", artifact_id: "a1", version_id: "v1", is_latest: true, parent_version_id: null, artifact_type: "campaign_manage", artifact_kind: "edit_preview", preview_state: "proposed", revision: 1 },
      {
        type: "decision_attempt",
        status: "blocked",
        attempt_id: "att_1",
        decision_type: null,
        gate_name: "cohort_safety",
        reason: "violates principle",
        cited_principles: [],
        cited_cases: [],
      },
      {
        type: "decision_event",
        event_id: "de_1",
        decision_type: null,
        escalation_flag: true,
        escalation_reason: "review needed",
        sla_hours: 24,
        cited_principles: [],
        cited_cases: [],
      },
    ];

    for (const event of samples) {
      switch (event.type) {
        case "result":
          expect(typeof event.session_id === "string" || event.session_id === undefined).toBe(true);
          break;
        case "tool_use":
          expect(event.name).toBe("list_camps");
          break;
        case "message_added":
          expect(event.role).toBe("assistant");
          break;
        case "agent_switched":
          expect(event.to_agent_id).toBe("generalist");
          break;
        case "artifact_created":
          expect(event.preview_state).toBe("proposed");
          break;
        case "decision_attempt":
          expect(event.gate_name).toBe("cohort_safety");
          break;
        case "decision_event":
          // Payload-level event_id is the persisted decision_event_id,
          // distinct from SSEBase.event_id (envelope transport id).
          expect(event.event_id).toBe("de_1");
          break;
        case "aborted":
          expect(event.reason === "user_cancelled" || event.reason === undefined).toBe(true);
          break;
        default:
          // Other branches just need to compile.
          break;
      }
    }
  });
});

describe("shouldRenderForTab", () => {
  test("returns true when tab_id is null (broadcast)", () => {
    expect(shouldRenderForTab({ tab_id: null }, "tab-1")).toBe(true);
  });

  test("returns true when tab_id is missing (legacy BE pre-v2)", () => {
    expect(shouldRenderForTab({}, "tab-1")).toBe(true);
  });

  test("returns true when tab_id matches current tab", () => {
    expect(shouldRenderForTab({ tab_id: "tab-1" }, "tab-1")).toBe(true);
  });

  test("returns false when tab_id is set but mismatches", () => {
    expect(shouldRenderForTab({ tab_id: "tab-other" }, "tab-1")).toBe(false);
  });
});
