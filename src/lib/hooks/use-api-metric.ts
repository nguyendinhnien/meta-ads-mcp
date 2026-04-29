import { useState } from "react";
import {
  listMetricsApi,
  getMetricApi,
  createMetricApi,
  updateMetricApi,
  deleteMetricApi,
  getMetricHistoryApi,
} from "@/lib/api";
import type {
  Metric,
  MetricCreatePayload,
  MetricHistoryEntry,
  MetricUpdatePayload,
} from "@/lib/types/metric";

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

export const useApiMetric = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  const listMetrics = async () => {
    setIsLoading(true);
    setIsError(false);
    try {
      const response = await listMetricsApi();
      return { metrics: unwrapList<Metric>(response) };
    } catch (e) {
      setIsError(true);
      return { error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const getMetric = async (id: string) => {
    setIsLoading(true);
    try {
      const response = await getMetricApi(id);
      return { metric: unwrap<Metric>(response) };
    } catch (e) {
      return { error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const createMetric = async (payload: MetricCreatePayload) => {
    setIsLoading(true);
    try {
      const response = await createMetricApi(payload);
      return { result: "success" as const, metric: unwrap<Metric>(response) };
    } catch (e) {
      return { result: "error" as const, error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const updateMetric = async (id: string, payload: MetricUpdatePayload) => {
    setIsLoading(true);
    try {
      const response = await updateMetricApi(id, payload);
      return { result: "success" as const, metric: unwrap<Metric>(response) };
    } catch (e) {
      return { result: "error" as const, error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  const deleteMetric = async (id: string) => {
    setIsLoading(true);
    try {
      await deleteMetricApi(id);
      return { result: "success" as const };
    } catch (e) {
      return { result: "error" as const, error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  // History UI deferred Sprint 7+; method available for future consumers.
  const getMetricHistory = async (id: string) => {
    setIsLoading(true);
    try {
      const response = await getMetricHistoryApi(id);
      return { history: unwrapList<MetricHistoryEntry>(response) };
    } catch (e) {
      return { error: readError(e) };
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    listMetrics,
    getMetric,
    createMetric,
    updateMetric,
    deleteMetric,
    getMetricHistory,
  };
};
