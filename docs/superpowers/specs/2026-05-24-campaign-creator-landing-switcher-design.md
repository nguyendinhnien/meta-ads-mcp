# Campaign Creator Landing Switcher Design

Date: 2026-05-24
Status: proposed
Owner: Codex

## Goal

Upgrade Campaign Creator phase 1 so Analyzer-driven campaign drafts can be reviewed, edited, switched between summary and matrix views, and published through the existing queue workflow.

The existing Campaign Creator flow without `source_adset_ids` must keep working with the current configuration form, draft generation, edit modals, validation, and publish flow.

## Scope

In scope:

- Campaign Creator entry from Analyzer bulk action using `source_adset_ids` and `include_ads=1`.
- Campaign landing summary view matching `02a-campaign-landing-summary`.
- Campaign landing detail matrix view matching `02b-campaign-landing-detail-matrix`.
- A Summary / Detail Matrix switcher inside the campaign landing section.
- Full edit support for imported campaign draft campaign, adset, ad group, assets, status toggles, and budgets.
- Counter and publish payload alignment for active campaigns, active adsets, active ad groups, and selected assets.
- Regression safety for non-prefill Campaign Creator.

Out of scope for this iteration:

- Flow B Create Adset implementation.
- Analyzer API contract changes beyond using existing `source_adset_ids`.
- Approval Workflow changes.
- Backend queue API changes unless the existing payload exposes a blocking defect during verification.

## Current Behavior

The current page uses `viewCampaignId` for both landing selection and campaign detail state:

- `viewCampaignId = -1` renders the aggregate landing view.
- `viewCampaignId >= 0` renders a selected campaign detail view.

Analyzer import now redirects with `source_adset_ids` and imports adsets into `dataConfig.campaigns`. It lands on `viewCampaignId = -1`, but imported summary edit controls are partially hidden because some UI branches guard on `dataConfig.imported`.

Normal Campaign Creator without prefill builds drafts from `adsetConfig`, `adGroupConfig`, countries, budgets, and `generateCampaigns(...)`.

## Design Decision

Use the campaign draft as the source of truth.

For prefill/imported drafts, `dataConfig.campaigns[].adsets[].adGroups[]` is the canonical structure. Summary and Matrix both read from it. Edits in either view update it directly. Publish keeps using the existing `CreateQueue` path through `reFormatCampaigns()`.

The matrix is a derived controller, not a separate draft model. This avoids two states drifting apart.

## State Model

Add a view-mode state:

```ts
type LandingViewMode = "summary" | "matrix";
const [landingViewMode, setLandingViewMode] = useState<LandingViewMode>("summary");
```

Keep `viewCampaignId` for campaign selection only:

- `-1`: aggregate landing area, where Summary or Matrix can be shown.
- `>= 0`: selected campaign detail, if the old detail panel is still needed.

Use helper predicates:

```ts
const isPrefillDraft = (dataConfig: any) =>
  Boolean(dataConfig?.imported || dataConfig?.sourceAdsetIds?.length);
```

For phase 1, show the Summary / Matrix switcher only for prefill drafts. Normal non-prefill creator remains on the existing UI path.

## Data Flow

### Analyzer To Creator

Analyzer bulk action routes to:

```txt
/fb/campaign-creator/?workspaceCode=...&adAccountId=...&source_adset_ids=...&include_ads=1
```

Campaign Creator fetches source adsets, source campaign info, saved audience match, and assets for source ads. It creates one imported draft campaign with one adset per source adset and one or more ad groups per adset.

After import:

- `dataConfig.imported = true`
- `dataConfig.sourceAdsetIds = [...]`
- `viewCampaignId = -1`
- `landingViewMode = "summary"`
- `showPrefillOnboard = false`

### Summary View

Summary shows:

- Left campaign list and campaign status toggles.
- Campaign variation card with app, page, game, countries, objective, and budgets.
- Configuration card with restructure controls and total count copy.
- Ad Sets And Ads summary:
  - adset variation card with budgets and saved audiences.
  - ad group cards with thumbnails and edit/add/remove controls.

For imported drafts, summary edit handlers must update `dataConfig.campaigns`, not only `adGroupConfig.groups`.

### Matrix View

Matrix derives rows and columns from `dataConfig.campaigns`.

Rows:

- Each adset in the active draft campaign.
- Row label uses saved audience name, adset name, or targeting fallback.
- Row toggle maps to `adset.status`.
- Row edit opens the existing adset edit modal with a campaign/adset context.

Columns:

- Unique ad group batches across all adsets, keyed by a stable key when available and falling back to normalized ad group name plus asset codes.
- Column cards show batch name and thumbnails.

Cells:

- A cell is ON if the row adset contains an active matching ad group.
- A cell is OFF if the row adset has no matching ad group, or the group is paused.
- Toggling an existing cell changes `adGroup.status`.
- Toggling a missing cell ON clones the column template ad group into that adset.
- Editing a cell edits that specific ad group.

