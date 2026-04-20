import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { DiffDisplay } from "./DiffDisplay";

describe("DiffDisplay", () => {
  it("renders before → after with arrow", () => {
    render(<DiffDisplay before="$50.00" after="$75.00" />);
    expect(screen.getByText("$50.00")).toBeInTheDocument();
    expect(screen.getByText("$75.00")).toBeInTheDocument();
    expect(screen.getByText("→")).toBeInTheDocument();
  });

  it("applies destructive tone when before === after (shouldn't happen, defensive)", () => {
    render(<DiffDisplay before="same" after="same" />);
    expect(screen.getAllByText("same")[0].parentElement?.className).toMatch(/text-muted/);
  });

  it("shows optional delta label (e.g. +50%)", () => {
    render(<DiffDisplay before={50} after={75} delta="+50%" />);
    expect(screen.getByText(/\+50%/)).toBeInTheDocument();
  });

  it("accepts number values via toString", () => {
    render(<DiffDisplay before={50} after={75} />);
    expect(screen.getByText("50")).toBeInTheDocument();
    expect(screen.getByText("75")).toBeInTheDocument();
  });
});
