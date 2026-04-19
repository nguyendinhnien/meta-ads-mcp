import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EditableFieldsGroups } from "./EditableFieldsGroups";
import type { EditableFieldSpec } from "../../global-chat-contract";

function field(partial: Partial<EditableFieldSpec> = {}): EditableFieldSpec {
  return {
    edit_widget: "text",
    agent_suggested_value: "default",
    ...partial,
  };
}

const noop = () => {};

describe("EditableFieldsGroups", () => {
  it("groups fields by path prefix — campaigns/adsets/ads", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].daily_budget": field({ edit_widget: "number" }),
          "adsets[0].daily_budget": field({ edit_widget: "number" }),
          "adsets[0].status": field({ edit_widget: "toggle" }),
          "ads[0].creative_ref": field({ edit_widget: "text" }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.getByText(/Campaign\s+·\s+1 field/i)).toBeInTheDocument();
    expect(screen.getByText(/Adsets\s+·\s+2 fields/i)).toBeInTheDocument();
    expect(screen.getByText(/Ads\s+·\s+1 field/i)).toBeInTheDocument();
  });

  it("Campaign group is expanded by default; Adsets + Ads collapsed", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].daily_budget": field({ edit_widget: "number" }),
          "adsets[0].status": field({ edit_widget: "toggle" }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.getByText("campaigns[0].daily_budget")).toBeInTheDocument();
    expect(screen.queryByText("adsets[0].status")).not.toBeInTheDocument();
  });

  it("click group header toggles expansion", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].status": field({ edit_widget: "toggle" }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.queryByText("adsets[0].status")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Adsets/i }));
    expect(screen.getByText("adsets[0].status")).toBeInTheDocument();
  });

  it("auto_generated fields hide behind reveal footer", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].daily_budget": field({ edit_widget: "number" }),
          "campaigns[0].name": field({
            edit_widget: "locked_display",
            lock_reason: "auto_generated",
            locked_display_current: "auto-gen-name-xxx",
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.queryByText("campaigns[0].name")).not.toBeInTheDocument();
    const reveal = screen.getByRole("button", { name: /1 auto-generated field/i });
    fireEvent.click(reveal);
    expect(screen.getByText("campaigns[0].name")).toBeInTheDocument();
  });

  it("edit_via_chat + structural_field remain visible in main list", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].budget": field({
            edit_widget: "locked_display",
            lock_reason: "edit_via_chat",
            locked_display_current: "$50",
          }),
          "campaigns[0].objective": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: "OUTCOME_APP_PROMOTION",
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.getByText("campaigns[0].budget")).toBeInTheDocument();
    expect(screen.getByText("campaigns[0].objective")).toBeInTheDocument();
  });

  it("renders DiffDisplay for paths listed in changedPaths prop", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].daily_budget": field({
            edit_widget: "number",
            current_value: 80,
            agent_suggested_value: 50,
          }),
        }}
        fieldErrors={{}}
        changedPaths={["campaigns[0].daily_budget"]}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.getByText(/50/)).toBeInTheDocument();
    expect(screen.getByText(/80/)).toBeInTheDocument();
  });
});
