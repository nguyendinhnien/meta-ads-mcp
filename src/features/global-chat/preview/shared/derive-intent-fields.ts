// Synthesize a read-only receipt of resolved campaign fields from the agent's
// tool-call trail. Powers the progressive preview shown in ChatPreviewPane
// before the final preview bundle arrives.
//
// Mined tool-call input keys (any tool carrying them contributes):
//   game_id, country_codes, platform, app_code, page_code,
//   optimization_goal, adset_daily_budgets, campaign_daily_budgets,
//   saved_audience_ids, creative_pack_ids, status
//
// If BE renames or removes one of these keys, the corresponding row silently
// disappears. The test file pins the mapping so a BE rename shows up as a
// failing test instead of a broken UI in prod. When wiring a new tool that
// carries intent data, add its input keys here.

import type { ToolCall } from "../../chat-types";

export type IntentRow = { label: string; value: string };

const LABEL_ORDER: Array<{ key: string; label: string }> = [
  { key: "game_id", label: "Game" },
  { key: "country_codes", label: "Market" },
  { key: "platform", label: "Platform" },
  { key: "app_code", label: "App" },
  { key: "page_code", label: "Page" },
  { key: "optimization_goal", label: "Optimization goal" },
  { key: "adset_daily_budgets", label: "Budget/adset" },
  { key: "campaign_daily_budgets", label: "Campaign budget" },
  { key: "saved_audience_ids", label: "Audiences" },
  { key: "creative_pack_ids", label: "Creatives" },
  { key: "status", label: "Status" },
];

function formatBudgetArray(values: unknown[]): string | null {
  const nums = values
    .map((v) => (typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length === 0) return null;
  const unique = Array.from(new Set(nums));
  if (unique.length === 1) {
    return nums.length === 1 ? `$${unique[0]}/day` : `$${unique[0]}/day × ${nums.length}`;
  }
  return nums.map((n) => `$${n}`).join(" · ") + "/day";
}

function formatValue(key: string, raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  if (Array.isArray(raw)) {
    if (raw.length === 0) return null;
    if (key === "adset_daily_budgets" || key === "campaign_daily_budgets") {
      return formatBudgetArray(raw);
    }
    if (key === "creative_pack_ids") {
      return `${raw.length} selected`;
    }
    if (key === "saved_audience_ids") {
      const ids = raw.filter((x): x is string => typeof x === "string" && x.length > 0);
      if (ids.length === 0) return null;
      return ids.length <= 3 ? ids.join(" · ") : `${ids.length} audiences`;
    }
    const strs = raw.filter((x): x is string => typeof x === "string" && x.length > 0);
    if (strs.length === 0) return null;
    return strs.join(" · ");
  }
  if (typeof raw === "string") return raw.length > 0 ? raw : null;
  if (typeof raw === "number") return Number.isFinite(raw) ? String(raw) : null;
  if (typeof raw === "boolean") return raw ? "true" : "false";
  return null;
}

export function deriveIntentFields(tools: ToolCall[] | undefined): IntentRow[] {
  if (!tools || tools.length === 0) return [];

  // Latest non-empty value wins — walk chronologically and overwrite. An empty
  // array / blank string from a later tool does NOT clobber a real value from
  // an earlier tool (so probe tools with placeholder inputs don't wipe state).
  const values = new Map<string, string>();
  for (const tool of tools) {
    const input = tool.input;
    if (!input) continue;
    for (const { key } of LABEL_ORDER) {
      if (!(key in input)) continue;
      const formatted = formatValue(key, (input as Record<string, unknown>)[key]);
      if (formatted === null) continue;
      values.set(key, formatted);
    }
  }

  return LABEL_ORDER
    .filter(({ key }) => values.has(key))
    .map(({ key, label }) => ({ label, value: values.get(key) ?? "" }));
}
