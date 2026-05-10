/**
 * Hardcoded gate for the agent CRUD UI surface (Create / Edit /
 * Delete). Flipped to `true` 2026-05-10 after BE shipped
 * `POST/PUT/DELETE /api/v2/agents`. Keep the constant around so
 * we can flip back to `false` instantly if BE has to roll back —
 * a single-line change, no env var dance.
 */
export const AGENT_CRUD_ENABLED = true;

export const AGENT_CRUD_DISABLED_TOOLTIP =
  "Agent CRUD đang tạm tắt — vui lòng thử lại sau.";
