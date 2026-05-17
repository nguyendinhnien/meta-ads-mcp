import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { EditableFieldsGroups, extractCommonAdsetFields } from "./EditableFieldsGroups";
import type { EditableFieldSpec, FieldPath } from "../../global-chat-contract";

// Stub the hook so tests don't issue real network calls. Returns the asset
// code as both name + thumb so existing assertions on `creative_a` / etc.
// land synchronously without an awaited resolve.
vi.mock("./use-asset-detail", () => ({
  useAssetDetail: (assetCode: string | null | undefined) =>
    assetCode
      ? {
          asset: { assetCode, assetName: assetCode, assetType: "image", thumbPathFull: "", videoThumbnailPathFull: "", filePathFull: "" },
          loading: false,
          error: null,
        }
      : { asset: null, loading: false, error: null },
}));

function field(partial: Partial<EditableFieldSpec> = {}): EditableFieldSpec {
  return {
    edit_widget: "text",
    agent_suggested_value: "default",
    ...partial,
  };
}

const noop = () => {};

describe("EditableFieldsGroups", () => {
  it("does not expose campaign auto-name override by default", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].name": field({
            edit_widget: "locked_display",
            lock_reason: "auto_generated",
            locked_display_current: "auto-campaign-name",
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );

    expect(screen.getByText("auto-campaign-name")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /edit campaign name/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Override sẽ áp dụng khi/i)).not.toBeInTheDocument();
  });

  it("preserves auto-name override UI when explicitly enabled", () => {
    render(
      <EditableFieldsGroups
        allowAutoNameOverride
        fields={{
          "campaigns[0].name": field({
            edit_widget: "locked_display",
            lock_reason: "auto_generated",
            locked_display_current: "auto-campaign-name",
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /edit campaign name/i }));
    const input = screen.getByRole("textbox", { name: /edit campaign name/i });
    fireEvent.change(input, { target: { value: "manual campaign name" } });
    fireEvent.click(screen.getByRole("button", { name: /save/i }));
    expect(screen.getByText(/Override sẽ áp dụng khi/i)).toBeInTheDocument();
  });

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

  it("replaces campaign header with campaign_id and renders deeplink when scope is available", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].status": field({ edit_widget: "toggle", agent_suggested_value: true }),
        }}
        campaignId="120236646734630705"
        campaignCode="campaign_sbxt54cikbq5yzkmw1gftux3t"
        workspaceCode="workspace_xd6ydywv6xk6wgyth9r5wson7"
        adAccountId="301031781327416"
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );

    expect(screen.getByText("120236646734630705")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /open campaign in campaign manage/i });
    const href = link.getAttribute("href") ?? "";
    expect(href).toContain("/fb/campaign-manage");
    expect(href).toContain("campaignCode=campaign_sbxt54cikbq5yzkmw1gftux3t");
    expect(href).toContain("workspaceCode=workspace_xd6ydywv6xk6wgyth9r5wson7");
    expect(href).toContain("adAccountId=301031781327416");
    expect(href).toContain("action=edit");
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
    // Campaign block renders as inline strip (no per-row labels).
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

  it("renders duplicate action for adsets with source refs", () => {
    const onDuplicateAdset = vi.fn();
    const ref = { index: 0, source_adset_id: "adset_1", source_campaign_id: "camp_1" };
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].adset_id": field({ edit_widget: "text", agent_suggested_value: "adset_1" }),
          "adsets[0].status": field({ edit_widget: "toggle", agent_suggested_value: true }),
        }}
        fieldErrors={{}}
        adsetDuplicateRefs={[ref]}
        onDuplicateAdset={onDuplicateAdset}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /duplicate adset #1/i }));

    expect(onDuplicateAdset).toHaveBeenCalledWith(ref);
  });

  it("disables duplicate action when adset source refs are missing", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].status": field({ edit_widget: "toggle", agent_suggested_value: true }),
        }}
        fieldErrors={{}}
        adsetDuplicateRefs={[{ index: 0 }]}
        onDuplicateAdset={noop}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );

    expect(screen.getByRole("button", { name: /missing source id for adset #1/i })).toBeDisabled();
  });

  it("auto_generated fields hide behind reveal footer with 'reveal' copy", () => {
    // campaigns[N].name is intentionally promoted out of the auto bucket
    // (see EditableAutoNameRow), so this test exercises the generic auto
    // reveal via an adset-level auto field instead.
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: 50 }),
          "adsets[0].name": field({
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
    // Use adset bucket so the dl render path is exercised (campaign now
    // uses an inline strip without per-row labels).
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: null }),
          "adsets[0].status": field({ edit_widget: "toggle", agent_suggested_value: true }),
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
    // Use adset bucket — campaign block strip renders locked rows but skips
    // dt/dd labels, so this assertion targets the dl path.
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].some_locked_field": field({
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
    expect(screen.getByText(/some locked field/i)).toBeInTheDocument();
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
    // Diff visualization only fires inside the dl row path, which adset
    // tier still uses; the campaign strip intentionally renders single
    // tokens without diffing (rebuild flow handles edit semantics).
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].daily_budget": field({
            edit_widget: "number",
            current_value: 8000,
            agent_suggested_value: 5000,
          }),
        }}
        fieldErrors={{}}
        changedPaths={["adsets[0].daily_budget"]}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    const row = screen.getByText("Daily budget").closest("div");
    expect(row).toBeTruthy();
    if (row) {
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

  it("nested-shape ads with shared ad index 0 across 3 adsets each render under their own parent", () => {
    // Reproduces the "tạo camp 3 adset, mỗi adset 1 ad" shape: BE emits each
    // ad as `adsets[N].ads[0].…`, so all three ads share local index 0 but
    // belong to distinct parent adsets.
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "adsets[1].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "adsets[2].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "adsets[0].ads[0].creative_ref": field({ edit_widget: "text", agent_suggested_value: "creative_a" }),
          "adsets[1].ads[0].creative_ref": field({ edit_widget: "text", agent_suggested_value: "creative_b" }),
          "adsets[2].ads[0].creative_ref": field({ edit_widget: "text", agent_suggested_value: "creative_c" }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    // Each ad's creative_ref must render — none should be lost to bucket
    // collision. AdSummaryRow surfaces the code as both the resolved name
    // (mocked) and the mono sub-line, so each value appears at least twice.
    expect(screen.getAllByText("creative_a").length).toBeGreaterThan(0);
    expect(screen.getAllByText("creative_b").length).toBeGreaterThan(0);
    expect(screen.getAllByText("creative_c").length).toBeGreaterThan(0);
    // Three adsets ⇒ three nested "Ads · 1" sub-headers (one per parent).
    expect(screen.getAllByText(/Ads\s*·\s*1/).length).toBe(3);
    // No standalone Ads section at the top level — orphan section should be empty.
    expect(screen.queryByText(/Ads\s*·\s*0/)).not.toBeInTheDocument();
  });

  it("campaign-scoped ads (campaigns[X].ads[M]) map 1:1 to adsets[M] and render nested", () => {
    // BE shape observed for "tạo 3 adset, mỗi adset 1 ad" — ads live at the
    // campaign envelope (no `adsets[N]` segment), with ad index M expected
    // to land under `adsets[M]`.
    render(
      <EditableFieldsGroups
        fields={{
          "campaigns[0].adsets[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "campaigns[0].adsets[1].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "campaigns[0].adsets[2].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "campaigns[0].ads[0].creative_ref": field({ edit_widget: "text", agent_suggested_value: "creative_a" }),
          "campaigns[0].ads[1].creative_ref": field({ edit_widget: "text", agent_suggested_value: "creative_b" }),
          "campaigns[0].ads[2].creative_ref": field({ edit_widget: "text", agent_suggested_value: "creative_c" }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    // All three creatives must land under the adsets section, not in a
    // standalone Ads · 3 fallback.
    expect(screen.getAllByText("creative_a").length).toBeGreaterThan(0);
    expect(screen.getAllByText("creative_b").length).toBeGreaterThan(0);
    expect(screen.getAllByText("creative_c").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Ads\s*·\s*1/).length).toBe(3);
    // Standalone Ads · 3 section must NOT render — that was the regression.
    expect(screen.queryByText(/Ads\s*·\s*3/)).not.toBeInTheDocument();
  });

  it("hoists uniform adset fields into 'all share' strip and drops them from per-adset rows", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "adsets[0].status": field({ edit_widget: "toggle", agent_suggested_value: true }),
          "adsets[0].optimization_goal": field({ agent_suggested_value: "APP_INSTALLS" }),
          "adsets[0].saved_audience_id": field({ agent_suggested_value: "aud_a" }),
          "adsets[1].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "adsets[1].status": field({ edit_widget: "toggle", agent_suggested_value: true }),
          "adsets[1].optimization_goal": field({ agent_suggested_value: "APP_INSTALLS" }),
          "adsets[1].saved_audience_id": field({ agent_suggested_value: "aud_b" }),
          "adsets[2].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "adsets[2].status": field({ edit_widget: "toggle", agent_suggested_value: true }),
          "adsets[2].optimization_goal": field({ agent_suggested_value: "APP_INSTALLS" }),
          "adsets[2].saved_audience_id": field({ agent_suggested_value: "aud_c" }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    // Header strip renders "all share" + the three uniform display values once.
    expect(screen.getByText(/shared:/i)).toBeInTheDocument();
    expect(screen.getAllByText("Active")).toHaveLength(1);
    expect(screen.getAllByText("$50")).toHaveLength(1);
    expect(screen.getAllByText("APP_INSTALLS")).toHaveLength(1);
    // Per-adset rows still render the differentiator (audience).
    expect(screen.getByText("aud_a")).toBeInTheDocument();
    expect(screen.getByText("aud_b")).toBeInTheDocument();
    expect(screen.getByText("aud_c")).toBeInTheDocument();
  });

  it("does NOT render hoist strip when adsets have differing budgets (vary_budget mode)", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "adsets[0].status": field({ edit_widget: "toggle", agent_suggested_value: true }),
          "adsets[1].daily_budget": field({ edit_widget: "number", agent_suggested_value: 10000 }),
          "adsets[1].status": field({ edit_widget: "toggle", agent_suggested_value: true }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    // Status is uniform → hoist strip renders.
    expect(screen.getByText(/shared:/i)).toBeInTheDocument();
    // Budget differs → still rendered per adset.
    expect(screen.getByText("$50")).toBeInTheDocument();
    expect(screen.getByText("$100")).toBeInTheDocument();
  });

  it("single-adset preview never renders hoist strip", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "adsets[0].status": field({ edit_widget: "toggle", agent_suggested_value: true }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    expect(screen.queryByText(/shared:/i)).not.toBeInTheDocument();
  });

  it("nested-shape ads with shared index render distinct thumbnails per parent adset", () => {
    render(
      <EditableFieldsGroups
        fields={{
          "adsets[0].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "adsets[1].daily_budget": field({ edit_widget: "number", agent_suggested_value: 5000 }),
          "adsets[0].ads[0].creative_ref": field({ edit_widget: "text", agent_suggested_value: "asset_a" }),
          "adsets[0].ads[0].creative_thumb_url": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: "https://cdn/a.jpg",
            agent_suggested_value: null,
          }),
          "adsets[1].ads[0].creative_ref": field({ edit_widget: "text", agent_suggested_value: "asset_b" }),
          "adsets[1].ads[0].creative_thumb_url": field({
            edit_widget: "locked_display",
            lock_reason: "structural_field",
            locked_display_current: "https://cdn/b.jpg",
            agent_suggested_value: null,
          }),
        }}
        fieldErrors={{}}
        onEdit={noop}
        onReset={noop}
        onLockedClick={noop}
      />,
    );
    const thumbA = screen.getByRole("img", { name: /creative asset_a/i });
    const thumbB = screen.getByRole("img", { name: /creative asset_b/i });
    expect(thumbA).toHaveAttribute("src", "https://cdn/a.jpg");
    expect(thumbB).toHaveAttribute("src", "https://cdn/b.jpg");
  });
});

describe("extractCommonAdsetFields", () => {
  function makeBucket(rowsByIndex: Record<number, Array<[FieldPath, EditableFieldSpec]>>) {
    const main = new Map<number, Array<[FieldPath, EditableFieldSpec]>>();
    for (const [k, v] of Object.entries(rowsByIndex)) {
      main.set(Number(k), v);
    }
    return { main, auto: [] as Array<[FieldPath, EditableFieldSpec]> };
  }

  it("returns [] when only one adset is present", () => {
    const b = makeBucket({
      0: [["adsets[0].status", field({ edit_widget: "toggle", agent_suggested_value: true })]],
    });
    expect(extractCommonAdsetFields(b)).toEqual([]);
  });

  it("hoists Status when ACTIVE across all 3 adsets", () => {
    const status = field({ edit_widget: "toggle", agent_suggested_value: true });
    const b = makeBucket({
      0: [["adsets[0].status", status]],
      1: [["adsets[1].status", status]],
      2: [["adsets[2].status", status]],
    });
    const out = extractCommonAdsetFields(b);
    expect(out).toHaveLength(1);
    expect(out[0].suffix).toBe("status");
    expect(out[0].label).toBe("Status");
    expect(out[0].display).toBe("Active");
  });

  it("does NOT hoist when displays differ across adsets", () => {
    const b = makeBucket({
      0: [["adsets[0].daily_budget", field({ edit_widget: "number", agent_suggested_value: 50 })]],
      1: [["adsets[1].daily_budget", field({ edit_widget: "number", agent_suggested_value: 100 })]],
      2: [["adsets[2].daily_budget", field({ edit_widget: "number", agent_suggested_value: 200 })]],
    });
    expect(extractCommonAdsetFields(b)).toEqual([]);
  });

  it("never hoists saved_audience_id even when uniform", () => {
    const aud = field({
      edit_widget: "locked_display",
      lock_reason: "structural_field",
      agent_suggested_value: "23850639857340704",
    });
    const b = makeBucket({
      0: [["adsets[0].saved_audience_id", aud]],
      1: [["adsets[1].saved_audience_id", aud]],
    });
    expect(extractCommonAdsetFields(b)).toEqual([]);
  });

  it("does NOT hoist a field that's missing on some adset", () => {
    const b = makeBucket({
      0: [["adsets[0].optimization_goal", field({ agent_suggested_value: "APP_INSTALLS" })]],
      1: [["adsets[1].optimization_goal", field({ agent_suggested_value: "APP_INSTALLS" })]],
      2: [], // adset[2] missing the field
    });
    expect(extractCommonAdsetFields(b)).toEqual([]);
  });

  it("hoists multiple uniform fields together (vary_audience canonical case)", () => {
    const status = field({ edit_widget: "toggle", agent_suggested_value: true });
    const goal = field({ agent_suggested_value: "APP_INSTALLS" });
    const budget = field({ edit_widget: "number", agent_suggested_value: 50 });
    const b = makeBucket({
      0: [
        ["adsets[0].status", status],
        ["adsets[0].optimization_goal", goal],
        ["adsets[0].daily_budget", budget],
        ["adsets[0].saved_audience_id", field({ agent_suggested_value: "aud_a" })],
      ],
      1: [
        ["adsets[1].status", status],
        ["adsets[1].optimization_goal", goal],
        ["adsets[1].daily_budget", budget],
        ["adsets[1].saved_audience_id", field({ agent_suggested_value: "aud_b" })],
      ],
      2: [
        ["adsets[2].status", status],
        ["adsets[2].optimization_goal", goal],
        ["adsets[2].daily_budget", budget],
        ["adsets[2].saved_audience_id", field({ agent_suggested_value: "aud_c" })],
      ],
    });
    const suffixes = extractCommonAdsetFields(b).map((f) => f.suffix).sort();
    expect(suffixes).toEqual(["daily_budget", "optimization_goal", "status"]);
  });

  it("skips empty '—' uniform values (locked field with no value)", () => {
    const empty = field({
      edit_widget: "locked_display",
      lock_reason: "structural_field",
      agent_suggested_value: null,
    });
    const b = makeBucket({
      0: [["adsets[0].some_locked_field", empty]],
      1: [["adsets[1].some_locked_field", empty]],
    });
    expect(extractCommonAdsetFields(b)).toEqual([]);
  });
});
