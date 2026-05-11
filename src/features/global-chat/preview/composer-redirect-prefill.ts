import type { ComposerRedirectPrefilled } from "../global-chat-contract";
import type { ComposerSpec } from "./ComposerForm";

// BE locks `asset_codes` snake-case in the redirect payload while ComposerSpec
// uses `creative_pack_ids`. We rename at the edge instead of dragging the BE
// name through the form. `objective` is dropped silently — the current
// composer fixes objective via COMPOSER_FIXED_OBJECTIVE; revive when/if the
// composer unlocks the field. Empty arrays are dropped so the composer keeps
// its own defaults instead of being clobbered with `[]`.
export function mapRedirectPrefillToComposerSpec(
  raw: ComposerRedirectPrefilled,
): Partial<ComposerSpec> {
  const out: Partial<ComposerSpec> = {};
  if (raw.workspace_code) out.workspace_code = raw.workspace_code;
  if (raw.ad_account_id) out.ad_account_id = raw.ad_account_id;
  if (raw.game_id) out.game_id = raw.game_id;
  if (raw.country_codes?.length) out.country_codes = raw.country_codes;
  if (raw.optimization_goal) out.optimization_goal = raw.optimization_goal;
  if (raw.adset_daily_budgets?.length) out.adset_daily_budgets = raw.adset_daily_budgets;
  if (raw.campaign_daily_budgets?.length) out.campaign_daily_budgets = raw.campaign_daily_budgets;
  if (raw.saved_audience_ids?.length) out.saved_audience_ids = raw.saved_audience_ids;
  if (raw.asset_codes?.length) out.creative_pack_ids = raw.asset_codes;
  if (raw.app_code) out.app_code = raw.app_code;
  if (raw.page_code) out.page_code = raw.page_code;
  const rawRecord = raw as ComposerRedirectPrefilled & {
    restructure_mode?: unknown;
    restructureMode?: unknown;
  };
  const restructureMode = rawRecord.restructure_mode ?? rawRecord.restructureMode;
  if (restructureMode === "A" || restructureMode === "B") out.restructure_mode = restructureMode;
  return out;
}
