import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { BlockerBanner } from "./BlockerBanner";

describe("BlockerBanner", () => {
  it("renders nothing when reasons is undefined / null / empty array", () => {
    const { container: c1 } = render(<BlockerBanner />);
    expect(c1.firstChild).toBeNull();
    const { container: c2 } = render(<BlockerBanner reasons={null} />);
    expect(c2.firstChild).toBeNull();
    const { container: c3 } = render(<BlockerBanner reasons={[]} />);
    expect(c3.firstChild).toBeNull();
  });

  it("renders nothing when all reasons are blank strings", () => {
    const { container } = render(<BlockerBanner reasons={["", "   "]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders single reason with singular header", () => {
    render(<BlockerBanner reasons={["Asset chưa được duyệt"]} />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText(/Cần xử lý trước khi Publish$/)).toBeInTheDocument();
    expect(screen.getByText("Asset chưa được duyệt")).toBeInTheDocument();
  });

  it("renders multiple reasons with count in header + lists each", () => {
    render(
      <BlockerBanner
        reasons={["Asset chưa duyệt", "Audience size dưới ngưỡng", "Page chưa kết nối FB Pixel"]}
      />,
    );
    expect(screen.getByText(/Cần xử lý trước khi Publish \(3\)/)).toBeInTheDocument();
    expect(screen.getByText("Asset chưa duyệt")).toBeInTheDocument();
    expect(screen.getByText("Audience size dưới ngưỡng")).toBeInTheDocument();
    expect(screen.getByText("Page chưa kết nối FB Pixel")).toBeInTheDocument();
  });
});
