import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AssetPickerWidget } from "./AssetPickerWidget";
import type { AssetConfig } from "@/lib/types";
import type { ClarificationRequest } from "../../../global-chat-contract";

// Stub AssetPickerField — tests exercise widget glue, not the picker modal.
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
            { assetCode: "asset_b", assetName: "Beta", assetType: "video" } as AssetConfig,
          ])
        }
      >
        stub-pick-two
      </button>
      <span data-testid="picker-count">{value.length}</span>
    </div>
  ),
}));

function makeRequest(): ClarificationRequest {
  return {
    request_id: "req_assets",
    question: "Chọn creative nào?",
    severity: "critical",
    widget: "asset_picker",
    context: { field: "ads[*].creative_ref" },
  };
}

describe("AssetPickerWidget", () => {
  it("Confirm disabled until ≥1 asset picked", () => {
    render(<AssetPickerWidget request={makeRequest()} onConfirm={vi.fn()} />);
    expect(screen.getByRole("button", { name: /xác nhận/i })).toBeDisabled();
  });

  it("picking assets then Confirm submits kind='asset_picker' with asset_codes", () => {
    const onConfirm = vi.fn();
    render(<AssetPickerWidget request={makeRequest()} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("button", { name: "stub-pick-two" }));
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onConfirm).toHaveBeenCalledWith(
      "Tôi chọn: Alpha (asset_a), Beta (asset_b)",
      { kind: "asset_picker", asset_codes: ["asset_a", "asset_b"] },
    );
  });
});
