import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/api", () => ({
  listAppsV2Api: vi.fn(),
  getAppV2Api: vi.fn(),
  createAppV2Api: vi.fn(),
  updateAppV2Api: vi.fn(),
  archiveAppV2Api: vi.fn(),
  getAppV2HistoryApi: vi.fn(),
}));

import * as api from "@/lib/api";
import { useApiAppV2 } from "./use-api-app-v2";

const mocked = api as unknown as {
  listAppsV2Api: ReturnType<typeof vi.fn>;
  getAppV2Api: ReturnType<typeof vi.fn>;
  createAppV2Api: ReturnType<typeof vi.fn>;
  updateAppV2Api: ReturnType<typeof vi.fn>;
  archiveAppV2Api: ReturnType<typeof vi.fn>;
  getAppV2HistoryApi: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
  Object.values(mocked).forEach((m) => m.mockReset?.());
});

describe("useApiAppV2", () => {
  it("listApps returns array on raw BE response", async () => {
    mocked.listAppsV2Api.mockResolvedValue([
      {
        id: "a_1",
        appName: "subway_surfers",
        genre: "endless_runner",
        target_markets: ["US", "TH"],
        current_ltv_d30: 1.23,
        ltv_currency: "USD",
        active: true,
        updated_at: null,
      },
    ]);
    const { result } = renderHook(() => useApiAppV2());
    let res: any;
    await act(async () => {
      res = await result.current.listApps();
    });
    expect(res.apps).toHaveLength(1);
    expect(res.apps[0].appName).toBe("subway_surfers");
  });

  it("listApps unwraps envelope-wrapped response", async () => {
    mocked.listAppsV2Api.mockResolvedValue({
      result: "success",
      data: [{ id: "a_2", appName: "candy_crush" }],
    });
    const { result } = renderHook(() => useApiAppV2());
    let res: any;
    await act(async () => {
      res = await result.current.listApps();
    });
    expect(res.apps).toHaveLength(1);
    expect(res.apps[0].id).toBe("a_2");
  });

  it("listApps surfaces axios 4xx detail as error", async () => {
    mocked.listAppsV2Api.mockRejectedValue({
      response: { data: { detail: "Insufficient role" } },
    });
    const { result } = renderHook(() => useApiAppV2());
    let res: any;
    await act(async () => {
      res = await result.current.listApps();
    });
    expect(res.error).toBe("Insufficient role");
  });

  it("createApp returns success result on raw BE response", async () => {
    mocked.createAppV2Api.mockResolvedValue({
      id: "a_new",
      appName: "new_app",
      active: true,
    });
    const { result } = renderHook(() => useApiAppV2());
    let res: any;
    await act(async () => {
      res = await result.current.createApp({
        appName: "new_app",
        target_markets: ["US"],
        ltv_currency: "USD",
      });
    });
    expect(res.result).toBe("success");
    expect(res.app.id).toBe("a_new");
  });

  it("archiveApp returns updated AppOut with active=false", async () => {
    mocked.archiveAppV2Api.mockResolvedValue({
      id: "a_1",
      appName: "subway_surfers",
      active: false,
    });
    const { result } = renderHook(() => useApiAppV2());
    let res: any;
    await act(async () => {
      res = await result.current.archiveApp("a_1");
    });
    expect(res.result).toBe("success");
    expect(res.app.active).toBe(false);
  });
});
