/**
 * Hardcoded gate for the agent CRUD UI surface (Create / Edit /
 * Delete). BE endpoints `POST/PUT/DELETE /api/v2/agents` are pending
 * — flip this to `true` when BE ships and QA validates the round-
 * trip. Until then the UI scaffold is fully navigable but mutation
 * buttons stay disabled with a tooltip.
 *
 * Hardcoded by intent (per BA preference 2026-05-10) so the flip
 * lands in a follow-up commit reviewed alongside the BE wiring,
 * rather than depending on a deploy-time env var.
 */
export const AGENT_CRUD_ENABLED = false;

export const AGENT_CRUD_DISABLED_TOOLTIP =
  "Đang chờ BE expose CRUD endpoints. Sẽ bật trong Sprint 8.";
