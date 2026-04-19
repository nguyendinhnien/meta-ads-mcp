import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LockedDisplayWidget } from "./LockedDisplayWidget";

describe("LockedDisplayWidget", () => {
  it("renders current display value + lock icon", () => {
    render(<LockedDisplayWidget path="a.objective" display="APP_INSTALLS" lockReason="structural_field" onClick={vi.fn()} />);
    expect(screen.getByText("APP_INSTALLS")).toBeInTheDocument();
    expect(screen.getByTestId("lock-icon")).toBeInTheDocument();
  });

  it("click fires onClick (A3 will wire structural dialog)", () => {
    const onClick = vi.fn();
    render(<LockedDisplayWidget path="a.objective" display="APP_INSTALLS" lockReason="structural_field" onClick={onClick} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledWith("a.objective");
  });

  it("renders lock reason tooltip label (structural)", () => {
    render(<LockedDisplayWidget path="a.objective" display="APP_INSTALLS" lockReason="structural_field" onClick={vi.fn()} />);
    expect(screen.getByTitle(/structural/i)).toBeInTheDocument();
  });

  it("renders lock reason tooltip label (preserve)", () => {
    render(<LockedDisplayWidget path="a.bidding" display="LOWEST_COST" lockReason="preserve_pattern" onClick={vi.fn()} />);
    expect(screen.getByTitle(/preserve/i)).toBeInTheDocument();
  });
});
