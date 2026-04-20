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
