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

/**
 * Human-readable label for a field path, e.g.
 *   "campaigns[0].daily_budget" → "Daily budget"
 *   "adsets[0].saved_audience_id" → "Audience"
 *   "ads[0].some_new_field" → "Some New Field" (fallback)
 */
export function humanizeFieldPath(path: string): string {
  const normalized = normalizeFieldPath(path);
  const hit = FIELD_LABELS[normalized];
  if (hit) return hit;
  const lastSegment = path.split(".").pop() ?? path;
  const cleaned = lastSegment.replace(/\[\d+\]$/, "");
  return titleCaseSegment(cleaned) || path;
}

/** Entity tier of a path ("campaigns" / "adsets" / "ads" / "other"). */
export function entityOfPath(path: string): "campaigns" | "adsets" | "ads" | "other" {
  if (path.startsWith("campaigns")) return "campaigns";
  if (path.startsWith("adsets")) return "adsets";
  if (path.startsWith("ads")) return "ads";
  return "other";
}

/** Extract the numeric index, e.g. "adsets[2].status" → 2. Null if none. */
export function entityIndex(path: string): number | null {
  const match = path.match(/\[(\d+)\]/);
  return match ? Number(match[1]) : null;
}
