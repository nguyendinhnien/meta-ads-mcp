import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { WelcomeState } from "./WelcomeState";

describe("WelcomeState", () => {
  it("renders the centered headline (Hyper-style empty state)", () => {
    render(<WelcomeState />);
    expect(screen.getByRole("heading", { name: /anh cần em làm gì/i })).toBeInTheDocument();
  });
});
