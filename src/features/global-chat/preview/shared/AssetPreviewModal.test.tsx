import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { AssetConfig } from "@/lib/types";
import { AssetPreviewModal } from "./AssetPreviewModal";

function makeAsset(overrides: Partial<AssetConfig> = {}): AssetConfig {
  return {
    assetCode: "asset_xyz",
    assetName: "Q1 banner v3",
    assetType: "image",
    thumbPathFull: "https://cdn/thumb.jpg",
    videoThumbnailPathFull: "",
    filePathFull: "https://cdn/full.jpg",
    ...overrides,
  } as AssetConfig;
}

describe("AssetPreviewModal", () => {
  it("does not render when open=false", () => {
    render(
      <AssetPreviewModal
        asset={makeAsset()}
        fallbackCode="asset_xyz"
        open={false}
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.queryByText("Q1 banner v3")).not.toBeInTheDocument();
  });

  it("image asset renders <img> with filePathFull", () => {
    render(
      <AssetPreviewModal
        asset={makeAsset({ assetType: "image", filePathFull: "https://cdn/photo.jpg" })}
        fallbackCode="asset_xyz"
        open
        onOpenChange={vi.fn()}
      />,
    );
    const img = screen.getByTestId("asset-preview-image");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "https://cdn/photo.jpg");
  });

  it("video asset renders <video> with controls + poster", () => {
    render(
      <AssetPreviewModal
        asset={makeAsset({
          assetType: "video",
          filePathFull: "https://cdn/video.mp4",
          videoThumbnailPathFull: "https://cdn/poster.jpg",
        })}
        fallbackCode="asset_xyz"
        open
        onOpenChange={vi.fn()}
      />,
    );
    const video = screen.getByTestId("asset-preview-video") as HTMLVideoElement;
    expect(video).toBeInTheDocument();
    expect(video).toHaveAttribute("src", "https://cdn/video.mp4");
    expect(video).toHaveAttribute("poster", "https://cdn/poster.jpg");
    // React sets muted/autoPlay as DOM properties, not HTML attributes.
    expect(video.controls).toBe(true);
    expect(video.autoplay).toBe(true);
    expect(video.muted).toBe(true);
  });

  it("loading state shows spinner copy + skips media render", () => {
    render(
      <AssetPreviewModal
        asset={null}
        fallbackCode="asset_xyz"
        loading
        open
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.getByText(/Loading asset/i)).toBeInTheDocument();
    expect(screen.queryByTestId("asset-preview-image")).not.toBeInTheDocument();
    expect(screen.queryByTestId("asset-preview-video")).not.toBeInTheDocument();
  });

  it("error state shows the error message and falls back code in header", () => {
    render(
      <AssetPreviewModal
        asset={null}
        fallbackCode="asset_xyz"
        error="404 not found"
        open
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.getByText(/Failed to load asset: 404 not found/)).toBeInTheDocument();
    // fallbackCode appears in both the header name slot and the code mono slot.
    expect(screen.getAllByText("asset_xyz").length).toBeGreaterThan(0);
  });

  it("renders 'Used in adsets #1 #2 #3' footer when usedInAdsets supplied", () => {
    render(
      <AssetPreviewModal
        asset={makeAsset()}
        fallbackCode="asset_xyz"
        usedInAdsets={[1, 2, 3]}
        open
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.getByText(/Used in adsets/)).toBeInTheDocument();
    expect(screen.getByText("#1 #2 #3")).toBeInTheDocument();
  });

  it("singular footer copy for one adset", () => {
    render(
      <AssetPreviewModal
        asset={makeAsset()}
        fallbackCode="asset_xyz"
        usedInAdsets={[2]}
        open
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.getByText(/Used in adset/)).toBeInTheDocument();
    expect(screen.getByText("#2")).toBeInTheDocument();
  });
});