## Editing Rules

Edit context must be explicit:

```ts
type GroupEditTarget =
  | { type: "templateGroup"; groupIndex: number }
  | { type: "campaignAdGroup"; campaignIndex: number; adsetIndex: number; adGroupIndex: number };
```

Existing non-prefill handlers continue to use `templateGroup`.

Imported summary and matrix use `campaignAdGroup`.

Asset browser behavior:

- For template groups, keep current `adGroupConfig.groups` behavior and regenerate campaigns.
- For campaign ad groups, update only the targeted `campaigns[campaignIndex].adsets[adsetIndex].adGroups[adGroupIndex]`.
- Adding a new group in imported summary adds it to the selected adset or to every active adset only when the UI explicitly offers an "apply to all adsets" action.

Adset edit behavior:

- Existing `EditAdset` modal can be reused.
- For prefill aggregate summary, open with explicit campaign/adset context rather than relying on `viewCampaignId`.
- Update adset name, budget, saved audience/targeting fields supported by the modal.

Campaign edit behavior:

- Existing `EditCampaign` modal can be reused for campaign note/name updates.
- Overall config edits still go through existing `handleUpdateConfig` for non-prefill.
- Prefill campaign-level edits must preserve imported adsets and ad groups.

## Counters And Validation

Create one counter helper used by UI, validation, and publish preview:

```ts
getCampaignCreatorCounters(dataConfig) => {
  totalCampaigns,
  totalAdsets,
  totalAds,
  totalCampaignBudget,
  totalAdsetBudget,
  totalDailyBudget
}
```

Rules:

- Count only `campaign.status === "ACTIVE"`.
- Count only `adset.status === "ACTIVE"`.
- Count only `adGroup.status === "ACTIVE"`.
- Count only assets from active ad groups.
- Ignore empty ad groups.

`validPublish()` must use the same rules. The publish button should not enable when there are zero active adsets or zero active ads.

## Publish

Keep `CreateQueue`, `handleCopyNow`, and `doCreateQueueFacebook`.

Update `reFormatCampaigns()` so imported and non-imported payloads follow the same active filtering:

- active campaigns only.
- active adsets only.
- active ad groups only.
- ad groups with at least one asset only.
- CBO campaigns omit adset budget.
- ABO adsets include adset budget.

This ensures matrix toggles are reflected in the queue payload.

## Non-Prefill Safety

When URL has no `source_adset_ids`:

- Do not run import effect.
- Do not set `dataConfig.imported`.
- Do not show the Summary / Matrix switcher in phase 1.
- Keep `handleUpdateConfig`, `adsetConfig`, `adGroupConfig`, and `generateCampaigns(...)` behavior unchanged.
- Existing add/remove/edit group actions continue to operate on template groups and regenerate campaigns.

Any helper introduced for counters or persistence must be backward-compatible with the current data shape.

## Implementation Plan

1. Run GitNexus impact analysis for every code symbol that will be edited.
2. Add `landingViewMode` and `isPrefillDraft`.
3. Add shared draft persistence helper so updates consistently call `setDataConfig` and persist to `keys.creator`.
4. Add counter helper and replace duplicated counter calculations only where needed.
5. Introduce explicit edit targets for group/adset edit flows.
6. Re-enable imported summary controls by routing them to campaign draft handlers.
7. Add Summary / Matrix switcher for prefill drafts.
8. Build derived matrix rows, columns, and cell actions from `dataConfig.campaigns`.
9. Align `reFormatCampaigns()` and `validPublish()` with active filtering.
10. Run typecheck and targeted manual QA.

## QA Plan

Manual and automated checks:

- Normal Campaign Creator URL without `source_adset_ids` still opens the original creation flow.
- Normal flow can add/edit/remove ad groups and regenerate campaigns.
- Analyzer redirect imports source adsets and lands in Summary.
- Summary edit of imported ad group updates thumbnails and counters.
- Matrix switch preserves all Summary edits.
- Row OFF reduces adset and ad counters.
- Cell OFF reduces ad counters and publish payload.
- Cell ON for a missing combo clones the batch into that adset.
- Publish payload contains only active campaigns, adsets, ad groups, and assets.
- Clear drafts removes imported draft state and does not leave stale query params.

Required commands:

```sh
npx tsc --noEmit --pretty false
```

If the local app can run cleanly, also verify the imported campaign route in-browser after implementation.

## Risks

- The current `home.tsx` file is large and mixes import, rendering, editing, counters, and publish formatting. The implementation should keep changes small and extract only low-risk helpers that directly support this feature.
- Imported edit currently conflicts with template-group edit assumptions. Explicit edit targets are the key mitigation.
- Matrix columns need a stable key. If upstream data lacks `batchId`, use normalized name plus sorted asset codes as a fallback.

## Approval Gate

Implementation starts only after this spec is reviewed and approved.
