import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SlashCommandMenu } from "./SlashCommandMenu";

describe("SlashCommandMenu", () => {
  it("renders filtered commands", () => {
    render(<SlashCommandMenu filter="/d" onSelect={vi.fn()} />);
    expect(screen.getByText("/dup")).toBeInTheDocument();
    expect(screen.getByText("/duplicate")).toBeInTheDocument();
    expect(screen.queryByText("/new")).toBeNull();
  });

  it("renders nothing when no match", () => {
    const { container } = render(<SlashCommandMenu filter="/xyz" onSelect={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });

  it("calls onSelect with command on click", () => {
    const onSelect = vi.fn();
    render(<SlashCommandMenu filter="/n" onSelect={onSelect} />);
    fireEvent.click(screen.getByText("/new"));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ cmd: "/new" }));
  });
});
