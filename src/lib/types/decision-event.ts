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

// PRD-13 — enforcement decision types covered by reasoning_loop_v2 gate logic.
// Block path emits SCALE|REDUCE|KILL|OPTIMIZE; escalate path DIAGNOSE|OPTIMIZE.
export const ENFORCEMENT_DECISION_TYPES = [
  "SCALE",
  "REDUCE",
  "KILL",
  "OPTIMIZE",
  "DIAGNOSE",
] as const;
export type EnforcementDecisionType = (typeof ENFORCEMENT_DECISION_TYPES)[number];

// SSE event emitted by Python BE _reasoning_wire when enforcement.action="block".
// decision_attempt row persisted, decision_event NOT persisted.
export type DecisionAttemptEvent = {
  type: "decision_attempt";
  status: "blocked";
  attempt_id: string;
  decision_type: EnforcementDecisionType;
  gate_name: string;
  reason: string;
};

// SSE event emitted by Python BE _reasoning_wire when enforcement.action="escalate".
// decision_event row persisted with escalation_flag=true.
export type DecisionEventEscalationEvent = {
  type: "decision_event";
  event_id: string;
  decision_type: EnforcementDecisionType;
  escalation_flag: true;
  escalation_reason: string;
  sla_hours: number;
};
