import { useState } from "react";
import { getClaudeDesktopConfigApi } from "@/lib/api";
import type { ClaudeDesktopConfigResponse } from "@/lib/types/integrations";

type Envelope<T> = {
  result?: "success" | "error" | "fail";
  data?: T;
  error?: { code?: string; description?: string };
  errorMessage?: string;
};

function unwrap<T>(payload: unknown): T {
  if (
    payload &&
    typeof payload === "object" &&
    "result" in (payload as object) &&
    "data" in (payload as object)
  ) {
    return (payload as Envelope<T>).data as T;
  }
  return payload as T;
}

function readError(e: unknown): string {
  if (e && typeof e === "object" && "response" in e) {
    const r = (e as { response?: { data?: { detail?: unknown } } }).response;
    const detail = r?.data?.detail;
    if (typeof detail === "string") return detail;
    if (detail && typeof detail === "object") {
      const m = (detail as { message?: unknown }).message;
      if (typeof m === "string") return m;
    }
  }
  return e instanceof Error ? e.message : "Network error";
}

export const useApiIntegrations = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const getClaudeDesktopConfig = async () => {
    setIsLoading(true);
    setIsError(false);
    try {
      const response = await getClaudeDesktopConfigApi();
      if (response && typeof response === "object" && "success" in response && (response as { success?: boolean }).success === false) {
        const msg = (response as { message?: string; error?: string }).message
          || (response as { error?: string }).error
          || "Endpoint không khả dụng";
        setIsError(true);
        return { error: msg };
      }
      const config = unwrap<ClaudeDesktopConfigResponse>(response);
      if (!config || typeof config.config_text !== "string") {
        setIsError(true);
        return { error: "Response không hợp lệ từ server" };
      }
      return { config };
    } catch (e) {
      setIsError(true);
      return { error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  return { isLoading, isError, getClaudeDesktopConfig };
};
