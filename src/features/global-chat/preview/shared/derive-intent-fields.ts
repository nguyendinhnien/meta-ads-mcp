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
import type { ClarificationAnswer } from "../../GlobalChatContext";

export type IntentRow = { label: string; value: string };

// Clarification question_id → receipt label. Keys listed bare AND with the
// q_ prefix since the BE spec doc uses both conventions. Unknown ids fall
// through silently (the existing tool deriver will eventually pick them up
// when the agent's next tool call carries the resolved field).
const QUESTION_ID_TO_LABEL: Record<string, string> = {
  q_platform: "Platform",
  platform: "Platform",
  platforms: "Platform",
  q_market: "Market",
  q_markets: "Market",
  q_countries: "Market",
  q_country: "Market",
  market: "Market",
  markets: "Market",
  countries: "Market",
  country: "Market",
  q_audience: "Audiences",
  q_audiences: "Audiences",
  audience: "Audiences",
  audiences: "Audiences",
  q_creative: "Creatives",
  q_creatives: "Creatives",
  q_creative_pack: "Creatives",
  q_media: "Creatives",
  creative: "Creatives",
  creatives: "Creatives",
  creative_pack: "Creatives",
  media: "Creatives",
  q_app: "App",
  app: "App",
  apps: "App",
  q_page: "Page",
  page: "Page",
  pages: "Page",
  q_budget: "Budget/adset",
  budget: "Budget/adset",
  q_optimization_goal: "Optimization goal",
  optimization_goal: "Optimization goal",
  q_status: "Status",
  status: "Status",
};

export function questionIdToReceiptLabel(questionId: string): string | null {
  return QUESTION_ID_TO_LABEL[questionId.toLowerCase()] ?? null;
}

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

// Turn every captured clarification answer into an IntentRow. Unknown
// question_ids are dropped silently (consistent with the tool deriver).
// Later entries for the same receipt label override earlier ones — handy
// when the user answers then changes their mind in a follow-up turn.
export function deriveIntentRowsFromClarifications(
  answers: Iterable<ClarificationAnswer>,
): IntentRow[] {
  const byLabel = new Map<string, string>();
  for (const answer of answers) {
    if (!answer.label) continue;
    const label = questionIdToReceiptLabel(answer.question_id);
    if (!label) continue;
    byLabel.set(label, answer.label);
  }
  // Keep the same canonical LABEL_ORDER the tool deriver uses so merging
  // downstream produces a stable row order.
  return LABEL_ORDER
    .filter(({ label }) => byLabel.has(label))
    .map(({ label }) => ({ label, value: byLabel.get(label) ?? "" }));
}

// Merge tool-derived rows with clarification-derived rows. Clarifications
// win on label clash (user-confirmed picks override anything the agent
// might have inferred) and the canonical LABEL_ORDER is preserved.
export function mergeIntentRows(
  toolRows: IntentRow[],
  clarificationRows: IntentRow[],
): IntentRow[] {
  const toolByLabel = new Map(toolRows.map((r) => [r.label, r.value]));
  const clarByLabel = new Map(clarificationRows.map((r) => [r.label, r.value]));
  const merged: IntentRow[] = [];
  for (const { label } of LABEL_ORDER) {
    if (clarByLabel.has(label)) {
      merged.push({ label, value: clarByLabel.get(label) ?? "" });
    } else if (toolByLabel.has(label)) {
      merged.push({ label, value: toolByLabel.get(label) ?? "" });
    }
  }
  return merged;
}
