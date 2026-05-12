import { generateBaseAgentApiUrl, getAuthToken } from "@/lib/utils";
import type {
  ScheduleCreate,
  ScheduleOut,
  SchedulePatch,
} from "@/lib/types/schedule";

import { toBackendCreate, toBackendPatch } from "./schedule-serializer";

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function endpoint(path = ""): string {
  return `${generateBaseAgentApiUrl()}/agent/schedules${path}`;
}

export async function createScheduleRequest(
  input: ScheduleCreate,
): Promise<ScheduleOut> {
  const body = toBackendCreate(input);
  const res = await fetch(endpoint(), {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Create schedule failed (${res.status}).`);
  return (await res.json()) as ScheduleOut;
}

export async function patchScheduleRequest(
  id: string,
  patch: SchedulePatch,
): Promise<ScheduleOut> {
  const body = toBackendPatch(patch);
  const res = await fetch(endpoint(`/${encodeURIComponent(id)}`), {
    method: "PATCH",
    headers: buildHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Patch schedule failed (${res.status}).`);
  return (await res.json()) as ScheduleOut;
}

export async function deleteScheduleRequest(id: string): Promise<void> {
  const res = await fetch(endpoint(`/${encodeURIComponent(id)}`), {
    method: "DELETE",
    headers: buildHeaders(),
  });
  if (!res.ok && res.status !== 204) {
    throw new Error(`Delete schedule failed (${res.status}).`);
  }
}

export interface RunNowScheduleResponse {
  fired: boolean;
  schedule: ScheduleOut;
}

export async function runNowScheduleRequest(
  id: string,
): Promise<RunNowScheduleResponse> {
  const res = await fetch(
    endpoint(`/${encodeURIComponent(id)}/run-now`),
    {
      method: "POST",
      headers: buildHeaders(),
    },
  );

  if (res.status === 404) {
    throw new Error("schedule_not_found");
  }
  if (!res.ok) {
    throw new Error(`Run now schedule failed (${res.status}).`);
  }

  return (await res.json()) as RunNowScheduleResponse;
}
