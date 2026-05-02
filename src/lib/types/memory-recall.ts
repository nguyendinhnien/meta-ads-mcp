// PRD-09 §10 — cross-session memory recall events surfaced in chat UI.
// Aggregated FE-side from clarification_request (widget="memory") +
// clarification_response pairs; BE doesn't emit a discrete memory_used event.

export type MemoryRecallAction = "accept" | "override";

export type MemoryRecall = {
  request_id: string;
  field_label: string;
  field_key?: string;
  default_value: string;
  final_value: string;
  action: MemoryRecallAction;
  default_source_ref?: string | null;
};
