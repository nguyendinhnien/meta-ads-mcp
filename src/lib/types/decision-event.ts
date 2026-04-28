// PRD-11 §5.4 — agent decision event payload as consumed by FE.
// Mirrors BE field shape (decision_event row + reasoning_trace inline).
// Not a full BE schema mirror — only fields the data-gap badge / modal need.

export const DATA_GAP_CLASSIFICATIONS = [
  "blocking",
  "degrading",
  "nice_to_have",
  "none",
] as const;

export type DataGapClassification = (typeof DATA_GAP_CLASSIFICATIONS)[number];

export const WEIGHT_SOURCES = ["hardcoded", "mcp"] as const;
export type WeightSource = (typeof WEIGHT_SOURCES)[number];

export type DecisionEventReasoningTrace = {
  weight_source?: WeightSource;
};

export type DecisionEvent = {
  id: string;
  data_gap_classification: DataGapClassification;
  data_gap_missing_fields: string[];
  reasoning_trace?: DecisionEventReasoningTrace | null;
  // Free-form: app context for tooltip text. Optional — badge still renders without it.
  app_code?: string | null;
};
