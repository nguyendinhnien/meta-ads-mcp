# Preview Asset Picker + Thumbs + Publish Gate — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship composer-side Media Browser picker + receipt-side image/video thumbs + unblock the Publish button for composer-built bundles.

**Architecture:** Wrap the existing `AssetBrowser` modal in a thin controlled `AssetPickerField` for the composer. Pair BE-supplied `ads[N].creative_thumb_url` + `creative_media_type` fields in `EditableFieldsGroups` so the ADS section renders thumbs instead of raw codes. Extract `deriveConfirmState` to a testable module and relax its gate so `riskSummary` alone (no blocked reasons) enables Publish.

**Tech Stack:** React 19, TypeScript strict, Vitest + `@testing-library/react`, shadcn-ui Dialog, lucide-react icons.

**Spec:** `docs/superpowers/specs/2026-04-19-preview-asset-picker-thumbs-design.md`

---

## File Map

**New:**

- `src/features/global-chat/preview/shared/AssetPickerField.tsx`
- `src/features/global-chat/preview/shared/AssetPickerField.test.tsx`
- `src/features/global-chat/shell/derive-confirm-state.ts`
- `src/features/global-chat/shell/derive-confirm-state.test.ts`

**Modified:**

- `src/features/global-chat/preview/ComposerForm.tsx` — swap `<select id="creative-pack">` → `<AssetPickerField>`; state becomes `selectedAssets: AssetConfig[]`; drop `creatives` / `creativesLoading` props.
- `src/features/global-chat/preview/ComposerForm.test.tsx` — mock `AssetPickerField` for deterministic tests; assert `creative_pack_ids` is the list of `assetCode`s.
- `src/features/global-chat/preview/use-composer-catalog.ts` — drop unused `creatives` / `creativesLoading` from return; drop the asset fetch (AssetBrowser fetches its own list).
- `src/features/global-chat/shell/ChatShell.tsx` — stop threading `creatives` + `creativesLoading` into `ChatPreviewPane`.
- `src/features/global-chat/shell/ChatPreviewPane.tsx` — drop `creatives` + `composerCreativesLoading` props; import `deriveConfirmState` from the new shared module.
- `src/features/global-chat/preview/shared/EditableFieldsGroups.tsx` — add `pairAdCreativeMeta` helper; render thumb column for `ads[N].creative_ref` rows when meta present; drop `creative_thumb_url` + `creative_media_type` rows from the regular iteration.
- `src/features/global-chat/preview/shared/EditableFieldsGroups.test.tsx` — add tests for thumb render, video overlay, paired-row hiding, fallback.

**Out of scope:** Do not touch `src/features/global-chat/ChatPreview.tsx`'s duplicate `deriveConfirmState` copy. It's called by the legacy (pre-shell) entry point and is not in the current user flow. Note this leftover in the final commit message.

---

## Pre-flight

- [ ] **Step 0.1: Verify tests green before starting**

Run: `npm run test -- --run 2>&1 | tail -5`
Expected: `Tests  188 passed (188)` (or higher if the suite grew).

---

## Task 1: AssetPickerField — new controlled wrapper over AssetBrowser

**Files:**
- Create: `src/features/global-chat/preview/shared/AssetPickerField.tsx`
- Test: `src/features/global-chat/preview/shared/AssetPickerField.test.tsx`

**Context:** `AssetBrowser` (in `src/components/layout/pages/campaign-manage/asset-browser.tsx`) is a modal that reads `workspaceCode` + `adAccountId` from URL search params internally, shows a gallery of assets, and emits the final selection via `handleAddAds(assets: AssetConfig[])`. `AssetConfig` (defined in `src/lib/types.ts` line 329) has `assetCode`, `assetName`, `assetType`, `thumbPathFull`, `videoThumbnailPathFull`.

The wrapper owns:
- the **trigger button** (shown inline in the composer),
- the **selected-thumb strip** (chips with `×` remove),
- open/close state of the modal.

- [ ] **Step 1.1: Write the failing test file**

