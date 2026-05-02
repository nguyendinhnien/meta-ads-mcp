// Translates Facebook campaign objective tokens into human-readable labels
// for the list_preview row metric line. BA scans rows visually; the raw
// `OUTCOME_APP_PROMOTION` token is technical noise. Unknown tokens fall
// back to the raw value so newer objectives don't disappear.
const OBJECTIVE_LABELS: Record<string, string> = {
  // Outcome-based (current FB API)
  OUTCOME_APP_PROMOTION: "App installs",
  OUTCOME_TRAFFIC: "Traffic",
  OUTCOME_AWARENESS: "Awareness",
  OUTCOME_ENGAGEMENT: "Engagement",
  OUTCOME_LEADS: "Leads",
  OUTCOME_SALES: "Sales",
  // Legacy v1 objectives (some campaigns pre-migration may still carry these)
  APP_INSTALLS: "App installs",
  CONVERSIONS: "Conversions",
  LINK_CLICKS: "Link clicks",
  REACH: "Reach",
  VIDEO_VIEWS: "Video views",
  POST_ENGAGEMENT: "Post engagement",
  PAGE_LIKES: "Page likes",
  LEAD_GENERATION: "Leads",
  MESSAGES: "Messages",
};

export function objectiveLabel(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  return OBJECTIVE_LABELS[raw] ?? raw;
}
