import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/api", () => ({
  listMetricsApi: vi.fn(),
  getMetricApi: vi.fn(),
  createMetricApi: vi.fn(),
  updateMetricApi: vi.fn(),
  deleteMetricApi: vi.fn(),
  getMetricHistoryApi: vi.fn(),
}));

import * as api from "@/lib/api";
import { useApiMetric } from "./use-api-metric";

const mocked = api as unknown as {
  listMetricsApi: ReturnType<typeof vi.fn>;
  getMetricApi: ReturnType<typeof vi.fn>;
  createMetricApi: ReturnType<typeof vi.fn>;
  updateMetricApi: ReturnType<typeof vi.fn>;
  deleteMetricApi: ReturnType<typeof vi.fn>;
  getMetricHistoryApi: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
  Object.values(mocked).forEach((m) => m.mockReset?.());
});

describe("useApiMetric", () => {
  it("listMetrics returns array on raw BE response", async () => {
    mocked.listMetricsApi.mockResolvedValue([
      {
        id: "m_1",
        metric_key: "cpi_d7",
        definition: "Cost per install at day 7",
        attribution_source: "appsflyer_skadnetwork",
        unit: "USD",
        caveats: null,
        mcp_binding: null,
        updated_at: null,
      },
    ]);
    const { result } = renderHook(() => useApiMetric());
    let res: any;
    await act(async () => {
      res = await result.current.listMetrics();
    });
    expect(res.metrics).toHaveLength(1);
    expect(res.metrics[0].metric_key).toBe("cpi_d7");
  });

  it("createMetric posts payload and returns metric on success", async () => {
    mocked.createMetricApi.mockResolvedValue({
      id: "m_new",
      metric_key: "ltv_d30",
    });
    const { result } = renderHook(() => useApiMetric());
    let res: any;
    await act(async () => {
      res = await result.current.createMetric({
        metric_key: "ltv_d30",
        definition: "LTV at d30",
        attribution_source: "internal",
        unit: "USD",
      });
    });
    expect(res.result).toBe("success");
    expect(res.metric.id).toBe("m_new");
  });

  it("deleteMetric returns success on 204 path", async () => {
    mocked.deleteMetricApi.mockResolvedValue({ result: "success", status: 204 });
    const { result } = renderHook(() => useApiMetric());
    let res: any;
    await act(async () => {
      res = await result.current.deleteMetric("m_1");
    });
    expect(res.result).toBe("success");
  });

  it("deleteMetric surfaces 4xx detail as error", async () => {
    mocked.deleteMetricApi.mockRejectedValue({
      response: { data: { detail: "Forbidden" } },
    });
    const { result } = renderHook(() => useApiMetric());
    let res: any;
    await act(async () => {
      res = await result.current.deleteMetric("m_1");
    });
    expect(res.result).toBe("error");
    expect(res.error).toBe("Forbidden");
  });
});
