import { describe, it, expect, vi } from "vitest";
import { render, fireEvent, screen } from "@testing-library/react";
import { AssetPickerWidgetBody } from "./AssetPickerWidgetBody";
import type { AssetConfig } from "@/lib/types";
import type { ClarificationRequest } from "../../../global-chat-contract";

vi.mock("../AssetPickerField", () => ({
  AssetPickerField: ({
    value,
    onChange,
  }: {
    value: AssetConfig[];
    onChange: (v: AssetConfig[]) => void;
  }) => (
    <div>
      <button
        onClick={() =>
          onChange([
            { assetCode: "asset_a", assetName: "Alpha", assetType: "image" } as AssetConfig,
          ])
        }
      >
        stub-pick-one
      </button>
      <span data-testid="picker-count">{value.length}</span>
    </div>
  ),
}));

function makeRequest(): ClarificationRequest {
  return {
    request_id: "req_assets",
    question: "Chọn creative",
    severity: "critical",
    widget: "asset_picker",
  };
}

describe("AssetPickerWidgetBody", () => {
  it("emits null on mount (no assets picked)", () => {
    const onChange = vi.fn();
    render(<AssetPickerWidgetBody request={makeRequest()} onChange={onChange} />);
    expect(onChange).toHaveBeenCalledWith(null, "");
  });

  it("emits asset_picker value after picking", () => {
    const onChange = vi.fn();
    render(<AssetPickerWidgetBody request={makeRequest()} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "stub-pick-one" }));
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toEqual({ kind: "asset_picker", asset_codes: ["asset_a"] });
    expect(lastCall[1]).toBe("Tôi chọn: Alpha (asset_a)");
  });
});
