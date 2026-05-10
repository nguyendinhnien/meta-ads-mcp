"use client";

/**
 * M4 capability flag — Schedule UI submit is disabled at compile time.
 * BE Schedule CRUD (BE-04) is pending; flipping the constant alone is
 * not enough to ship the happy path — Sprint 8 will wire fetch().
 *
 * Hardcoded by intent (per BA preference 2026-05-10, same pattern as
 * AGENT_CRUD_ENABLED) so the flip lands in a follow-up commit reviewed
 * alongside the BE wiring, not as a deploy-time env var.
 */
const SCHEDULE_ENABLED = false;

export function useScheduleCapability() {
  return { enabled: SCHEDULE_ENABLED };
}