Create `src/features/global-chat/preview/shared/AssetPickerField.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AssetPickerField } from "./AssetPickerField";
import type { AssetConfig } from "@/lib/types";

// The modal itself is a heavy component with network fetches; mock it for
// wrapper tests so we only exercise the trigger + chip surface.
vi.mock("@/components/layout/pages/campaign-manage/asset-browser", () => ({
  AssetBrowser: ({
    open,
    handleAddAds,
  }: {
    open: boolean;
    handleAddAds: (assets: AssetConfig[]) => void;
  }) =>
    open ? (
      <div data-testid="mock-asset-browser">
        <button
          onClick={() =>
            handleAddAds([
              {
                assetCode: "asset_1",
                assetName: "Winter hero",
                assetType: "image",
                thumbPathFull: "https://cdn/thumb1.jpg",
              } as AssetConfig,
              {
                assetCode: "asset_2",
                assetName: "Promo video",
                assetType: "video",
                thumbPathFull: "",
                videoThumbnailPathFull: "https://cdn/thumb2.jpg",
              } as AssetConfig,
            ])
          }
        >
          Emit selection
        </button>
      </div>
    ) : null,
}));

function makeAsset(partial: Partial<AssetConfig>): AssetConfig {
  return {
    assetCode: "asset_x",
    assetName: "Sample",
    assetType: "image",
    fileCode: "",
    filePath: "",
    filePathFull: "",
    thumbPath: "",
    thumbPathFull: "https://cdn/thumb.jpg",
    fbImageHash: "",
    fbVideoId: "",
    videoThumbnailPath: "",
    videoThumbnailPathFull: "",
    ...partial,
  } as AssetConfig;
}

describe("AssetPickerField", () => {
  it("empty state shows 'Pick creatives…' placeholder trigger", () => {
    render(<AssetPickerField value={[]} onChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: /pick creatives/i })).toBeInTheDocument();
  });

  it("renders one chip per selected asset with its name", () => {
    render(
      <AssetPickerField
        value={[
          makeAsset({ assetCode: "a1", assetName: "Winter hero" }),
          makeAsset({ assetCode: "a2", assetName: "Summer hero" }),
        ]}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText("Winter hero")).toBeInTheDocument();
    expect(screen.getByText("Summer hero")).toBeInTheDocument();
  });

  it("clicking × on a chip filters that asset out of value", () => {
    const onChange = vi.fn();
    render(
      <AssetPickerField
        value={[
          makeAsset({ assetCode: "a1", assetName: "Keep me" }),
          makeAsset({ assetCode: "a2", assetName: "Drop me" }),
        ]}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /remove drop me/i }));
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ assetCode: "a1" }),
    ]);
  });

  it("opens the modal when trigger is clicked and forwards handleAddAds to onChange", () => {
    const onChange = vi.fn();
    render(<AssetPickerField value={[]} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: /pick creatives/i }));
    expect(screen.getByTestId("mock-asset-browser")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /emit selection/i }));
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ assetCode: "asset_1", assetType: "image" }),
      expect.objectContaining({ assetCode: "asset_2", assetType: "video" }),
    ]);
  });

  it("video chip renders a play-icon overlay", () => {
    render(
      <AssetPickerField
        value={[makeAsset({ assetCode: "v1", assetName: "Promo video", assetType: "video" })]}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByTestId("play-overlay-v1")).toBeInTheDocument();
  });

  it("image chip does not render a play-icon overlay", () => {
    render(
      <AssetPickerField
        value={[makeAsset({ assetCode: "i1", assetName: "Hero", assetType: "image" })]}
        onChange={vi.fn()}
      />,
    );
    expect(screen.queryByTestId("play-overlay-i1")).not.toBeInTheDocument();
  });

  it("disabled trigger cannot open the modal", () => {
    render(<AssetPickerField value={[]} onChange={vi.fn()} disabled />);
    const trigger = screen.getByRole("button", { name: /pick creatives/i });
    expect(trigger).toBeDisabled();
    fireEvent.click(trigger);
    expect(screen.queryByTestId("mock-asset-browser")).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 1.2: Run the test — expect failure (module not found)**

Run: `npm run test -- --run AssetPickerField 2>&1 | tail -15`
Expected: failure with "Cannot find module './AssetPickerField'" or similar.

- [ ] **Step 1.3: Create the component**

Create `src/features/global-chat/preview/shared/AssetPickerField.tsx`:

```tsx
"use client";

import { useState } from "react";
import { ImageIcon, PlayIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AssetConfig } from "@/lib/types";
import { AssetBrowser } from "@/components/layout/pages/campaign-manage/asset-browser";

interface AssetPickerFieldProps {
  value: AssetConfig[];
  onChange: (next: AssetConfig[]) => void;
  disabled?: boolean;
}

function thumbUrlFor(asset: AssetConfig): string {
  if (asset.assetType === "video") {
    return asset.videoThumbnailPathFull || asset.thumbPathFull || "";
  }
  return asset.thumbPathFull || "";
}

