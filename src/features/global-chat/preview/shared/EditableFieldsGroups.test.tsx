import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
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
  it("groups fields by entity and labels counts (adsets/ads get index count)", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: 50 }),
          "adsets[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: 50 }),
          "adsets[1].daily_budget": field({ edit_widget: "number", agent_suggested_value: 100 }),
          "ads[0].creative_ref": field({ edit_widget: "text", agent_suggested_value: "pack_a" }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.getByText(/^Campaign$/)).toBeInTheDocument();
    expect(screen.getByText(/Adsets\s*·\s*2/)).toBeInTheDocument();
    expect(screen.getByText(/Ads\s*·\s*1/)).toBeInTheDocument();
  });

  it("renders values with human labels + currency formatting (cents → $X)", () => {
    render(
      <EditableFieldsGroups
        fields={{
          // BE stores daily_budget in minor currency units (5000 cents = $50).
          "campaigns[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "campaigns[0].status": field({ edit_widget: "toggle", agent_suggested_value: true }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.getByText("Daily budget")).toBeInTheDocument();
    expect(screen.getByText("Status")).toBeInTheDocument();
    expect(screen.getByText("$50")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.queryByText("campaigns[0].daily_budget")).not.toBeInTheDocument();
  });

  it("adset index labels appear when multiple adsets present", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].status": field({ edit_widget: "toggle", agent_suggested_value: true }),
          "adsets[1].status": field({ edit_widget: "toggle", agent_suggested_value: false }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText("#2")).toBeInTheDocument();
  });

  it("auto_generated fields hide behind reveal footer with 'reveal' copy", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: 50 }),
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
    expect(screen.queryByText("auto-gen-name-xxx")).not.toBeInTheDocument();
    const reveal = screen.getByRole("button", { name: /1 auto-generated field/i });
    fireEvent.click(reveal);
    expect(screen.getByText("auto-gen-name-xxx")).toBeInTheDocument();
  });

  it("locked fields render lock icon inline", () => {
    render(
      <EditableFieldsGroups
        fields={{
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
    expect(screen.getByText("OUTCOME_APP_PROMOTION")).toBeInTheDocument();
    expect(screen.getAllByTestId("lock-icon").length).toBeGreaterThan(0);
  });

  it("changedPaths render value as diff: old → new (currency-formatted)", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].daily_budget": field({
            edit_widget: "number",
            current_value: 8000,
            agent_suggested_value: 5000,
          }),
        }}
        fieldErrors={{}}
        changedPaths={["campaigns[0].daily_budget"]}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    const row = screen.getByText("Daily budget").closest("div");
    expect(row).toBeTruthy();
    if (row) {
      // agent_suggested (5000 cents) and current (8000 cents) both formatted.
      expect(within(row as HTMLElement).getByText("$50")).toBeInTheDocument();
      expect(within(row as HTMLElement).getByText("$80")).toBeInTheDocument();
      expect(within(row as HTMLElement).getByText("→")).toBeInTheDocument();
    }
  });
});
