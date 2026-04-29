import { useState } from "react";
import {
  listAppsV2Api,
  getAppV2Api,
  createAppV2Api,
  updateAppV2Api,
  archiveAppV2Api,
  getAppV2HistoryApi,
} from "@/lib/api";
import type {
  App,
  AppCreatePayload,
  AppHistoryEntry,
  AppUpdatePayload,
} from "@/lib/types/app";

// BE (FastAPI admin_v2/apps.py) returns raw Pydantic shapes — `App` for
// single endpoints, `App[]` for list/history. Some FE hooks historically
// expect a `{result, data}` envelope; we accept either to stay forward-
// compatible with a future BE wrapper.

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

function unwrapList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object") {
    const obj = payload as { data?: unknown; records?: unknown };
    if (Array.isArray(obj.data)) return obj.data as T[];
    if (Array.isArray(obj.records)) return obj.records as T[];
    if (
      obj.data &&
      typeof obj.data === "object" &&
      Array.isArray((obj.data as { records?: unknown }).records)
    ) {
      return (obj.data as { records: T[] }).records;
    }
  }
  return [];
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

export const useApiAppV2 = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const listApps = async () => {
    setIsLoading(true);
    setIsError(false);
    try {
      const response = await listAppsV2Api();
      return { apps: unwrapList<App>(response) };
    } catch (e) {
      setIsError(true);
      return { error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const getApp = async (id: string) => {
    setIsLoading(true);
    try {
      const response = await getAppV2Api(id);
      return { app: unwrap<App>(response) };
    } catch (e) {
      return { error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const createApp = async (payload: AppCreatePayload) => {
    setIsLoading(true);
    try {
      const response = await createAppV2Api(payload);
      return { result: "success" as const, app: unwrap<App>(response) };
    } catch (e) {
      return { result: "error" as const, error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const updateApp = async (id: string, payload: AppUpdatePayload) => {
    setIsLoading(true);
    try {
      const response = await updateAppV2Api(id, payload);
      return { result: "success" as const, app: unwrap<App>(response) };
    } catch (e) {
      return { result: "error" as const, error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const archiveApp = async (id: string) => {
    setIsLoading(true);
    try {
      const response = await archiveAppV2Api(id);
      return { result: "success" as const, app: unwrap<App>(response) };
    } catch (e) {
      return { result: "error" as const, error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  // History UI deferred Sprint 7+; method available for future consumers.
  const getAppHistory = async (id: string) => {
    setIsLoading(true);
    try {
      const response = await getAppV2HistoryApi(id);
      return { history: unwrapList<AppHistoryEntry>(response) };
    } catch (e) {
      return { error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    listApps,
    getApp,
    createApp,
    updateApp,
    archiveApp,
    getAppHistory,
  };
};
