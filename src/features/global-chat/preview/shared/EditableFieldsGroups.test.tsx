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

  it("campaign daily_budget falls back to sum of adset budgets when campaign value is empty", () => {
    render(
      <EditableFieldsGroups
        fields={{
          // Campaign value is empty — budget lives at adset tier.
          "campaigns[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: null }),
          "adsets[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "adsets[1].daily_budget": field({ edit_widget: "number", agent_suggested_value: 3000 }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    // Campaign section: Daily budget shows $80 (sum of 5000 + 3000 cents).
    expect(screen.getByText("$80")).toBeInTheDocument();
    // Adset tier still shows individual budgets.
    expect(screen.getByText("$50")).toBeInTheDocument();
    expect(screen.getByText("$30")).toBeInTheDocument();
  });

  it("nested-shape adset budgets roll up into the matching campaign", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: null }),
          "campaigns[0].adsets[0].daily_budget": field({
            edit_widget: "number",
            agent_suggested_value: 4000,
          }),
          "campaigns[0].adsets[1].daily_budget": field({
            edit_widget: "number",
            agent_suggested_value: 6000,
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.getByText("$100")).toBeInTheDocument();
  });

  it("drops empty non-locked rows — BE emits field but value lives elsewhere", () => {
    render(
      <EditableFieldsGroups
        fields={{
          // Campaign has no budget because it lives on the adset — drop.
          "campaigns[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: null }),
          "campaigns[0].status": field({ edit_widget: "toggle", agent_suggested_value: true }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.queryByText("Daily budget")).not.toBeInTheDocument();
    expect(screen.getByText("Status")).toBeInTheDocument();
  });

  it("keeps empty rows when the field is locked (empty + lock is still signal)", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].objective": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: undefined,
            agent_suggested_value: null,
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.getByText("Objective")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("adset daily_budget under nested path renders as currency ($50, not 5,000)", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].adsets[0].daily_budget": field({
            edit_widget: "number",
            agent_suggested_value: 5000,
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.getByText("$50")).toBeInTheDocument();
    expect(screen.queryByText("5,000")).not.toBeInTheDocument();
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

  it("nested-shape creative_thumb_url path still renders the thumbnail", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].adsets[0].ads[0].creative_ref": field({
            edit_widget: "text",
            agent_suggested_value: "asset_nested",
          }),
          "campaigns[0].adsets[0].ads[0].creative_thumb_url": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: "https://cdn/nested.jpg",
            agent_suggested_value: null,
          }),
          "campaigns[0].adsets[0].ads[0].creative_media_type": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: "video",
            agent_suggested_value: null,
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    const thumb = screen.getByRole("img", { name: /creative asset_nested/i });
    expect(thumb).toHaveAttribute("src", "https://cdn/nested.jpg");
    expect(screen.getByTestId("video-play-overlay-0")).toBeInTheDocument();
  });

  it("renders a thumbnail on the creative_ref row when creative_thumb_url is present", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "ads[0].creative_ref": field({
            edit_widget: "text",
            agent_suggested_value: "asset_abc",
          }),
          "ads[0].creative_thumb_url": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: "https://cdn/thumb.jpg",
            agent_suggested_value: null,
          }),
          "ads[0].creative_media_type": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: "image",
            agent_suggested_value: null,
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    const thumb = screen.getByRole("img", { name: /creative asset_abc/i });
    expect(thumb).toHaveAttribute("src", "https://cdn/thumb.jpg");
  });

  it("overlays a play icon when creative_media_type is video", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "ads[0].creative_ref": field({
            edit_widget: "text",
            agent_suggested_value: "asset_vid",
          }),
          "ads[0].creative_thumb_url": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: "https://cdn/poster.jpg",
            agent_suggested_value: null,
          }),
          "ads[0].creative_media_type": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: "video",
            agent_suggested_value: null,
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.getByTestId("video-play-overlay-0")).toBeInTheDocument();
  });

  it("creative_thumb_url and creative_media_type do not render as their own labeled rows", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "ads[0].creative_ref": field({
            edit_widget: "text",
            agent_suggested_value: "asset_abc",
          }),
          "ads[0].creative_thumb_url": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: "https://cdn/thumb.jpg",
            agent_suggested_value: null,
          }),
          "ads[0].creative_media_type": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: "image",
            agent_suggested_value: null,
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.queryByText(/creative thumb url/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/creative media type/i)).not.toBeInTheDocument();
  });

  it("creative_ref without thumb URL falls back to code-only row (no img element)", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "ads[0].creative_ref": field({
            edit_widget: "text",
            agent_suggested_value: "asset_abc",
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("asset_abc")).toBeInTheDocument();
  });

  it("empty creative_thumb_url (EDIT artifact sprint-1) falls back to code-only row", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "ads[0].creative_ref": field({
            edit_widget: "text",
            agent_suggested_value: "asset_abc",
          }),
          "ads[0].creative_thumb_url": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: "",
            agent_suggested_value: null,
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
