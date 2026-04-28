import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { PrincipleListRow } from "./PrincipleListRow";
import type { Principle } from "@/lib/types/principle";

function p(overrides: Partial<Principle> = {}): Principle {
  return {
    id: "p_1",
    principle_text: "Always validate budgets before activation.",
    domain: "budget",
    caveat_inline: null,
    status: "active",
    approval_status: "draft",
    pending_approver_id: null,
    approved_by_secondary: null,
    approved_at: null,
    version_number: 1,
    created_at: "2026-04-25T00:00:00Z",
    updated_at: "2026-04-25T00:00:00Z",
    created_by: "u_a",
    updated_by: "u_a",
    ...overrides,
  };
}

function renderRow(principle: Principle) {
  const onClick = vi.fn();
  render(
    <table>
      <tbody>
        <PrincipleListRow principle={principle} onClick={onClick} />
      </tbody>
    </table>,
  );
  return { onClick };
}

describe("PrincipleListRow", () => {
  it("renders Vietnamese domain + status labels", () => {
    renderRow(p({ domain: "budget", approval_status: "approved" }));
    expect(screen.getByText("Ngân sách")).toBeInTheDocument();
    expect(screen.getByText("Đã duyệt")).toBeInTheDocument();
  });

  it("shows pending badge text only for pending_approval status", () => {
    const { unmount } = render(
      <table>
        <tbody>
          <PrincipleListRow
            principle={p({ approval_status: "draft" })}
            onClick={vi.fn()}
          />
        </tbody>
      </table>,
    );
    expect(screen.queryByText(/Chờ duyệt cấp 2/)).not.toBeInTheDocument();
    unmount();

    render(
      <table>
        <tbody>
          <PrincipleListRow
            principle={p({ approval_status: "pending_approval" })}
            onClick={vi.fn()}
          />
        </tbody>
      </table>,
    );
    expect(screen.getByText(/Chờ duyệt cấp 2 \(đang phân công\)/)).toBeInTheDocument();
  });

  it("truncates principle_text past 80 chars with ellipsis", () => {
    const long = "x".repeat(100);
    renderRow(p({ principle_text: long }));
    const expected = `${"x".repeat(80)}…`;
    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it("calls onClick when row is clicked", () => {
    const { onClick } = renderRow(p());
    screen.getByTestId("principle-row-p_1").click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
