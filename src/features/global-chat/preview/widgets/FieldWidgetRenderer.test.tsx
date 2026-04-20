import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { FieldWidgetRenderer } from "./FieldWidgetRenderer";
import type { EditableFieldSpec } from "../../global-chat-contract";

function spec(overrides: Partial<EditableFieldSpec>): EditableFieldSpec {
  return {
    edit_widget: "text",
    current_value: "",
    agent_suggested_value: "",
    ...overrides,
  };
}

describe("FieldWidgetRenderer", () => {
  it("dispatches to TextWidget for edit_widget=text", () => {
    render(
      <FieldWidgetRenderer
        path="a.name"
        spec={spec({ edit_widget: "text", current_value: "name-x", agent_suggested_value: "name-x" })}
        onEdit={vi.fn()}
        onReset={vi.fn()}
        onLockedClick={vi.fn()}
      />,
    );
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("dispatches to NumberWidget for edit_widget=number", () => {
    render(
      <FieldWidgetRenderer
        path="a.budget"
        spec={spec({ edit_widget: "number", current_value: 50, agent_suggested_value: 50 })}
        onEdit={vi.fn()}
        onReset={vi.fn()}
        onLockedClick={vi.fn()}
      />,
    );
    expect(screen.getByRole("spinbutton")).toBeInTheDocument();
  });

  it("dispatches to ToggleWidget for edit_widget=toggle", () => {
    render(
      <FieldWidgetRenderer
        path="a.status"
        spec={spec({
          edit_widget: "toggle",
          current_value: "ACTIVE",
          agent_suggested_value: "ACTIVE",
          toggle_labels: { on: "ACTIVE", off: "PAUSED" },
        })}
        onEdit={vi.fn()}
        onReset={vi.fn()}
        onLockedClick={vi.fn()}
      />,
    );
    expect(screen.getByRole("switch")).toBeInTheDocument();
  });

  it("dispatches to LockedDisplayWidget for edit_widget=locked_display", () => {
    render(
      <FieldWidgetRenderer
        path="a.objective"
        spec={spec({
          edit_widget: "locked_display",
          current_value: "APP_INSTALLS",
          agent_suggested_value: "APP_INSTALLS",
          lock_reason: "structural_field",
          locked_display_current: "APP_INSTALLS",
        })}
        onEdit={vi.fn()}
        onReset={vi.fn()}
        onLockedClick={vi.fn()}
      />,
    );
    expect(screen.getByTestId("lock-icon")).toBeInTheDocument();
  });
});
