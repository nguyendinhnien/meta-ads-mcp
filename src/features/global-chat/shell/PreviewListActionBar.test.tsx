import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PreviewListActionBar } from "./PreviewListActionBar";
import type { CampaignListRow } from "../global-chat-contract";

const activeRow: CampaignListRow = {
  id: "cmp_target_1",
  name: "Target Campaign",
  status: "ACTIVE",
};

describe("PreviewListActionBar", () => {
  it("does not show legacy target selection for a single campaign", () => {
    render(
      <PreviewListActionBar
        selectedRows={[activeRow]}
        onAction={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: /use as target/i })).not.toBeInTheDocument();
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
