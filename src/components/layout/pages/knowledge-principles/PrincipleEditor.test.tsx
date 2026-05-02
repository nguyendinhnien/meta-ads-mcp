import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
}));

const createMock = vi.fn();
const submitMock = vi.fn();
vi.mock("@/lib/hooks/use-api-principle", () => ({
  useApiPrinciple: () => ({
    isLoading: false,
    isError: false,
    createPrinciple: createMock,
    submitPrinciple: submitMock,
    getPrinciple: vi.fn(),
    approvePrinciple: vi.fn(),
    rejectPrinciple: vi.fn(),
    requestChangesPrinciple: vi.fn(),
    archivePrinciple: vi.fn(),
    getPrincipleHistory: vi.fn(),
    getPrinciples: vi.fn(),
  }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import { PrincipleEditor } from "./PrincipleEditor";
import type { Principle } from "@/lib/types/principle";

beforeEach(() => {
  pushMock.mockReset();
  createMock.mockReset();
  submitMock.mockReset();
});

describe("PrincipleEditor (mode=new)", () => {
  it("renders Vietnamese title + submit button", () => {
    render(<PrincipleEditor mode="new" />);
    expect(screen.getByText("Tạo nguyên tắc mới")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Gửi để duyệt" })).toBeInTheDocument();
  });

  it("calls createPrinciple → submitPrinciple chain on submit", async () => {
    createMock.mockResolvedValue({
      result: "success",
      principle: { id: "p_new" },
    });
    submitMock.mockResolvedValue({
      result: "success",
      principle: { id: "p_new", approval_status: "pending_approval" },
    });

    render(<PrincipleEditor mode="new" />);

    const textarea = screen.getAllByRole("textbox")[0];
    fireEvent.change(textarea, { target: { value: "Use only verified sources." } });

    fireEvent.click(screen.getByRole("button", { name: "Gửi để duyệt" }));

    await waitFor(() => expect(createMock).toHaveBeenCalled());
    expect(createMock).toHaveBeenCalledWith({
      principle_text: "Use only verified sources.",
      domain: "general",
      caveat_inline: null,
    });
    await waitFor(() => expect(submitMock).toHaveBeenCalledWith("p_new", expect.any(Object)));
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/knowledge/principles"));
  });

  it("does NOT submit when principle_text is empty (zod min(1) blocks)", async () => {
    render(<PrincipleEditor mode="new" />);
    fireEvent.click(screen.getByRole("button", { name: "Gửi để duyệt" }));
    await waitFor(() => {
      expect(createMock).not.toHaveBeenCalled();
    });
  });
});

describe("PrincipleEditor (mode=edit)", () => {
  const draft: Principle = {
    id: "p_existing",
    principle_text: "Existing text.",
    domain: "creative",
    caveat_inline: null,
    status: "active",
    approval_status: "draft",
    pending_approver_id: null,
    approved_by_secondary: null,
    approved_at: null,
    version_number: 1,
    created_at: "",
    updated_at: "",
    created_by: "u_a",
    updated_by: "u_a",
  };

  it("submitPrinciple PUT is called with existing id", async () => {
    submitMock.mockResolvedValue({
      result: "success",
      principle: { ...draft, approval_status: "pending_approval" },
    });

    render(<PrincipleEditor mode="edit" initial={draft} />);
    fireEvent.click(screen.getByRole("button", { name: "Gửi để duyệt" }));
    await waitFor(() =>
      expect(submitMock).toHaveBeenCalledWith("p_existing", expect.any(Object)),
    );
  });

  it("locks form when initial.approval_status is pending_approval (banner shown)", () => {
    const pending = { ...draft, approval_status: "pending_approval" as const };
    render(<PrincipleEditor mode="edit" initial={pending} />);
    expect(
      screen.getByText("Đang chờ duyệt — không chỉnh sửa được trong khi chờ"),
    ).toBeInTheDocument();
    const submitBtn = screen.getByRole("button", { name: "Gửi để duyệt" });
    expect(submitBtn).toBeDisabled();
  });
});
