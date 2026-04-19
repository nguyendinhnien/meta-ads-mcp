# Preview — Asset Picker Modal + Receipt Thumbnails + Publish Gate Fix

**Date:** 2026-04-19

**Goal:** Ship two polish items for the Campaign Preview pane:

1. Replace the composer's plain `<select>` creative picker with the existing Media Browser modal (tool-mode's `AssetBrowser`). Multi-select produces N ads, one per asset. Render real image/video thumbnails in the preview receipt so the user sees what they're publishing.
2. Fix the Publish button staying disabled for composer-built bundles because the `deriveConfirmState` gate requires `executionPlan`, which BE doesn't send from `/preview/create`.

---

## 1. Scope

**In scope:**

- New `AssetPickerField` component — thin wrapper over `AssetBrowser`, multi-select, shows selected thumb strip + "×" remove-per-chip.
- Swap `ComposerForm`'s creative-pack `<select>` for `AssetPickerField`.
- Pair + render `ads[N].creative_thumb_url` + `ads[N].creative_media_type` in the receipt's `ADS · N` section; overlay play icon for videos.
- Relax `deriveConfirmState` so `riskSummary` alone (no blocked reasons) unblocks Publish. `executionPlan` becomes nice-to-have.
- Fallback: if thumb URL missing/empty, render the current code-only row (EDIT artifacts + chat-flow previews).

**Out of scope:**

- Upload-flow redesign (`AssetBrowser` already supports upload — kept free).
- Renaming `creative_pack_ids` → `asset_codes` on the wire. BE contract stays as-is.
- Chat-flow (agent-created) thumb support. BE will populate the new fields in EDIT artifacts in a later sprint; FE falls back until then.
- Search / filter / tagging UX changes inside the modal.

---

## 2. BE Coordination (done)

BE commit `4da9a25` (sprint-current) adds to CREATE artifact `editable_fields`:

- `ads[N].creative_thumb_url` — string URL, `locked_display`. Images use `thumb_path_full` (fallback `file_path_full`). Videos use `video_thumbnail_path_full`.
- `ads[N].creative_media_type` — `"image"` or `"video"`, `locked_display`.

EDIT artifact carries schema but empty values this sprint. FE treats empty → code-only fallback.

---

## 3. Architecture & Components

### 3.1 `AssetPickerField` — new component

**File:** `src/features/global-chat/preview/shared/AssetPickerField.tsx`

**Responsibility:** adapt `AssetBrowser` to composer's shape. Single public API.

**Props:**

```ts
interface AssetPickerFieldProps {
  value: AssetConfig[];
  onChange: (next: AssetConfig[]) => void;
  disabled?: boolean;
}
```

**Behavior:**

- Trigger button: shows "Pick creatives…" placeholder when empty; shows `${value.length} selected · [thumb][thumb][thumb]` strip when populated (up to ~4 visible, overflow badge).
- Click trigger → open `AssetBrowser` with `defaultAssetsSelected={value}`, `handleAddAds={onChange}`.
- Each selected chip has a small `×` that filters that asset out of `value`.
- Video chips show a small play-icon badge in the corner.

**Why a wrapper, not direct use of `AssetBrowser`:** the composer needs a trigger surface (button w/ placeholder + thumb strip), and a controlled `value: AssetConfig[]`. `AssetBrowser` is the modal only; it doesn't own the trigger or the selected-thumb-strip UI.

### 3.2 `ComposerForm` — rewire

**File:** `src/features/global-chat/preview/ComposerForm.tsx`

**State change:**

```ts
// before
const [creativeRef, setCreativeRef] = useState("");
// after
const [selectedAssets, setSelectedAssets] = useState<AssetConfig[]>([]);
```

**Submit mapping:**

```ts
creative_pack_ids: selectedAssets.map((a) => a.assetCode),
```

**Validity gate:**

```ts
// before: creativeRef truthy
// after:
selectedAssets.length > 0
```

**Prop delta:**

- Drop `creatives` + `creativesLoading` props — no longer needed (modal has its own loading).

### 3.3 `EditableFieldsGroups` — ADS section upgrade

**File:** `src/features/global-chat/preview/shared/EditableFieldsGroups.tsx`

**New helper:**

```ts
type AdCreativeMeta = { thumbUrl?: string; mediaType?: "image" | "video" };

function pairAdCreativeMeta(
  entries: [FieldPath, EditableFieldSpec][]
): {
  filtered: [FieldPath, EditableFieldSpec][]; // creative_thumb_url + creative_media_type rows removed
  metaByAdIdx: Map<number, AdCreativeMeta>;
}
```

