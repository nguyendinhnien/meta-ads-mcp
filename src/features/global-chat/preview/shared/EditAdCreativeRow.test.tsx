import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { EditAdCreativeRow } from "./EditAdCreativeRow";

// Module-mock useAssetDetail so tests don't fire real fetch — the hook
// shape is small enough to fake inline per case via the mock setter.
const mockState = vi.hoisted(() => ({ asset: null as unknown, loading: false, error: null as string | null }));
vi.mock("./use-asset-detail", () => ({
  useAssetDetail: () => mockState,
}));

vi.mock("@/components/layout/pages/campaign-manage/asset-browser", () => ({
  AssetBrowser: ({ open, handleAddAd }: { open: boolean; handleAddAd?: (a: { assetCode: string }) => void }) =>
    open ? (
      <div data-testid="asset-browser">
        <button type="button" onClick={() => handleAddAd?.({ assetCode: "asset_new" } as never)}>
          Pick asset_new
        </button>
      </div>
    ) : null,
}));

describe("EditAdCreativeRow", () => {
  it("renders loading state while asset detail is fetching", () => {
    Object.assign(mockState, { asset: null, loading: true, error: null });
    render(<EditAdCreativeRow value="asset_xyz" changed={false} onChange={() => {}} />);
    expect(screen.getByText(/loading…/i)).toBeInTheDocument();
  });

  it("renders asset name + id when detail resolves; thumb is clickable", () => {
    Object.assign(mockState, {
      asset: {
        assetCode: "asset_xyz",
        assetName: "ua_booster_video_21",
        assetType: "video",
        thumbPathFull: "https://cdn/thumb.jpg",
        videoThumbnailPathFull: "https://cdn/poster.jpg",
        filePathFull: "https://cdn/video.mp4",
      },
      loading: false,
      error: null,
    });
    render(<EditAdCreativeRow value="asset_xyz" changed={false} onChange={() => {}} />);
    expect(screen.getByText("ua_booster_video_21")).toBeInTheDocument();
    expect(screen.getByLabelText(/preview creative/i)).toBeEnabled();
  });

  it("falls back to 'name unavailable' when detail errors", () => {
    Object.assign(mockState, { asset: null, loading: false, error: "fetch failed" });
    render(<EditAdCreativeRow value="asset_broken" changed={false} onChange={() => {}} />);
    expect(screen.getByText(/name unavailable/i)).toBeInTheDocument();
  });

  it("opens AssetBrowser when Swap button is clicked, fires onChange on pick", () => {
    Object.assign(mockState, { asset: null, loading: false, error: null });
    const onChange = vi.fn();
    render(<EditAdCreativeRow value="asset_old" changed={false} onChange={onChange} />);
    expect(screen.queryByTestId("asset-browser")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /swap creative/i }));
    expect(screen.getByTestId("asset-browser")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /pick asset_new/i }));
    expect(onChange).toHaveBeenCalledWith("asset_new");
  });

  it("renders 'was: <code>' hint when changed=true and originalCode supplied", () => {
    Object.assign(mockState, { asset: null, loading: false, error: null });
    render(
      <EditAdCreativeRow
        value="asset_new"
        originalCode="asset_old"
        changed
        onChange={() => {}}
      />,
    );
    expect(screen.getByText(/was:/i)).toBeInTheDocument();
    expect(screen.getByText("asset_old")).toBeInTheDocument();
  });

  it("disables thumb preview button when value is empty", () => {
    Object.assign(mockState, { asset: null, loading: false, error: null });
    render(<EditAdCreativeRow value="" changed={false} onChange={() => {}} />);
    expect(screen.getByLabelText(/preview creative/i)).toBeDisabled();
  });
});
