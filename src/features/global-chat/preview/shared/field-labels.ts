// Path → human-readable label map.
// Paths come from BE as `campaigns[N].<field>` / `adsets[N].<field>` /
// `ads[N].<field>`. The index part is normalized away — every
// `campaigns[0].daily_budget` → `campaigns[*].daily_budget` for lookup.
// Falls back to title-casing the final segment when no entry exists so a
// new BE field doesn't break the UI — just shows up labeled best-effort.

const FIELD_LABELS: Record<string, string> = {
  "campaigns[*].name": "Campaign name",
  "campaigns[*].daily_budget": "Daily budget",
  "campaigns[*].status": "Status",
  "campaigns[*].objective": "Objective",
  "campaigns[*].bid_strategy": "Bid strategy",

  "adsets[*].name": "Adset name",
  "adsets[*].daily_budget": "Daily budget",
  "adsets[*].status": "Status",
  "adsets[*].optimization_goal": "Optimization goal",
  "adsets[*].saved_audience_id": "Audience",
  "adsets[*].targeting": "Targeting",

  "ads[*].name": "Ad name",
  "ads[*].status": "Status",
  "ads[*].creative_ref": "Creative pack",
  "ads[*].text_payload": "Ad copy",
  "ads[*].title": "Ad title",
  "ads[*].body": "Ad body",
  "ads[*].link_url": "Link URL",
};

export function normalizeFieldPath(path: string): string {
  return path.replace(/\[\d+\]/g, "[*]");
}

function titleCaseSegment(segment: string): string {
  return segment
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// BE emits both flat (`adsets[0].daily_budget`) and nested
// (`campaigns[0].adsets[0].daily_budget`) paths — classify by the DEEPEST
// entity segment so a nested path still lands in the adset / ad bucket.
const DEEPEST_ENTITY_RE = /(campaigns|adsets|ads)\[\d+\]\.([a-z_]+)$/i;

function deepestEntitySegment(path: string): { entity: "campaigns" | "adsets" | "ads"; field: string } | null {
  const m = path.match(DEEPEST_ENTITY_RE);
  if (!m) return null;
  return { entity: m[1] as "campaigns" | "adsets" | "ads", field: m[2] };
}

/**
 * Human-readable label for a field path, e.g.
 *   "campaigns[0].daily_budget" → "Daily budget"
 *   "campaigns[0].adsets[0].daily_budget" → "Daily budget"  (nested)
 *   "adsets[0].saved_audience_id" → "Audience"
 *   "ads[0].some_new_field" → "Some New Field" (fallback)
 */
export function humanizeFieldPath(path: string): string {
  const deep = deepestEntitySegment(path);
  if (deep) {
    const key = `${deep.entity}[*].${deep.field}`;
    if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  }
  const normalized = normalizeFieldPath(path);
  const hit = FIELD_LABELS[normalized];
  if (hit) return hit;
  const lastSegment = path.split(".").pop() ?? path;
  const cleaned = lastSegment.replace(/\[\d+\]$/, "");
  return titleCaseSegment(cleaned) || path;
}

/** Entity tier of a path, using the deepest segment. */
export function entityOfPath(path: string): "campaigns" | "adsets" | "ads" | "other" {
  const deep = deepestEntitySegment(path);
  if (deep) return deep.entity;
  if (path.startsWith("campaigns")) return "campaigns";
  if (path.startsWith("adsets")) return "adsets";
  if (path.startsWith("ads")) return "ads";
  return "other";
}

/** Extract the numeric index of the deepest entity segment. */
export function entityIndex(path: string): number | null {
  const matches = [...path.matchAll(/\[(\d+)\]/g)];
  if (matches.length === 0) return null;
  return Number(matches[matches.length - 1][1]);
}

// Currency-denominated paths — BE stores these in FB API minor currency
// units (cents for USD). Receipt layer divides by 100 and formats as $X.
const CURRENCY_PATHS = new Set<string>([
  "campaigns[*].daily_budget",
  "campaigns[*].lifetime_budget",
  "adsets[*].daily_budget",
  "adsets[*].lifetime_budget",
  "adsets[*].bid_amount",
]);

export function isCurrencyPath(path: string): boolean {
  const deep = deepestEntitySegment(path);
  if (deep && CURRENCY_PATHS.has(`${deep.entity}[*].${deep.field}`)) return true;
  return CURRENCY_PATHS.has(normalizeFieldPath(path));
}

/** Format a minor-currency (cents) amount as "$X" or "$X.YZ". */
export function formatCurrency(cents: number): string {
  const dollars = cents / 100;
  const whole = Math.round(dollars * 100) / 100;
  const display = Number.isInteger(whole) ? whole.toString() : whole.toFixed(2);
  return `$${display}`;
}
