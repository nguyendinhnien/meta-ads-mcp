import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/api", () => ({
  listPrinciplesApi: vi.fn(),
  getPrincipleApi: vi.fn(),
  createPrincipleApi: vi.fn(),
  updatePrincipleApi: vi.fn(),
  approvePrincipleApi: vi.fn(),
  rejectPrincipleApi: vi.fn(),
  requestChangesPrincipleApi: vi.fn(),
  archivePrincipleApi: vi.fn(),
  getPrincipleHistoryApi: vi.fn(),
}));

import * as api from "@/lib/api";
import { useApiPrinciple } from "./use-api-principle";

const mocked = api as unknown as {
  listPrinciplesApi: ReturnType<typeof vi.fn>;
  createPrincipleApi: ReturnType<typeof vi.fn>;
  updatePrincipleApi: ReturnType<typeof vi.fn>;
  approvePrincipleApi: ReturnType<typeof vi.fn>;
  rejectPrincipleApi: ReturnType<typeof vi.fn>;
  requestChangesPrincipleApi: ReturnType<typeof vi.fn>;
  getPrincipleHistoryApi: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
  Object.values(mocked).forEach((m) => m.mockReset?.());
});

describe("useApiPrinciple", () => {
  it("getPrinciples returns data array on success envelope", async () => {
    mocked.listPrinciplesApi.mockResolvedValue({
      result: "success",
      data: [{ id: "p_1", principle_text: "x", domain: "budget" }],
    });
    const { result } = renderHook(() => useApiPrinciple());
    let res: any;
    await act(async () => {
      res = await result.current.getPrinciples({});
    });
    expect(mocked.listPrinciplesApi).toHaveBeenCalledWith({});
    expect(res.principles).toHaveLength(1);
    expect(res.principles[0].id).toBe("p_1");
  });

  it("getPrinciples normalizes nested data.records or bare arrays", async () => {
    mocked.listPrinciplesApi.mockResolvedValue({
      result: "success",
      data: { records: [{ id: "p_2" }] },
    });
    const { result } = renderHook(() => useApiPrinciple());
    let res: any;
    await act(async () => {
      res = await result.current.getPrinciples({ domain: "budget" });
    });
    expect(res.principles).toHaveLength(1);
    expect(res.principles[0].id).toBe("p_2");
  });

  it("getPrinciples surfaces error.description on non-success envelope", async () => {
    mocked.listPrinciplesApi.mockResolvedValue({
      result: "error",
      error: { code: "FORBIDDEN", description: "Insufficient role" },
    });
    const { result } = renderHook(() => useApiPrinciple());
    let res: any;
    await act(async () => {
      res = await result.current.getPrinciples({});
    });
    expect(res.error).toBe("Insufficient role");
  });

  it("getPrinciples surfaces BE v2 shape error string ({success:false,error:string})", async () => {
    mocked.listPrinciplesApi.mockResolvedValue({
      success: false,
      error: "Permission denied",
      message: "Not found.",
    });
    const { result } = renderHook(() => useApiPrinciple());
    let res: any;
    await act(async () => {
      res = await result.current.getPrinciples({});
    });
    expect(res.error).toBe("Permission denied");
  });

  it("getPrinciples handles Python bare-array response (no envelope)", async () => {
    mocked.listPrinciplesApi.mockResolvedValue([
      { id: "p_py", principle_text: "from python", domain: "general" },
    ]);
    const { result } = renderHook(() => useApiPrinciple());
    let res: any;
    await act(async () => {
      res = await result.current.getPrinciples({});
    });
    expect(res.principles).toHaveLength(1);
    expect(res.principles[0].id).toBe("p_py");
  });

  it("createPrinciple handles Python bare-object response", async () => {
    mocked.createPrincipleApi.mockResolvedValue({
      id: "p_python_new",
      principle_text: "Hello from Python",
      domain: "general",
      approval_status: "draft",
    });
    const { result } = renderHook(() => useApiPrinciple());
    let res: any;
    await act(async () => {
      res = await result.current.createPrinciple({
        principle_text: "Hello from Python",
        domain: "general",
      });
    });
    expect(res.result).toBe("success");
    expect(res.principle.id).toBe("p_python_new");
  });

  it("createPrinciple surfaces FastAPI {detail:{message}} on axios 4xx", async () => {
    mocked.createPrincipleApi.mockRejectedValue({
      response: {
        status: 403,
        data: {
          detail: {
            type: "WORKSPACE_ROLE_DENIED",
            message: "Bạn không có quyền tạo nguyên tắc.",
            required_any_of: ["admin", "approverL1", "approverL2"],
          },
        },
      },
    });
    const { result } = renderHook(() => useApiPrinciple());
    let res: any;
    await act(async () => {
      res = await result.current.createPrinciple({
        principle_text: "x",
        domain: "general",
      });
    });
    expect(res.result).toBe("error");
    expect(res.error).toBe("Bạn không có quyền tạo nguyên tắc.");
  });

  it("createPrinciple posts and returns the principle on success", async () => {
    mocked.createPrincipleApi.mockResolvedValue({
      result: "success",
      data: { id: "p_new", approval_status: "draft" },
    });
    const { result } = renderHook(() => useApiPrinciple());
    let res: any;
    await act(async () => {
      res = await result.current.createPrinciple({
        principle_text: "Test",
        domain: "budget",
      });
    });
    expect(mocked.createPrincipleApi).toHaveBeenCalledWith({
      principle_text: "Test",
      domain: "budget",
    });
    expect(res.result).toBe("success");
    expect(res.principle.id).toBe("p_new");
  });

  it("submitPrinciple PUTs an existing principle to trigger pending_approval", async () => {
    mocked.updatePrincipleApi.mockResolvedValue({
      result: "success",
      data: { id: "p_1", approval_status: "pending_approval" },
    });
    const { result } = renderHook(() => useApiPrinciple());
    let res: any;
    await act(async () => {
      res = await result.current.submitPrinciple("p_1", {
        principle_text: "Updated",
        domain: "creative",
      });
    });
    expect(mocked.updatePrincipleApi).toHaveBeenCalledWith("p_1", {
      principle_text: "Updated",
      domain: "creative",
    });
    expect(res.principle.approval_status).toBe("pending_approval");
  });

  it("approvePrinciple POSTs empty body", async () => {
    mocked.approvePrincipleApi.mockResolvedValue({
      result: "success",
      data: { id: "p_1", approval_status: "approved" },
    });
    const { result } = renderHook(() => useApiPrinciple());
    await act(async () => {
      await result.current.approvePrinciple("p_1");
    });
    expect(mocked.approvePrincipleApi).toHaveBeenCalledWith("p_1");
  });

  it("rejectPrinciple POSTs reason payload", async () => {
    mocked.rejectPrincipleApi.mockResolvedValue({
      result: "success",
      data: { id: "p_1", approval_status: "rejected" },
    });
    const { result } = renderHook(() => useApiPrinciple());
    await act(async () => {
      await result.current.rejectPrinciple("p_1", "Off policy");
    });
    expect(mocked.rejectPrincipleApi).toHaveBeenCalledWith("p_1", "Off policy");
  });

  it("requestChangesPrinciple POSTs comment payload", async () => {
    mocked.requestChangesPrincipleApi.mockResolvedValue({
      result: "success",
      data: { id: "p_1", approval_status: "changes_requested" },
    });
    const { result } = renderHook(() => useApiPrinciple());
    await act(async () => {
      await result.current.requestChangesPrinciple("p_1", "Tighten wording");
    });
    expect(mocked.requestChangesPrincipleApi).toHaveBeenCalledWith(
      "p_1",
      "Tighten wording",
    );
  });

  it("getPrincipleHistory returns versions array", async () => {
    mocked.getPrincipleHistoryApi.mockResolvedValue({
      result: "success",
      data: {
        principle_id: "p_1",
        versions: [{ version_number: 2, snapshot: {}, changed_at: "", changed_by: "u", change_reason: null }],
      },
    });
    const { result } = renderHook(() => useApiPrinciple());
    let res: any;
    await act(async () => {
      res = await result.current.getPrincipleHistory("p_1");
    });
    expect(res.history.versions).toHaveLength(1);
  });

  it("network throw is captured as error result", async () => {
    mocked.listPrinciplesApi.mockRejectedValue(new Error("network down"));
    const { result } = renderHook(() => useApiPrinciple());
    let res: any;
    await act(async () => {
      res = await result.current.getPrinciples({});
    });
    expect(res.error).toBeDefined();
  });
});