Logic:

- For each path matching `ads[N].creative_thumb_url` or `ads[N].creative_media_type`: extract into `metaByAdIdx[N]`, drop from `filtered`.
- Return both.

**Render change:** when rendering a row in the ADS group, if path matches `ads[N].creative_ref` and `metaByAdIdx.get(N)?.thumbUrl` exists, render a 56–64px thumbnail in front of the label with the media-type overlay; the value column shows the asset name (from `locked_display_current` when present) instead of the raw code.

**Fallback:** meta missing → current row rendering unchanged.

### 3.4 `deriveConfirmState` — relax gate

**File:** `src/features/global-chat/shell/ChatPreviewPane.tsx`

**Change:**

```ts
// remove this clause entirely:
if (!bundle.riskSummary || !bundle.executionPlan) return "validating";
// replace with:
if (!bundle.riskSummary) return "validating";
```

`riskSummary` with no `blocked_reasons` is sufficient to enable Publish. `executionPlan` remains informational (the UI already degrades gracefully when it's absent).

---

## 4. Data Flow

```
User opens composer
  └── selects N assets via AssetBrowser modal (inside AssetPickerField)
        └── ComposerForm state: selectedAssets = [asset_a, asset_b, ...]

User clicks Submit
  └── buildComposerCreateBody → BE /preview/create
        BE responds with editable_fields including:
          ads[0].creative_ref, creative_thumb_url, creative_media_type
          ads[1].creative_ref, creative_thumb_url, creative_media_type
          ...

FE receives bundle via artifactOutToPayload (no parser changes)
  └── ChatPreviewPane renders EditableFieldsGroups
        └── pairAdCreativeMeta folds thumb+mediaType into metaByAdIdx
        └── ADS · N section renders one row per ad with thumb preview

Publish gate:
  deriveConfirmState(bundle) — with riskSummary green → "ready"
  PreviewActionBar enables the Publish button.
```

---

## 5. Error Handling & Fallbacks

- Thumb URL missing or empty string → fall back to current code-only row. No broken-image placeholder.
- Media type missing → treat as `"image"` (no play overlay).
- Asset pick count = 0 → submit blocked at validity gate (existing behavior, unchanged).
- `executionPlan` missing + `riskSummary` with no blocked reasons → Publish enabled (was: disabled). This is the bug fix.
- `executionPlan` missing + `riskSummary` with blocked reasons → `"blocked"` (unchanged).
- No `riskSummary` at all → `"validating"` (unchanged).

---

## 6. Testing

**New:** `src/features/global-chat/preview/shared/AssetPickerField.test.tsx`

- Empty state renders trigger with "Pick creatives…" placeholder.
- Populated state renders N thumb chips; each has an `×` button.
- Clicking trigger opens `AssetBrowser`; invoking `handleAddAds` propagates to parent.
- `×` on chip filters that asset out of `value`.
- Video-type asset chip shows play-icon overlay.

**Extend:** `src/features/global-chat/preview/shared/EditableFieldsGroups.test.tsx`

- `ads[0].creative_thumb_url` present → thumb image renders in the ADS row.
- `creative_media_type === "video"` → play-icon overlay visible.
- `creative_thumb_url` / `creative_media_type` do not render as their own labeled rows.
- Thumb URL empty string → fallback to code-only row (EDIT-artifact case).

**New or extend:** `deriveConfirmState`

- `riskSummary` present + no blocked reasons + no `executionPlan` → `"ready"` (this was the bug).
- `riskSummary` present + blocked reasons → `"blocked"`.
- `riskSummary` + `executionPlan` both present → `"ready"` (chat-flow unchanged).
- No `riskSummary` → `"validating"`.

**Extend:** `src/features/global-chat/preview/ComposerForm.test.tsx`

- Submit with `selectedAssets = [a, b]` → `creative_pack_ids: ["a", "b"]`.
- Submit button disabled when `selectedAssets.length === 0`.

---

## 7. Rollout

- Single PR, 4 focused commits (picker / composer wiring / receipt thumbs / publish gate). Each commit TDD'd.
- No feature flag. EDIT + chat-flow paths degrade to code-only naturally.
- Smoke test plan: composer open → multi-select 2 assets → submit → receipt shows 2 thumbs in `ADS · 2` section → Publish button enabled → publish succeeds.

---

## 8. Non-Goals Recap

- Not touching BE contract beyond the two new locked_display fields already shipped.
- Not designing a new receipt layout — reusing the receipt-style bundle from the previous sprint.
- Not supporting per-asset ad copy / per-asset overrides. Each selected asset → one ad with current defaults.
