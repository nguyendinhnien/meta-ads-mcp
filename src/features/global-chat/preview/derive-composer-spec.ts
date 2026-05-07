// Extract a ComposerSpec-shaped partial from the agent's tool-call trail so
// the intent-gate ComposerForm can render pre-filled with what the agent
// already parsed. Sister helper to derive-intent-fields.ts — same keys, but
// values stay typed (string[] / number[] / enums) instead of formatted
// strings, so they can seed useState directly inside the form.
//
// Precedence is "latest non-empty wins": walk chronologically, overwrite
// earlier values when a later tool input carries a non-empty value for the
// same key. Empty arrays/blank strings from a probe tool don't clobber a
// real value from an earlier call.

import type { ToolCall } from "../chat-types";
import type { ComposerSpec } from "./ComposerForm";

export function deriveComposerSpecFromTools(
  tools: ToolCall[] | undefined,
): Partial<ComposerSpec> {
  if (!tools || tools.length === 0) return {};

  const out: Partial<ComposerSpec> = {};
  for (const tool of tools) {
    const input = tool.input;
    if (!input) continue;

    if (typeof input.game_id === "string" && input.game_id.length > 0) {
      out.game_id = input.game_id;
    }
    if (Array.isArray(input.country_codes)) {
      const codes = input.country_codes.filter(
        (c): c is string => typeof c === "string" && c.length > 0,
      );
      if (codes.length > 0) out.country_codes = codes;
    }
    if (typeof input.app_code === "string" && input.app_code.length > 0) {
      out.app_code = input.app_code;
    }
    if (typeof input.page_code === "string" && input.page_code.length > 0) {
      out.page_code = input.page_code;
    }
    if (
      typeof input.optimization_goal === "string" &&
      input.optimization_goal.length > 0
    ) {
      out.optimization_goal = input.optimization_goal;
    }
    if (Array.isArray(input.adset_daily_budgets)) {
      const budgets = input.adset_daily_budgets
        .map((n) => (typeof n === "number" ? n : typeof n === "string" ? Number(n) : NaN))
        .filter((n) => Number.isFinite(n) && n > 0);
      if (budgets.length > 0) out.adset_daily_budgets = budgets;
    }
    if (Array.isArray(input.campaign_daily_budgets)) {
      const budgets = input.campaign_daily_budgets
        .map((n) => (typeof n === "number" ? n : typeof n === "string" ? Number(n) : NaN))
        .filter((n) => Number.isFinite(n) && n > 0);
      if (budgets.length > 0) out.campaign_daily_budgets = budgets;
    }
    if (Array.isArray(input.saved_audience_ids)) {
      const ids = input.saved_audience_ids.filter(
        (a): a is string => typeof a === "string" && a.length > 0,
      );
      if (ids.length > 0) out.saved_audience_ids = ids;
    }
    if (Array.isArray(input.creative_pack_ids)) {
      const ids = input.creative_pack_ids.filter(
        (c): c is string => typeof c === "string" && c.length > 0,
      );
      if (ids.length > 0) out.creative_pack_ids = ids;
    }
    const restructureMode = input.restructure_mode ?? input.restructureMode;
    if (restructureMode === "A" || restructureMode === "B") {
      out.restructure_mode = restructureMode;
    }
    if (input.status === "ACTIVE" || input.status === "PAUSED") {
      out.status = input.status;
    }
  }
  return out;
}