export function AssetPickerField({ value, onChange, disabled }: AssetPickerFieldProps) {
  const [open, setOpen] = useState(false);

  const removeOne = (code: string) => {
    onChange(value.filter((a) => a.assetCode !== code));
  };

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="w-full justify-start gap-2 font-normal"
      >
        <ImageIcon className="h-3.5 w-3.5" />
        {value.length === 0 ? (
          <span className="text-muted-foreground">Pick creatives…</span>
        ) : (
          <span>{value.length} selected · click to edit</span>
        )}
      </Button>

      {value.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Selected creatives">
          {value.map((asset) => {
            const url = thumbUrlFor(asset);
            const isVideo = asset.assetType === "video";
            return (
              <li
                key={asset.assetCode}
                className="relative flex items-center gap-2 rounded-md border bg-background px-2 py-1 text-xs"
              >
                <span
                  className={cn(
                    "relative h-8 w-8 shrink-0 overflow-hidden rounded bg-muted",
                  )}
                >
                  {url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt={asset.assetName} className="h-full w-full object-cover" />
                  ) : null}
                  {isVideo ? (
                    <span
                      data-testid={`play-overlay-${asset.assetCode}`}
                      className="absolute inset-0 flex items-center justify-center bg-black/30 text-white"
                    >
                      <PlayIcon className="h-3 w-3" />
                    </span>
                  ) : null}
                </span>
                <span className="max-w-[120px] truncate">{asset.assetName}</span>
                <button
                  type="button"
                  aria-label={`Remove ${asset.assetName}`}
                  onClick={() => removeOne(asset.assetCode)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <XIcon className="h-3 w-3" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      <AssetBrowser
        open={open}
        setOpen={setOpen}
        defaultAssetsSelected={value}
        handleAddAds={(assets) => {
          onChange(assets);
          setOpen(false);
        }}
      />
    </div>
  );
}
```

- [ ] **Step 1.4: Run the test — expect pass**

Run: `npm run test -- --run AssetPickerField 2>&1 | tail -10`
Expected: `Tests  7 passed (7)`.

- [ ] **Step 1.5: Typecheck**

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output (clean typecheck).

- [ ] **Step 1.6: Commit**

```bash
git add src/features/global-chat/preview/shared/AssetPickerField.tsx src/features/global-chat/preview/shared/AssetPickerField.test.tsx
git commit -m "feat(preview): AssetPickerField — controlled multi-select wrapper for AssetBrowser"
```

---

## Task 2: Swap ComposerForm's creative select → AssetPickerField

**Files:**
- Modify: `src/features/global-chat/preview/ComposerForm.tsx`
- Modify: `src/features/global-chat/preview/ComposerForm.test.tsx`
- Modify: `src/features/global-chat/preview/use-composer-catalog.ts`
- Modify: `src/features/global-chat/shell/ChatShell.tsx`
- Modify: `src/features/global-chat/shell/ChatPreviewPane.tsx`

**Context:** Composer today binds `creativeRef: string` to a `<select>` populated from `useComposerCatalog`'s `creatives` list. That list is now redundant — `AssetBrowser` fetches its own assets. Replace the state with `selectedAssets: AssetConfig[]` and map to the existing `creative_pack_ids` array at submit time.

- [ ] **Step 2.1: Update ComposerForm test — rewrite "submit fires onSubmit" test to use picker mock**

Replace the existing "submit fires onSubmit with collected payload when filled" test in `src/features/global-chat/preview/ComposerForm.test.tsx` with a version that injects assets through a mocked `AssetPickerField`. Also remove all `creatives` + `creativesLoading` props from every `<ComposerForm>` in the file (they no longer exist).

At the top of the file, add:

```tsx
// AssetPickerField owns a modal + network fetches; stub it here so form
// tests can inject selectedAssets synchronously.
vi.mock("./shared/AssetPickerField", () => ({
  AssetPickerField: ({ value, onChange }: { value: unknown[]; onChange: (v: unknown[]) => void }) => (
    <div>
      <button
        onClick={() =>
          onChange([
            { assetCode: "asset_alpha", assetName: "Alpha", assetType: "image" },
          ])
        }
      >
        mock-pick-alpha
      </button>
      <span data-testid="mock-picker-count">{value.length}</span>
    </div>
  ),
}));
```

Replace the existing `creatives`-related tests. The full updated test file should look like this (overwrite):

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ComposerForm } from "./ComposerForm";

vi.mock("./shared/AssetPickerField", () => ({
  AssetPickerField: ({ value, onChange }: { value: unknown[]; onChange: (v: unknown[]) => void }) => (
    <div>
      <button
        onClick={() =>
          onChange([
            { assetCode: "asset_alpha", assetName: "Alpha", assetType: "image" },
          ])
        }
      >
        mock-pick-alpha
      </button>
      <span data-testid="mock-picker-count">{value.length}</span>
    </div>
  ),
}));

const sampleGames = [{ id: "103", name: "Hay Day" }];
const sampleCountries = [{ code: "US", name: "United States" }, { code: "UK", name: "United Kingdom" }];
const sampleAudiences = [{ id: "aud_1", name: "lookalike_1pct" }];
const sampleApps = [
  { code: "app_xyz", name: "Hay Day", platform: "iOS" },
  { code: "app_abc", name: "Hay Day Android", platform: "Android" },
];
const samplePages = [{ code: "page_abc", name: "Hay Day Official" }];

describe("ComposerForm", () => {
  it("renders all required fields", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByLabelText(/game/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/market/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/app \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/page \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/optimization goal/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/daily budget/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/saved audience/i)).toBeInTheDocument();
    expect(screen.getByText(/creatives/i)).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeInTheDocument();
  });

  it("Build preview is disabled when required fields empty", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /build preview/i })).toBeDisabled();
  });

  it("Build preview stays disabled until at least one creative is picked", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText(/game/i), { target: { value: "103" } });
    fireEvent.change(screen.getByLabelText(/market/i), { target: { value: "US" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    fireEvent.change(screen.getByLabelText(/daily budget/i), { target: { value: "100" } });
    expect(screen.getByRole("button", { name: /build preview/i })).toBeDisabled();
  });

  it("submit fires onSubmit with creative_pack_ids from picked assetCodes", () => {
    const onSubmit = vi.fn();
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText(/game/i), { target: { value: "103" } });
    fireEvent.change(screen.getByLabelText(/market/i), { target: { value: "US" } });
    fireEvent.change(screen.getByLabelText(/app \*/i), { target: { value: "app_xyz" } });
    fireEvent.change(screen.getByLabelText(/page \*/i), { target: { value: "page_abc" } });
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    fireEvent.change(screen.getByLabelText(/daily budget/i), { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: /mock-pick-alpha/i }));
    const btn = screen.getByRole("button", { name: /build preview/i });
    expect(btn).not.toBeDisabled();
    fireEvent.click(btn);
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      game_id: "103",
      country_codes: ["US"],
      objective: "OUTCOME_APP_PROMOTION",
      adset_daily_budgets: [100],
      saved_audience_ids: ["aud_1"],
      creative_pack_ids: ["asset_alpha"],
      status: "ACTIVE",
      app_code: "app_xyz",
      page_code: "page_abc",
    }));
  });

  it("Cancel button calls onCancel", () => {
    const onCancel = vi.fn();
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("submit disabled while submitting", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        submitting
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /building/i })).toBeDisabled();
  });

  it("Build preview stays disabled until app_code + page_code filled", () => {
    render(
      <ComposerForm
        games={sampleGames}
        countries={sampleCountries}
        apps={sampleApps}
        pages={samplePages}
        audiences={sampleAudiences}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText(/game/i), { target: { value: "103" } });
    fireEvent.change(screen.getByLabelText(/market/i), { target: { value: "US" } });
    fireEvent.change(screen.getByLabelText(/saved audience/i), { target: { value: "aud_1" } });
    fireEvent.change(screen.getByLabelText(/daily budget/i), { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: /mock-pick-alpha/i }));
    // App + Page still blank
    expect(screen.getByRole("button", { name: /build preview/i })).toBeDisabled();
  });
});
```

- [ ] **Step 2.2: Run the test — expect failure**

Run: `npm run test -- --run ComposerForm 2>&1 | tail -20`
Expected: failures — picker mock not wired, `creatives` prop errors, or "Build preview disabled" assertion failing.

- [ ] **Step 2.3: Update ComposerForm — swap the creative select for AssetPickerField**

In `src/features/global-chat/preview/ComposerForm.tsx`:

1. Drop `creatives`, `creativesLoading` from `ComposerFormProps` and from the `{ ... }` destructure in the function signature.
2. Remove the `ComposerCreative` type import if it was exported from here (check first with grep).
3. Replace `const [creativeRef, setCreativeRef] = useState("");` with:

```tsx
import type { AssetConfig } from "@/lib/types";
import { AssetPickerField } from "./shared/AssetPickerField";

// ...inside component
const [selectedAssets, setSelectedAssets] = useState<AssetConfig[]>([]);
```

4. Replace the `creativeRef &&` clause in the `canSubmit` / validity expression with `selectedAssets.length > 0`.
5. In `handleSubmit`, change `creative_pack_ids: [creativeRef]` to `creative_pack_ids: selectedAssets.map((a) => a.assetCode)`.
6. Replace the creative-pack `<div>` block (containing `<Label htmlFor="creative-pack">` and `<select id="creative-pack">`) with:

```tsx
<div>
  <Label className="flex items-center gap-1">
    <span>Creatives</span>
  </Label>
  <AssetPickerField
    value={selectedAssets}
    onChange={setSelectedAssets}
    disabled={submitting}
  />
</div>
```

- [ ] **Step 2.4: Run ComposerForm tests — expect pass**

Run: `npm run test -- --run ComposerForm 2>&1 | tail -10`
Expected: `Tests  7 passed (7)` (the renames + new assertion).

- [ ] **Step 2.5: Drop creatives from useComposerCatalog**

In `src/features/global-chat/preview/use-composer-catalog.ts`:

1. Remove the `ComposerCreative` type + `setCreatives` state declaration (lines ~21–24 area).
2. Remove the entire `setCreativesLoading(true); getListAssetsApi({ ... })…` block (~lines 90–115).
3. Remove `creatives` + `creativesLoading` from the final `return { ... }` object (line ~154).
4. Remove the now-unused `getListAssetsApi` import if nothing else in the file uses it (check first).

- [ ] **Step 2.6: Drop creatives props from ChatShell → ChatPreviewPane**

In `src/features/global-chat/shell/ChatShell.tsx`:
- Remove `composerCreatives` + `composerCreativesLoading` from the destructure of `useComposerCatalog()` return.
- Remove `creatives={composerCreatives}` and `composerCreativesLoading={composerCreativesLoading}` from the `<ChatPreviewPane>` props.
- Also remove `creatives` from the `labels` object in `handleComposerSubmit` IF it was referencing the old `creatives` list — inspect and drop safely; `composer-submit.ts` derives `creativeName` from elsewhere now. (If the label just stays unset, the synthetic user/assistant message still works — the composer turn just shows asset codes instead of pack names. Acceptable.)

In `src/features/global-chat/shell/ChatPreviewPane.tsx`:
- Drop `creatives: ComposerCreative[];` and `composerCreativesLoading?: boolean;` from `Props`.
- Drop `creatives, composerCreativesLoading` from the `{ ... }` destructure.
- Drop `creatives={creatives}` + `creativesLoading={composerCreativesLoading}` from `<ComposerForm>` inside `variantNode`.
- Drop `creatives` + `composerCreativesLoading` from the dep list of the `variantNode` useMemo.
- Remove the `ComposerCreative` import if nothing else in the file uses it.

- [ ] **Step 2.7: Run full typecheck + test suite**

Run: `npx tsc --noEmit 2>&1 | tail -10`
Expected: no output.

Run: `npm run test -- --run 2>&1 | tail -5`
Expected: `Tests  195 passed (195)` (188 + 7 from Task 1).

- [ ] **Step 2.8: Commit**

```bash
git add src/features/global-chat/preview/ComposerForm.tsx \
        src/features/global-chat/preview/ComposerForm.test.tsx \
        src/features/global-chat/preview/use-composer-catalog.ts \
        src/features/global-chat/shell/ChatShell.tsx \
        src/features/global-chat/shell/ChatPreviewPane.tsx
git commit -m "feat(composer): swap creative <select> for AssetPickerField modal

Multi-select produces N ads at submit time. Dead creatives catalog
fetch and the creatives/creativesLoading prop thread are removed —
the modal fetches its own asset list."
```

---

## Task 3: EditableFieldsGroups — pair creative_thumb_url + creative_media_type; render thumbs

**Files:**
- Modify: `src/features/global-chat/preview/shared/EditableFieldsGroups.tsx`
- Modify: `src/features/global-chat/preview/shared/EditableFieldsGroups.test.tsx`

**Context:** BE now sends `ads[N].creative_thumb_url` + `ads[N].creative_media_type` as `locked_display` fields alongside `ads[N].creative_ref`. The receipt should pair these three by ad index, dropping thumb/media rows from the regular row iteration, and render a thumbnail at the start of the `creative_ref` row with a play-icon overlay for videos.

- [ ] **Step 3.1: Add failing tests**

Append to `src/features/global-chat/preview/shared/EditableFieldsGroups.test.tsx` (inside the existing `describe` block):

```tsx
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
    // Human-labeled keys (generated by humanizeFieldPath) should NOT appear.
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
```

- [ ] **Step 3.2: Run tests — expect failures**

Run: `npm run test -- --run EditableFieldsGroups 2>&1 | tail -20`
Expected: new tests fail (thumb not rendered, meta rows still showing as labeled rows).

- [ ] **Step 3.3: Implement pairAdCreativeMeta + render thumb**

Edit `src/features/global-chat/preview/shared/EditableFieldsGroups.tsx`:

Add near the top (after the existing helpers, before the component):

```tsx
type AdCreativeMeta = { thumbUrl: string; mediaType: "image" | "video" };

function pairAdCreativeMeta(
  entries: [FieldPath, EditableFieldSpec][],
): { filtered: [FieldPath, EditableFieldSpec][]; metaByAdIdx: Map<number, AdCreativeMeta> } {
  const thumbRe = /^ads\[(\d+)\]\.creative_thumb_url$/;
  const typeRe = /^ads\[(\d+)\]\.creative_media_type$/;
  const metaByAdIdx = new Map<number, AdCreativeMeta>();
  const filtered: [FieldPath, EditableFieldSpec][] = [];

  for (const [path, spec] of entries) {
    const tm = path.match(thumbRe);
    if (tm) {
      const idx = Number(tm[1]);
      const current = metaByAdIdx.get(idx) ?? { thumbUrl: "", mediaType: "image" as const };
      const url = typeof spec.locked_display_current === "string"
        ? spec.locked_display_current
        : "";
      metaByAdIdx.set(idx, { ...current, thumbUrl: url });
      continue;
    }
    const mm = path.match(typeRe);
    if (mm) {
      const idx = Number(mm[1]);
      const current = metaByAdIdx.get(idx) ?? { thumbUrl: "", mediaType: "image" as const };
      const raw = typeof spec.locked_display_current === "string"
        ? spec.locked_display_current
        : "";
      const mediaType: "image" | "video" = raw === "video" ? "video" : "image";
      metaByAdIdx.set(idx, { ...current, mediaType });
      continue;
    }
    filtered.push([path, spec]);
  }
  return { filtered, metaByAdIdx };
}
```

Inside the `EditableFieldsGroups` component, replace the `const entries = useMemo(...)` block with:

```tsx
const rawEntries = useMemo(
  () => Object.entries(fields) as [FieldPath, EditableFieldSpec][],
  [fields],
);
const { entries, adCreativeMeta } = useMemo(() => {
  const { filtered, metaByAdIdx } = pairAdCreativeMeta(rawEntries);
  return { entries: filtered, adCreativeMeta: metaByAdIdx };
}, [rawEntries]);
```

Inside the row `.map` loop (the `rows.map(([path, spec]) => { ... })` at the render stage), after computing `displayValue`, add:

```tsx
const isCreativeRef = /^ads\[\d+\]\.creative_ref$/.test(path);
const adIdxMatch = path.match(/^ads\[(\d+)\]\.creative_ref$/);
const meta = adIdxMatch ? adCreativeMeta.get(Number(adIdxMatch[1])) : undefined;
const showThumb = isCreativeRef && meta && meta.thumbUrl;
```

Then in the `<dd>` JSX, when `showThumb` is true, render the thumb inline before the text. Replace the `<dd>` content block with:

```tsx
<dd
  className={cn(
    "flex-1 min-w-0 flex items-center gap-2",
    locked ? "text-muted-foreground" : "font-medium",
  )}
>
  {showThumb && meta ? (
    <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded bg-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={meta.thumbUrl}
        alt={`Creative ${String(spec.agent_suggested_value ?? spec.current_value ?? path)}`}
        className="h-full w-full object-cover"
      />
      {meta.mediaType === "video" ? (
        <span
          data-testid={`video-play-overlay-${adIdxMatch?.[1] ?? "x"}`}
          className="absolute inset-0 flex items-center justify-center bg-black/30 text-white"
        >
          <PlayIcon className="h-3 w-3" />
        </span>
      ) : null}
    </span>
  ) : null}
  <span className="truncate">
    {isChanged && suggestedDiff ? (
      <span>
        <span className="text-muted-foreground line-through">{suggestedDiff}</span>
        <span className="mx-1 text-muted-foreground">→</span>
        <span className="font-medium">{displayValue}</span>
      </span>
    ) : (
      displayValue
    )}
  </span>
  {locked ? (
    <LockIcon
      data-testid="lock-icon"
      className="ml-1 inline-block h-3 w-3 align-baseline text-muted-foreground"
    />
  ) : null}
</dd>
```

At the top of the file, add `PlayIcon` to the `lucide-react` import:

```tsx
import { LockIcon, PlayIcon } from "lucide-react";
```

- [ ] **Step 3.4: Run tests — expect pass**

Run: `npm run test -- --run EditableFieldsGroups 2>&1 | tail -10`
Expected: `Tests  16 passed (16)` (existing 11 + 5 new).

- [ ] **Step 3.5: Typecheck + full suite**

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output.

Run: `npm run test -- --run 2>&1 | tail -5`
Expected: all green.

- [ ] **Step 3.6: Commit**

```bash
git add src/features/global-chat/preview/shared/EditableFieldsGroups.tsx src/features/global-chat/preview/shared/EditableFieldsGroups.test.tsx
git commit -m "feat(preview): render creative thumbs in ADS receipt section

Pair BE-supplied ads[N].creative_thumb_url + creative_media_type with
the creative_ref row. Thumb column shows 32px image; video adds a play
icon overlay. Meta fields drop out of the labeled-row iteration so
they don't double-render. Falls back to code-only when thumb URL is
missing/empty (EDIT artifacts until BE populates them)."
```

---

## Task 4: Extract + relax deriveConfirmState

**Files:**
- Create: `src/features/global-chat/shell/derive-confirm-state.ts`
- Create: `src/features/global-chat/shell/derive-confirm-state.test.ts`
- Modify: `src/features/global-chat/shell/ChatPreviewPane.tsx`

**Context:** `deriveConfirmState` currently lives inline in `ChatPreviewPane.tsx` and requires BOTH `riskSummary` AND `executionPlan`. BE doesn't send `execution_plan` in `/preview/create` responses, so composer-built bundles stay at `"validating"` forever → Publish button is disabled. Extract the function to its own module, add tests, and drop the `executionPlan` requirement.

- [ ] **Step 4.1: Write the failing test file**

Create `src/features/global-chat/shell/derive-confirm-state.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { deriveConfirmState } from "./derive-confirm-state";
import type {
  CampaignManagePreviewPayload,
  CampaignManageRiskSummaryEvent,
  CampaignManageExecutionPlanEvent,
} from "../global-chat-contract";

function riskSummary(overrides: Partial<CampaignManageRiskSummaryEvent> = {}): CampaignManageRiskSummaryEvent {
  return {
    kind: "risk_summary",
    preview_id: "cmpm_abc",
    auto_run_eligible: true,
    blocked_reasons: [],
    warnings: [],
    drift_status: "clean",
    threshold_profile: "conservative",
    totals: { campaigns: 1, adsets: 1, ads: 1 },
    ...overrides,
  };
}

function executionPlan(): CampaignManageExecutionPlanEvent {
  return {
    kind: "execution_plan",
    preview_id: "cmpm_abc",
    data: {} as CampaignManageExecutionPlanEvent["data"],
  };
}

function bundle(
  partial: Partial<CampaignManagePreviewPayload> = {},
): CampaignManagePreviewPayload {
  return {
    type: "campaign_manage",
    previewId: "cmpm_abc",
    artifact_kind: "create_preview",
    ...partial,
  } as CampaignManagePreviewPayload;
}

describe("deriveConfirmState", () => {
  it("published when queueGroupId is present", () => {
    expect(deriveConfirmState(bundle(), false, undefined, 42)).toBe("published");
  });

  it("failed when error message is set", () => {
    expect(deriveConfirmState(bundle(), false, "boom", undefined)).toBe("failed");
  });

  it("confirming while the confirm request is in flight", () => {
    expect(deriveConfirmState(bundle(), true, undefined, undefined)).toBe("confirming");
  });

  it("validating when bundle is null", () => {
    expect(deriveConfirmState(null, false, undefined, undefined)).toBe("validating");
  });

  it("blocked when riskSummary has a red blocked_reason", () => {
    const b = bundle({ riskSummary: riskSummary({ blocked_reasons: ["policy_violation"] }) });
    expect(deriveConfirmState(b, false, undefined, undefined)).toBe("blocked");
  });

  it("validating when riskSummary is missing", () => {
    expect(deriveConfirmState(bundle(), false, undefined, undefined)).toBe("validating");
  });

  it("ready with riskSummary green + executionPlan present (chat-flow)", () => {
    const b = bundle({
      riskSummary: riskSummary(),
      executionPlan: executionPlan(),
    });
    expect(deriveConfirmState(b, false, undefined, undefined)).toBe("ready");
  });

  it("ready with riskSummary green + executionPlan missing (composer flow — bug fix)", () => {
    const b = bundle({ riskSummary: riskSummary() });
    expect(deriveConfirmState(b, false, undefined, undefined)).toBe("ready");
  });

  it("edit artifact ready when riskSummary green, even without campaignDiff", () => {
    const b = bundle({
      artifact_kind: "edit_preview",
      riskSummary: riskSummary(),
    });
    expect(deriveConfirmState(b, false, undefined, undefined)).toBe("ready");
  });
});
```

- [ ] **Step 4.2: Run the test — expect failure (module not found)**

Run: `npm run test -- --run derive-confirm-state 2>&1 | tail -10`
Expected: failure with "Cannot find module './derive-confirm-state'".

- [ ] **Step 4.3: Create the module**

Create `src/features/global-chat/shell/derive-confirm-state.ts`:

```ts
import type { CampaignManagePreviewPayload } from "../global-chat-contract";
import type { PreviewConfirmState } from "../preview/shared/PreviewConfirmButton";

// Risk reasons that hard-block publishing. Kept in sync with BE's classification.
const RED_REASONS = new Set<string>([
  "policy_violation",
  "schema_invalid",
  "missing_required_field",
]);

export function deriveConfirmState(
  bundle: CampaignManagePreviewPayload | null,
  isConfirming: boolean,
  errorMessage: string | undefined,
  queueGroupId: number | undefined,
): PreviewConfirmState {
  if (queueGroupId !== undefined) return "published";
  if (errorMessage) return "failed";
  if (isConfirming) return "confirming";
  if (!bundle) return "validating";
  const reasons = bundle.riskSummary?.blocked_reasons ?? [];
  if (reasons.some((r) => RED_REASONS.has(r))) return "blocked";
  // Risk summary is the source of truth for "server validated OK". executionPlan
  // is informational — BE doesn't send it for composer-built previews, so gating
  // Publish on it keeps the button perpetually disabled after a composer submit.
  if (!bundle.riskSummary) return "validating";
  return "ready";
}
```

- [ ] **Step 4.4: Run the test — expect pass**

Run: `npm run test -- --run derive-confirm-state 2>&1 | tail -10`
Expected: `Tests  9 passed (9)`.

- [ ] **Step 4.5: Swap ChatPreviewPane to import the shared function**

In `src/features/global-chat/shell/ChatPreviewPane.tsx`:

1. At the top, add:

```tsx
import { deriveConfirmState } from "./derive-confirm-state";
```

2. Delete the local `function deriveConfirmState(...) { ... }` block (currently lines ~45–61) AND the local `RED_REASONS` constant if it's also only used there.

- [ ] **Step 4.6: Run full typecheck + suite**

Run: `npx tsc --noEmit 2>&1 | tail -5`
Expected: no output.

Run: `npm run test -- --run 2>&1 | tail -5`
Expected: all green (188 original + 7 picker + 5 thumbs + 9 derive = 209, give or take).

- [ ] **Step 4.7: Commit**

```bash
git add src/features/global-chat/shell/derive-confirm-state.ts \
        src/features/global-chat/shell/derive-confirm-state.test.ts \
        src/features/global-chat/shell/ChatPreviewPane.tsx
git commit -m "fix(preview): unblock Publish when riskSummary is green without executionPlan

BE's /preview/create response carries riskSummary but not execution_plan.
The local deriveConfirmState required both, so composer-built bundles
stayed at 'validating' and Publish was disabled forever. Extract the
function to its own module with unit tests, drop the executionPlan
requirement — riskSummary with no blocked reasons is sufficient.

Note: ChatPreview.tsx still has its own duplicate copy of this function
but is not on the current user flow; leaving that cleanup for a later
pass."
```

---

## Task 5: Final smoke check

- [ ] **Step 5.1: Full suite + typecheck once more**

Run: `npx tsc --noEmit 2>&1 | tail -5 && npm run test -- --run 2>&1 | tail -5`
Expected: both clean, all tests green.

- [ ] **Step 5.2: Manual smoke plan (user runs)**

Hand off for manual verification:
1. Open chat, click "Create campaign" → composer opens.
2. Fill game + market + app + page + audience + daily budget.
3. Click "Pick creatives…" → Media Browser modal opens.
4. Select 2 assets → modal closes → 2 thumb chips show inline.
5. Click "Build preview" → receipt shows `ADS · 2` section with 2 thumb-prefixed rows.
6. "Publish campaign" button is enabled (not faded).
7. Click Publish → publishes successfully.

---

## Self-Review Checklist

**Spec coverage:**

| Spec section | Task(s) |
|---|---|
| 1. Scope — AssetPickerField new | Task 1 |
| 1. Scope — ComposerForm swap | Task 2 |
| 1. Scope — receipt thumbs | Task 3 |
| 1. Scope — deriveConfirmState relax | Task 4 |
| 1. Scope — fallback code-only when thumb missing | Task 3 Step 3.1 (last two tests) |
| 2. BE coordination (done by BE) | N/A |
| 3.1 AssetPickerField shape | Task 1 |
| 3.2 ComposerForm rewire | Task 2 |
| 3.3 EditableFieldsGroups pair+render | Task 3 |
| 3.4 deriveConfirmState relax | Task 4 |
| 4. Data flow | All tasks combined |
| 5. Error handling + fallbacks | Task 3 Step 3.1 (fallback tests), Task 4 Step 4.1 (`validating` when no riskSummary) |
| 6. Testing | Each task includes tests |
| 7. Rollout — single PR, 4 commits | Task 1–4 each produce 1 commit |

**Placeholder scan:** none — every step has exact code and expected output.

**Type consistency:**
- `AssetConfig` from `@/lib/types` used consistently across Task 1 + Task 2.
- `selectedAssets: AssetConfig[]` naming stable across Task 2 steps.
- `AdCreativeMeta = { thumbUrl; mediaType }` defined in Task 3 Step 3.3 and used in the same task.
- `pairAdCreativeMeta` signature consistent: returns `{ filtered, metaByAdIdx }`.
- `deriveConfirmState` signature matches the existing call site in `ChatPreviewPane.tsx` line 71.
