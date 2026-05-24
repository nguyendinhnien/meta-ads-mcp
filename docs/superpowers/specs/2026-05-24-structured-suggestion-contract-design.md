# Structured Suggestion Contract Design

Date: 2026-05-24
Status: proposed
Owner: Codex

## Goal

Define the Phase 2 contract between Analyzer and Campaign Creator so FE no longer depends on parsing markdown adset tokens for campaign creation.

Phase 2 keeps the successful Phase 1 publish path:

- Campaign Creator still imports/fetches source Facebook adsets and ads.
- Each suggestion represents one creative batch from one source adset under one source campaign.
- `sourceAdsetId` remains the audience/adset anchor.
- `sourceAdIds` remains the creative anchor.
- `sourceCampaignId` remains the base campaign context anchor.
- Publish still goes through the existing Campaign Creator queue flow.

## Phase 2 Scope

In scope:

- Backend/Analyzer returns structured `suggestions[]` alongside the existing markdown `insights`.
- Analyzer FE renders/selects structured suggestions when `suggestions[]` is available.
- User can select one or many suggestions and click `Create Campaign`.
- FE validates selected suggestions before navigation:
  - same `workspaceCode`
  - same `targetAdAccountId`
  - each suggestion has `sourceCampaignId`
  - each suggestion has `sourceAdsetId`
  - each suggestion has at least one `sourceAdId`
- Campaign Creator imports selected suggestions:
  - fetches base campaign info from `sourceCampaignId`
  - fetches adset/audience/targeting from `sourceAdsetId`
  - fetches creative assets from `sourceAdIds`
  - builds summary and matrix from selected suggestion pairs
- Campaign Creator keeps supporting the Phase 1 `source_adset_ids` fallback path.
- Publish continues through the existing `CreateQueue` flow.

Out of scope:

- Create Adset flow.
- Replacing the approval workflow.
- Requiring Analyzer to emit full audience objects.
- Requiring Analyzer to emit full asset objects.
- Requiring Backend to pre-create a campaign draft.
- Creating or enforcing a canonical batch taxonomy in DB.
- Removing markdown insights.

## Decision

`batchName` applies only to the creative group represented by `sourceAdIds`.

It does not apply to the adset row. Adset row identity and display are derived from `sourceAdsetId` via fetched adset detail:

- row key: `sourceAdsetId`
- row label: fetched `adset.name`, with saved audience name as supporting metadata when available
- targeting/audience: fetched from `adset.data_json.targeting` and `adset.data_json.saved_audience`

Creative column identity and display are derived from `sourceAdIds`:

- column key: `creativeGroupKey`
- column label: `batchName`
- column creatives/assets: fetched from each source ad id

## Contract

Analyzer should return a structured payload alongside, or instead of, the existing markdown string.

```ts
type AnalyzerCampaignSuggestion = {
  suggestionId: string;
  workspaceCode: string;
  targetAdAccountId: string;

  sourceCampaignId: string;
  sourceAdsetId: string;
  sourceAdIds: string[];

  reason: string;

  batchName?: string;
  creativeGroupKey?: string;
};

type GenerateInsightResponseDto = {
  success: boolean;
  insights: string | null;
  suggestions?: AnalyzerCampaignSuggestion[];
  trace_id?: string | null;
  tool_calls?: any[];
  evidence_summary?: Record<string, any>;
};
```

Required for Phase 2:

- `suggestionId`
- `workspaceCode`
- `targetAdAccountId`
- `sourceCampaignId`
- `sourceAdsetId`
- `sourceAdIds`
- `reason`

Optional:

- `batchName`
- `creativeGroupKey`

## Field Mapping

| Field | Meaning | Source |
|---|---|---|
| `suggestionId` | Stable id for this recommendation cell | Analyzer |
| `workspaceCode` | Workspace to open Campaign Creator in | Analyzer/current dashboard scope |
| `targetAdAccountId` | Ad account to publish into | Analyzer/current dashboard scope |
| `sourceCampaignId` | Parent campaign/base campaign anchor | Existing campaign platform id |
| `sourceAdsetId` | Audience/adset row anchor | Existing adset platform id |
| `sourceAdIds` | Creative group column anchor | Existing ad platform ids |
| `reason` | Human-readable insight reason | Analyzer |
| `batchName` | Display name for `sourceAdIds` group only | Analyzer preferred, FE fallback allowed |
| `creativeGroupKey` | Stable key for matrix column | Analyzer preferred, FE fallback allowed |

## FE Derivation Rules

Campaign Creator can fetch missing display details using existing APIs:

- `sourceCampaignId` -> `getFbCampaignCreator` or campaign detail from adset import path
- `sourceAdsetId` -> `getListAdsets` and `getFbCampaignCreator`
- `sourceAdIds[]` -> `getFbListAds({ adId, getAsset: true })`

