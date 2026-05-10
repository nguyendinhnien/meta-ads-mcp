"use client";

/**
 * BE-04 Schedule CRUD shipped 2026-05-10 — `/api/v2/agent/schedules`.
 * Capability flag retained as a single switch in case we ever need a
 * fast kill — flipping back is one line + commit.
 */
const SCHEDULE_ENABLED = true;

export function useScheduleCapability() {
  return { enabled: SCHEDULE_ENABLED };
}
