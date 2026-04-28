import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { DiffSideBySide } from "./DiffSideBySide";

describe("DiffSideBySide", () => {
  it("renders Vietnamese labels for old and new columns", () => {
    render(
      <DiffSideBySide
        oldVersion={{ principle_text: "old", domain: "budget", caveat_inline: null }}
        newVersion={{ principle_text: "new", domain: "creative", caveat_inline: "tip" }}
      />,
    );
    expect(screen.getByText("Trước")).toBeInTheDocument();
    expect(screen.getByText("Sau")).toBeInTheDocument();
  });

  it("highlights changed principle_text fields with diff classes", () => {
    render(
      <DiffSideBySide
        oldVersion={{
          principle_text: "Always validate.",
          domain: "budget",
          caveat_inline: null,
        }}
        newVersion={{
          principle_text: "Always validate twice.",
          domain: "budget",
          caveat_inline: null,
        }}
      />,
    );
    const oldCell = screen.getByTestId("diff-old-principle_text");
    const newCell = screen.getByTestId("diff-new-principle_text");
    expect(oldCell.className).toMatch(/line-through|bg-\[var\(--bg-danger\)\]/);
    expect(newCell.className).toMatch(/bg-\[var\(--bg-success\)\]/);
  });

  it("does not highlight unchanged fields (domain matches)", () => {
    render(
      <DiffSideBySide
        oldVersion={{
          principle_text: "x",
          domain: "budget",
          caveat_inline: null,
        }}
        newVersion={{
          principle_text: "y",
          domain: "budget",
          caveat_inline: null,
        }}
      />,
    );
    const oldDomain = screen.getByTestId("diff-old-domain");
    const newDomain = screen.getByTestId("diff-new-domain");
    // domain unchanged → no diff color classes
    expect(oldDomain.className).not.toMatch(/bg-\[var\(--bg-danger\)\]/);
    expect(newDomain.className).not.toMatch(/bg-\[var\(--bg-success\)\]/);
  });

  it("renders em-dash placeholder for null caveat_inline", () => {
    render(
      <DiffSideBySide
        oldVersion={{ principle_text: "x", domain: "budget", caveat_inline: null }}
        newVersion={{ principle_text: "x", domain: "budget", caveat_inline: null }}
      />,
    );
    const oldCaveat = screen.getByTestId("diff-old-caveat_inline");
    expect(oldCaveat.textContent).toContain("—");
  });

  it("translates domain values to Vietnamese labels in diff cells", () => {
    render(
      <DiffSideBySide
        oldVersion={{ principle_text: "x", domain: "budget", caveat_inline: null }}
        newVersion={{ principle_text: "x", domain: "creative", caveat_inline: null }}
      />,
    );
    expect(screen.getByTestId("diff-old-domain").textContent).toContain("Ngân sách");
    expect(screen.getByTestId("diff-new-domain").textContent).toContain("Sáng tạo");
  });
});
