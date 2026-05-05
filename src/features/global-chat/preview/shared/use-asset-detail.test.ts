import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useAssetDetail, __resetAssetDetailCache } from "./use-asset-detail";

vi.mock("@/lib/api", () => ({
  getAssetApi: vi.fn(),
}));

vi.mock("@/lib/utils", () => ({
  formatAsset: (data: unknown) => data,
}));

import { getAssetApi } from "@/lib/api";

const mockGetAsset = getAssetApi as unknown as ReturnType<typeof vi.fn>;

describe("useAssetDetail", () => {
  beforeEach(() => {
    __resetAssetDetailCache();
    mockGetAsset.mockReset();
  });

  it("returns loading=true initially when assetCode is provided, then loaded asset", async () => {
    mockGetAsset.mockResolvedValueOnce({
      result: "success",
      data: { assetCode: "asset_a", assetName: "Banner v1", assetType: "image" },
    });
    const { result } = renderHook(() => useAssetDetail("asset_a"));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.asset?.assetName).toBe("Banner v1");
    expect(result.current.error).toBeNull();
  });

  it("returns loading=false + null when assetCode is null", () => {
    const { result } = renderHook(() => useAssetDetail(null));
    expect(result.current.loading).toBe(false);
    expect(result.current.asset).toBeNull();
    expect(mockGetAsset).not.toHaveBeenCalled();
  });

  it("multiple concurrent calls with same code share a single fetch", async () => {
    mockGetAsset.mockResolvedValue({
      result: "success",
      data: { assetCode: "asset_b", assetName: "Banner v2", assetType: "image" },
    });
    const { result: r1 } = renderHook(() => useAssetDetail("asset_b"));
    const { result: r2 } = renderHook(() => useAssetDetail("asset_b"));
    const { result: r3 } = renderHook(() => useAssetDetail("asset_b"));
    await waitFor(() => expect(r1.current.loading).toBe(false));
    await waitFor(() => expect(r2.current.loading).toBe(false));
    await waitFor(() => expect(r3.current.loading).toBe(false));
    expect(mockGetAsset).toHaveBeenCalledTimes(1);
    expect(r1.current.asset?.assetName).toBe("Banner v2");
    expect(r2.current.asset?.assetName).toBe("Banner v2");
    expect(r3.current.asset?.assetName).toBe("Banner v2");
  });

  it("error path surfaces error string and clears cache so next call retries", async () => {
    mockGetAsset.mockResolvedValueOnce({ result: "error", errorMessage: "404 not found" });
    const { result } = renderHook(() => useAssetDetail("asset_missing"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("404 not found");
    expect(result.current.asset).toBeNull();

    // Second mount should retry (cache was cleared on rejection).
    mockGetAsset.mockResolvedValueOnce({
      result: "success",
      data: { assetCode: "asset_missing", assetName: "Recovered", assetType: "image" },
    });
    const { result: result2 } = renderHook(() => useAssetDetail("asset_missing"));
    await waitFor(() => expect(result2.current.loading).toBe(false));
    expect(result2.current.asset?.assetName).toBe("Recovered");
    expect(mockGetAsset).toHaveBeenCalledTimes(2);
  });

  it("changing assetCode triggers a new fetch", async () => {
    mockGetAsset.mockImplementation(({ asset_code }: { asset_code: string }) =>
      Promise.resolve({
        result: "success",
        data: { assetCode: asset_code, assetName: `Name ${asset_code}`, assetType: "image" },
      }),
    );
    const { result, rerender } = renderHook(({ code }) => useAssetDetail(code), {
      initialProps: { code: "asset_x" as string | null },
    });
    await waitFor(() => expect(result.current.asset?.assetName).toBe("Name asset_x"));
    act(() => rerender({ code: "asset_y" }));
    await waitFor(() => expect(result.current.asset?.assetName).toBe("Name asset_y"));
    expect(mockGetAsset).toHaveBeenCalledTimes(2);
  });
});
