"use client";

import { useEffect, useState } from "react";

export type AgentInfo = {
  version: string;
  env: string;
  build_time: string | null;
  model_default: string;
};

let cachedPromise: Promise<AgentInfo | null> | null = null;

async function fetchAgentInfo(): Promise<AgentInfo | null> {
  if (cachedPromise) return cachedPromise;
  cachedPromise = (async () => {
    try {
      const base = process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API ?? "";
      const res = await fetch(`${base}/api/v2/info`, {
        credentials: "omit",
      });
      if (!res.ok) return null;
      const data = (await res.json()) as Partial<AgentInfo> | null;
      if (!data || typeof data.version !== "string") return null;
      return {
        version: data.version,
        env: data.env ?? "",
        build_time: data.build_time ?? null,
        model_default: data.model_default ?? "",
      };
    } catch {
      return null;
    }
  })();
  return cachedPromise;
}

export function useAgentInfo(): AgentInfo | null {
  const [info, setInfo] = useState<AgentInfo | null>(null);
  useEffect(() => {
    let alive = true;
    fetchAgentInfo().then((data) => {
      if (alive) setInfo(data);
    });
    return () => {
      alive = false;
    };
  }, []);
  return info;
}
