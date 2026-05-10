"use client";

import { useKeys } from "@/providers/keys-provider";

export interface ScheduleLimitState {
  isAdmin: boolean;
  limit: number;
  count: number;
  atLimit: boolean;
}

export function useScheduleLimit(count: number): ScheduleLimitState {
  const { keys } = useKeys();
  const isAdmin = keys?.userInfo?.permission?.admin === 1;
  const limit = isAdmin ? 5 : 1;
  return { isAdmin, limit, count, atLimit: count >= limit };
}
