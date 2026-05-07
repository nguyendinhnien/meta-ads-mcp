import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PreviewListActionBar } from "./PreviewListActionBar";
import type { CampaignListRow } from "../global-chat-contract";

const activeRow: CampaignListRow = {
  id: "cmp_target_1",
  name: "Target Campaign",
  status: "ACTIVE",
};

describe("PreviewListActionBar", () => {
  it("lets a single selected campaign become the adset duplicate target", () => {
    const onAction = vi.fn();

    render(
      <PreviewListActionBar
        selectedRows={[activeRow]}
        onAction={onAction}
        onClear={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /use as target/i }));

    expect(onAction).toHaveBeenCalledWith("use_as_target", ["cmp_target_1"]);
  });

  it("does not show target selection for multiple campaigns", () => {
    render(
      <PreviewListActionBar
        selectedRows={[activeRow, { ...activeRow, id: "cmp_target_2" }]}
        onAction={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: /use as target/i })).not.toBeInTheDocument();
  });
});
