"use client";

import { useCallback, useEffect, useState } from "react";

import { generateBaseAgentApiUrl, getAuthToken } from "@/lib/utils";
import type { ScheduleDescriptor, ScheduleOut } from "@/lib/types/schedule";

import { fromBackendOut } from "./schedule-serializer";

export interface ScheduleListState {
  items: readonly ScheduleDescriptor[];
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useScheduleList(): ScheduleListState {
  const [items, setItems] = useState<readonly ScheduleDescriptor[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const token = getAuthToken();
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch(`${generateBaseAgentApiUrl()}/agent/schedules`, {
          method: "GET",
          headers,
          signal: ctrl.signal,
        });
        if (res.status === 404) {
          if (!ctrl.signal.aborted) {
            setItems([]);
            setError("Endpoint chưa sẵn sàng (404).");
          }
          return;
        }
        if (!res.ok) {
          throw new Error(`Failed to load schedules (${res.status}).`);
        }
        const json = await res.json();
        const list = Array.isArray(json) ? json : json?.items;
        if (!Array.isArray(list)) throw new Error("Invalid schedule list shape.");
        if (!ctrl.signal.aborted) {
          setItems(list.map((raw: ScheduleOut) => fromBackendOut(raw)));
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError((err as Error).message ?? "Network error");
        setItems([]);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    })();

    return () => ctrl.abort();
  }, [version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { items, loading, error, reload };
}
