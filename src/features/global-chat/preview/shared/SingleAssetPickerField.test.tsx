import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SingleAssetPickerField } from "./SingleAssetPickerField";

vi.mock("@/components/layout/pages/campaign-manage/asset-browser", () => ({
  AssetBrowser: ({ open, handleAddAd }: { open: boolean; handleAddAd?: (a: { assetCode: string }) => void }) =>
    open ? (
      <div data-testid="asset-browser">
        <button type="button" onClick={() => handleAddAd?.({ assetCode: "asset_picked" } as never)}>
          Pick asset_picked
        </button>
      </div>
    ) : null,
}));

describe("SingleAssetPickerField", () => {
  it("renders the trigger from renderTrigger prop", () => {
    render(
      <SingleAssetPickerField
        value={null}
        onChange={() => {}}
        renderTrigger={(open) => (
          <button type="button" onClick={open}>
            Swap creative
          </button>
        )}
      />,
    );
    expect(screen.getByRole("button", { name: /swap creative/i })).toBeInTheDocument();
    expect(screen.queryByTestId("asset-browser")).not.toBeInTheDocument();
  });

  it("opens AssetBrowser when trigger fires", () => {
    render(
      <SingleAssetPickerField
        value={null}
        onChange={() => {}}
        renderTrigger={(open) => (
          <button type="button" onClick={open}>
            Swap
          </button>
        )}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /swap/i }));
    expect(screen.getByTestId("asset-browser")).toBeInTheDocument();
  });

  it("fires onChange with picked assetCode and closes the modal", () => {
    const onChange = vi.fn();
    render(
      <SingleAssetPickerField
        value="asset_old"
        onChange={onChange}
        renderTrigger={(open) => (
          <button type="button" onClick={open}>
            Swap
          </button>
        )}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /swap/i }));
    fireEvent.click(screen.getByRole("button", { name: /pick asset_picked/i }));
    expect(onChange).toHaveBeenCalledWith("asset_picked");
    expect(screen.queryByTestId("asset-browser")).not.toBeInTheDocument();
  });

  it("trigger no-ops when disabled", () => {
    render(
      <SingleAssetPickerField
        value={null}
        onChange={() => {}}
        disabled
        renderTrigger={(open) => (
          <button type="button" onClick={open}>
            Swap
          </button>
        )}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /swap/i }));
    expect(screen.queryByTestId("asset-browser")).not.toBeInTheDocument();
  });
});
