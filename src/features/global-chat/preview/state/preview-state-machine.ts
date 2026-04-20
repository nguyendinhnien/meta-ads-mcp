import type { PreviewState } from "../../global-chat-contract";

export type PreviewEvent =
  | { type: "field_edit" }
  | { type: "field_reset"; only_path?: string }
  | { type: "reset_all" }
  | { type: "validate_pass" }
  | { type: "validate_fail" }
  | { type: "validate_revision_conflict" }
  | { type: "submit_ok" }
  | { type: "submit_superseded" };

const VALID: Record<PreviewState, Partial<Record<PreviewEvent["type"], PreviewState>>> = {
  proposed: {
    field_edit: "editing",
  },
  editing: {
    field_edit: "editing",
    validate_pass: "validated",
    validate_fail: "editing",
    validate_revision_conflict: "proposed",
    reset_all: "proposed",
    field_reset: "editing",
  },
  validated: {
    field_edit: "editing",
    reset_all: "proposed",
    submit_ok: "locked",
    submit_superseded: "validated",
  },
  locked: {},
};

export function transition(state: PreviewState, event: PreviewEvent): PreviewState {
  return VALID[state][event.type] ?? state;
}

export function canTransition(state: PreviewState, event: PreviewEvent): boolean {
  return VALID[state][event.type] !== undefined;
}
