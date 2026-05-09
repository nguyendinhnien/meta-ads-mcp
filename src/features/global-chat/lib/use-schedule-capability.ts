"use client";

/**
 * M4 capability flag — Schedule UI submit is disabled at compile time
 * unless NEXT_PUBLIC_SCHEDULE_ENABLED='true'. BE Schedule CRUD (BE-04)
 * is pending; flipping the env var alone is not enough to ship the
 * happy path — Sprint 8 will wire fetch().
 */
export function useScheduleCapability() {
  const enabled = process.env.NEXT_PUBLIC_SCHEDULE_ENABLED === "true";
  return { enabled };
}