When `batchName` is missing:

1. Fetch source adset detail and source ad details.
2. Prefer the last meaningful segment of fetched `adset.name`.
3. If that segment is empty, too generic, or too short, derive common prefix from fetched ad names.
4. Remove common variant suffixes from ad names before deriving prefix:
   - `#1`, `#02`
   - `_01`, `- 01`, `(1)`
   - `v1`, `v02`, `ver 1`
   - `copy`, `duplicate`, `new`
   - trailing ratio/size tokens such as `9x16`, `1:1`, `1080x1920`
5. If still ambiguous, use `Creative Group <shortHash(sourceAdIds)>`.

When `creativeGroupKey` is missing:

1. Use `slugify(batchName)` when batch name confidence is acceptable.
2. If the key collides with another group that has meaningfully different `sourceAdIds`, append short hash.
3. If no trustworthy batch name exists, use `sorted(sourceAdIds).join(",")` or a hash of it.

## Matrix Semantics

Given selected suggestions:

- Rows = unique `sourceAdsetId`
- Columns = unique `creativeGroupKey`
- ON cells = each existing `(sourceAdsetId, creativeGroupKey)` pair in suggestions
- Row label = fetched adset name
- Column label = `batchName`
- Base campaign info = first selected `sourceCampaignId`, with warning if selected suggestions span multiple source campaign settings

Example:

```ts
[
  {
    suggestionId: "sg_1",
    workspaceCode: "workspace_x",
    targetAdAccountId: "act_123",
    sourceCampaignId: "campaign_a",
    sourceAdsetId: "adset_tw_core",
    sourceAdIds: ["ad_1", "ad_2", "ad_3"],
    creativeGroupKey: "vdo-arranging-bluemat",
    batchName: "VDO Arranging BlueMat",
    reason: "BlueMat is outperforming on this audience."
  },
  {
    suggestionId: "sg_2",
    workspaceCode: "workspace_x",
    targetAdAccountId: "act_123",
    sourceCampaignId: "campaign_a",
    sourceAdsetId: "adset_tw_mass",
    sourceAdIds: ["ad_1", "ad_2", "ad_3"],
    creativeGroupKey: "vdo-arranging-bluemat",
    batchName: "VDO Arranging BlueMat",
    reason: "Same creative group is also recommended for mass audience."
  }
]
```

Matrix result:

- Rows: `adset_tw_core`, `adset_tw_mass`
- Columns: `vdo-arranging-bluemat`
- ON cells: both row-column pairs above
- Base campaign: `campaign_a`

If the user selects multiple suggestions, Campaign Creator creates one new campaign draft by grouping:

- unique `sourceAdsetId` values into adsets/audience rows
- unique `creativeGroupKey` values into creative batch/ad group columns
- selected suggestion pairs into ON matrix cells

## Migration Path

Phase 2 should be backward-compatible:

1. If `suggestions[]` exists, use it for the new structured action.
2. If it does not exist, keep supporting the current markdown token path:
   - `[adset:...,budget:...,status:...,account:...,workspace:...]`
   - redirect with `source_adset_ids`
3. The Campaign Creator import flow can initially still accept `source_adset_ids`.
4. Add structured suggestion transport later, either through session storage or a short-lived draft id.

## UI Behavior

Analyzer suggestion cards should be built from `suggestions[]` when available.

Campaign Creator should display:

- adset row name from fetched adset detail
- creative group column name from `batchName` or FE fallback
- reason in suggestion/audit context, not as publish-critical data

The user can still edit:

- adset name
- ad group/batch name
- assets
- active row/cell toggles

## Validation

FE should validate before navigation/import:

- selected suggestions must share one `targetAdAccountId`
- selected suggestions must share one `workspaceCode`
- each suggestion must have one `sourceCampaignId`
- each suggestion must have one `sourceAdsetId`
- each suggestion must have at least one `sourceAdId`
- duplicate `suggestionId` values should be deduped or rejected

During import:

- missing adset detail blocks the suggestion and shows an error
- missing ad asset detail warns the user and keeps the draft editable
- mismatched source campaign base settings warn the user, matching Phase 1 behavior

## Non-Goals

- Do not require Analyzer to emit full audience objects.
- Do not require Analyzer to emit full asset objects.
- Do not require Analyzer to emit full base campaign info in Phase 2.
- Do not replace the current Campaign Creator publish/approval queue.

## Open Implementation Choice

The contract is independent of transport. Implementation can choose one of:

- pass selected structured suggestions through session storage
- pass a compact encoded payload in URL for small selections
- create a backend draft id and pass `suggestion_draft_id`

For production, `suggestion_draft_id` is preferred. For a fast FE-only increment, session storage is acceptable.
