import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { V2PageFrame } from "./V2PageFrame";

vi.mock("@/components/ui/sidebar", () => ({
  SidebarTrigger: () => <button type="button">Toggle Sidebar</button>,
}));

describe("V2PageFrame", () => {
  it("renders title, description, meta, actions, toolbar, and children", () => {
    render(
      <V2PageFrame
        title="Agents"
        description="Manage AI operators."
        meta={<span>local catalog</span>}
        actions={<button type="button">Create</button>}
        toolbar={<input aria-label="Search agents" />}
      >
        <div>Agent grid</div>
      </V2PageFrame>,
    );

    expect(screen.getByRole("heading", { name: "Agents" })).toBeInTheDocument();
    expect(screen.getByText("Manage AI operators.")).toBeInTheDocument();
    expect(screen.getByText("local catalog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create" })).toBeInTheDocument();
    expect(screen.getByLabelText("Search agents")).toBeInTheDocument();
    expect(screen.getByText("Agent grid")).toBeInTheDocument();
  });
});
