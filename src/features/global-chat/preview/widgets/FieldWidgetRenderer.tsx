"use client";

import { TextWidget } from "./TextWidget";
import { NumberWidget } from "./NumberWidget";
import { ToggleWidget } from "./ToggleWidget";
import { LockedDisplayWidget } from "./LockedDisplayWidget";
import type { EditableFieldSpec, FieldPath } from "../../global-chat-contract";

interface Props {
  path: FieldPath;
  spec: EditableFieldSpec;
  error?: string;
  onEdit: (path: string, oldValue: unknown, newValue: unknown) => void;
  onReset: (path: string) => void;
  onLockedClick: (path: string) => void;
}

export function FieldWidgetRenderer({ path, spec, error, onEdit, onReset, onLockedClick }: Props) {
  switch (spec.edit_widget) {
    case "text":
      return (
        <TextWidget
          path={path}
          currentValue={String(spec.current_value ?? "")}
          agentValue={String(spec.agent_suggested_value ?? "")}
          maxLength={spec.text_max_length}
          error={error}
          onEdit={onEdit}
          onReset={onReset}
        />
      );
    case "number":
      return (
        <NumberWidget
          path={path}
          currentValue={Number(spec.current_value ?? 0)}
          agentValue={Number(spec.agent_suggested_value ?? 0)}
          min={spec.number_min}
          max={spec.number_max}
          step={spec.number_step}
          error={error}
          onEdit={onEdit}
          onReset={onReset}
        />
      );
    case "toggle":
      return (
        <ToggleWidget
          path={path}
          currentValue={String(spec.current_value ?? "")}
          agentValue={String(spec.agent_suggested_value ?? "")}
          labels={spec.toggle_labels ?? { on: "ACTIVE", off: "PAUSED" }}
          error={error}
          onEdit={onEdit}
          onReset={onReset}
        />
      );
    case "locked_display":
      return (
        <LockedDisplayWidget
          path={path}
          display={spec.locked_display_current ?? String(spec.current_value ?? spec.agent_suggested_value ?? "")}
          lockReason={spec.lock_reason ?? "auto_generated"}
          onClick={onLockedClick}
        />
      );
  }
}
