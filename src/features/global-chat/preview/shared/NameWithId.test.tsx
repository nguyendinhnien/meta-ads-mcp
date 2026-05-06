import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { NameWithId } from "./NameWithId";

describe("NameWithId", () => {
  it("renders both name and id in mono parens when both supplied", () => {
    const { container } = render(<NameWithId name="Buraco Trinh audience" id="23850639857340704" />);
    expect(screen.getByText("Buraco Trinh audience")).toBeInTheDocument();
    expect(screen.getByText("(23850639857340704)")).toBeInTheDocument();
    expect(container.querySelector(".font-mono")).toBeTruthy();
  });

  it("renders only the name when id is missing", () => {
    render(<NameWithId name="Cacheta Pife" />);
    expect(screen.getByText("Cacheta Pife")).toBeInTheDocument();
    expect(screen.queryByText(/\(/)).not.toBeInTheDocument();
  });

  it("renders the id as the primary token when name is missing", () => {
    render(<NameWithId id="aud_99" />);
    expect(screen.getByText("aud_99")).toBeInTheDocument();
    // No name span → id stands alone, no parens wrapper.
    expect(screen.queryByText("(aud_99)")).not.toBeInTheDocument();
  });

  it("returns null when both name and id are blank", () => {
    const { container } = render(<NameWithId name="" id={null} />);
    expect(container.firstChild).toBeNull();
  });

  it("collapses redundant parens when name === id (BE returned no display name)", () => {
    render(<NameWithId name="asset_xyz" id="asset_xyz" />);
    expect(screen.getByText("asset_xyz")).toBeInTheDocument();
    // The id-in-parens slot is suppressed because it would duplicate the name.
    expect(screen.queryByText("(asset_xyz)")).not.toBeInTheDocument();
  });
});
