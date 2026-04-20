import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { WelcomeState } from "./WelcomeState";

describe("WelcomeState", () => {
  it("renders welcome copy + 4 quick action buttons", () => {
    render(<WelcomeState onPick={vi.fn()} />);
    expect(screen.getByText(/em có thể help anh/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create campaign/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /edit campaign/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /duplicate campaign/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /analyze/i })).toBeInTheDocument();
  });

  it("marks analyze with beta badge", () => {
    render(<WelcomeState onPick={vi.fn()} />);
    expect(screen.getByText(/\[beta\]/i)).toBeInTheDocument();
  });

  it("calls onPick with template + cursorAt when Create clicked", () => {
    const onPick = vi.fn();
    render(<WelcomeState onPick={onPick} />);
    fireEvent.click(screen.getByRole("button", { name: /create campaign/i }));
    expect(onPick).toHaveBeenCalledWith(
      expect.stringContaining("Tạo campaign UA cho game"),
      "[tên game]",
    );
  });
});
