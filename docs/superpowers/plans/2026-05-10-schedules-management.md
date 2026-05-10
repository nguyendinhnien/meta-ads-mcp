# Schedules Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `/schedules` page (list + CRUD), wire BE-04 schedule API, add auto-session indicator on ChatSidebar, enforce FE beta limit (1 non-admin / 5 admin).

**Architecture:** Mirror `/agents` patterns — `useAgentList` shape for read, plain async fns for mutations, callsite-owned loading/error. Refactor existing `ScheduleModal` to extract `ScheduleFormFields` shared by Quick (AgentCard) and Wizard (/schedules) entries. Auto-session indicator is FE-only via cross-reference of `schedules[*].inbox_session_id` + localStorage seen-set.

**Tech Stack:** Next.js App Router, React 18, Tailwind, vitest, lucide-react. Path alias `@/`. BE: `/api/v2/agent/schedules` (singular `agent/`).

**Spec:** `docs/superpowers/specs/2026-05-10-schedules-management-design.md`

**LOC budget note:** Estimated ~1100 LOC code + ~560 LOC tests. Mid-implement, if running prod LOC crosses 1500, STOP and run 3-option analysis (per memory `feedback_loc_mid_implement_trigger`).

**Pre-flight (before Task 1):**
- Working tree has uncommitted changes from prior session (`M ChatShell/ChatSidebar/ChatThread.tsx`, `M resizable.tsx`, `M .env.np.local`). Plan modifies `ChatSidebar.tsx` — ensure those prior changes are committed or stashed before Task 15 to avoid mixed diffs. Confirm with user before proceeding if uncertain.
- This plan executes on `develop`. No worktree required (low cross-conflict risk — most files are new).

---

## File Structure

**New:**

```
src/lib/types/schedule.ts                                       Types: ScheduleOut, ScheduleCreate, SchedulePatch, ScheduleDescriptor
src/features/global-chat/lib/schedule-serializer.ts             toBackend / fromBackend / formatRelative
src/features/global-chat/lib/schedule-serializer.test.ts
src/features/global-chat/lib/schedule-mutations.ts              create/patch/delete request fns
src/features/global-chat/lib/schedule-mutations.test.ts
src/features/global-chat/lib/use-schedule-list.ts               GET list + reload + error state
src/features/global-chat/lib/use-schedule-list.test.ts
src/features/global-chat/lib/use-schedule-limit.ts              isAdmin + limit/atLimit derived
src/features/global-chat/lib/use-schedule-limit.test.ts
src/features/global-chat/lib/use-auto-session-flags.ts          autoSessionIds, unreadAutoIds, markRead
src/features/global-chat/lib/use-auto-session-flags.test.ts
src/features/global-chat/shell/ScheduleFormFields.tsx           Step-2 form fields (shared)
src/features/global-chat/shell/ScheduleFormFields.test.tsx
src/features/global-chat/shell/ScheduleEditModal.tsx            Edit (form prefilled, scope locked, footer Delete)
src/features/global-chat/shell/ScheduleWizardModal.tsx          /schedules Create — 2 steps
src/features/global-chat/shell/ScheduleWizardModal.test.tsx
src/features/global-chat/shell/ScheduleCard.tsx                 List item card
src/features/global-chat/shell/SchedulesPage.tsx                Page body
src/app/(private)/schedules/layout.tsx                          Sidebar slot wrapper
src/app/(private)/schedules/page.tsx                            Route entry → <SchedulesPage />
```

**Modify:**

```
src/features/global-chat/lib/use-schedule-capability.ts         Flip SCHEDULE_ENABLED = true
src/features/global-chat/lib/use-schedule-capability.test.ts    Update test for true
src/features/global-chat/shell/ScheduleModal.tsx                Body → ScheduleFormFields, wire BE
src/features/global-chat/shell/ChatSidebar.tsx                  Add Schedules nav + indicator
src/features/global-chat/shell/AgentManagementPage.tsx          Pass atLimit to AgentCard
```

---

## Task 1: Define schedule types

**Files:**
- Create: `src/lib/types/schedule.ts`

- [ ] **Step 1: Write the file**

```ts
// src/lib/types/schedule.ts
//
// Schedule types — BE-04 contract (`/api/v2/agent/schedules`, singular agent/).
// FE shape uses camelCase; serializer converts to/from snake_case BE shape.

import type { AgentId } from "@/lib/types/agent-objects";

export type ScheduleFrequency = "daily" | "weekly";

export interface ScheduleScopeBackend {
  workspace_code: string;
  ad_account_id: string;
  game_name: string | null;
  campaign_ids: string[];
  metric_window: { preset: string; timezone: string };
  snapshot_workspaces?: string[];
  snapshot_ad_accounts?: string[];
}

export interface ScheduleOut {
  id: string;
  user_id: string;
  agent_id: AgentId;
  name: string;
  description: string | null;
  active: boolean;
  scope: ScheduleScopeBackend;
  frequency: ScheduleFrequency;
  run_time: string;
  timezone: string;
  created_at: string;
  updated_at: string;
  last_run_at: string | null;
  next_run_at: string;
  inbox_session_id: string | null;
}

export interface ScheduleCreate {
  agent_id: AgentId;
  name: string;
  description?: string;
  active: boolean;
  scope: ScheduleScopeBackend;
  frequency: ScheduleFrequency;
  run_time: string;
  timezone: string;
}

export type SchedulePatch = Partial<
  Pick<
    ScheduleCreate,
    "name" | "description" | "active" | "frequency" | "run_time" | "timezone"
  >
>;

export interface ScheduleDescriptor {
  id: string;
  agentId: AgentId;
  name: string;
  description: string | null;
  active: boolean;
  scope: {
    workspaceCode: string;
    adAccountId: string;
    gameName: string | null;
    campaignIds: string[];
    metricWindow: { preset: string; timezone: string };
  };
  frequency: ScheduleFrequency;
  runTime: string;
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
  lastRunAt: Date | null;
  nextRunAt: Date;
  inboxSessionId: string | null;
}
```

- [ ] **Step 2: Verify typecheck**

Run: `npx tsc --noEmit`
Expected: PASS (no type errors).

- [ ] **Step 3: Commit**

```bash
git add src/lib/types/schedule.ts
git commit -m "feat(schedules): add Schedule types for BE-04 contract"
```

---

## Task 2: schedule-serializer

**Files:**
- Create: `src/features/global-chat/lib/schedule-serializer.ts`
- Test: `src/features/global-chat/lib/schedule-serializer.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/features/global-chat/lib/schedule-serializer.test.ts
import { describe, it, expect } from "vitest";
import {
  toBackendCreate,
  fromBackendOut,
  formatRelative,
  isValidIanaTimezone,
} from "./schedule-serializer";
import type { ScheduleCreate, ScheduleOut } from "@/lib/types/schedule";

const baseCreate: ScheduleCreate = {
  agent_id: "daily_ua_manager",
  name: "Brief sáng",
  description: "",
  active: true,
  scope: {
    workspace_code: "ws_a",
    ad_account_id: "act_1",
    game_name: "g1",
    campaign_ids: [],
    metric_window: { preset: "yesterday", timezone: "Asia/Ho_Chi_Minh" },
  },
  frequency: "daily",
  run_time: "09:00",
  timezone: "Asia/Ho_Chi_Minh",
};

describe("schedule-serializer", () => {
  it("toBackendCreate passes through valid HH:mm run_time", () => {
    const body = toBackendCreate(baseCreate);
    expect(body.run_time).toBe("09:00");
  });

  it("toBackendCreate rejects offset-style timezone like +07:00", () => {
    expect(() =>
      toBackendCreate({ ...baseCreate, timezone: "+07:00" })
    ).toThrow(/IANA/);
  });

  it("toBackendCreate accepts UTC", () => {
    const body = toBackendCreate({ ...baseCreate, timezone: "UTC" });
    expect(body.timezone).toBe("UTC");
  });

  it("isValidIanaTimezone accepts IANA names + UTC, rejects offset", () => {
    expect(isValidIanaTimezone("Asia/Ho_Chi_Minh")).toBe(true);
    expect(isValidIanaTimezone("UTC")).toBe(true);
    expect(isValidIanaTimezone("+07:00")).toBe(false);
    expect(isValidIanaTimezone("")).toBe(false);
  });

  it("fromBackendOut parses ISO timestamps to Date | null", () => {
    const out: ScheduleOut = {
      id: "abc",
      user_id: "alice",
      agent_id: "daily_ua_manager",
      name: "x",
      description: null,
      active: true,
      scope: baseCreate.scope,
      frequency: "daily",
      run_time: "09:00",
      timezone: "Asia/Ho_Chi_Minh",
      created_at: "2026-05-10T10:00:00Z",
      updated_at: "2026-05-10T10:00:00Z",
      last_run_at: null,
      next_run_at: "2026-05-11T02:00:00Z",
      inbox_session_id: null,
    };
    const desc = fromBackendOut(out);
    expect(desc.id).toBe("abc");
    expect(desc.lastRunAt).toBeNull();
    expect(desc.nextRunAt).toBeInstanceOf(Date);
    expect(desc.scope.workspaceCode).toBe("ws_a");
  });

  it("formatRelative renders past times with 'ago'", () => {
    const past = new Date(Date.now() - 14 * 3600 * 1000);
    expect(formatRelative(past)).toMatch(/ago/);
  });

  it("formatRelative renders future times with 'in '", () => {
    const future = new Date(Date.now() + 3 * 3600 * 1000);
    expect(formatRelative(future)).toMatch(/^in /);
  });

  it("formatRelative returns '—' for null", () => {
    expect(formatRelative(null)).toBe("—");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/global-chat/lib/schedule-serializer.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/features/global-chat/lib/schedule-serializer.ts
import type {
  ScheduleCreate,
  ScheduleDescriptor,
  ScheduleOut,
  SchedulePatch,
} from "@/lib/types/schedule";

const RUN_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidIanaTimezone(tz: string): boolean {
  if (!tz) return false;
  if (tz === "UTC") return true;
  // IANA names always contain a "/" (Region/City). Offsets like +07:00 do not.
  return tz.includes("/") && !/^[+-]\d/.test(tz);
}

function assertValid(input: ScheduleCreate | SchedulePatch): void {
  if ("run_time" in input && input.run_time !== undefined) {
    if (!RUN_TIME_RE.test(input.run_time)) {
      throw new Error(`run_time must be HH:mm (got "${input.run_time}")`);
    }
  }
  if ("timezone" in input && input.timezone !== undefined) {
    if (!isValidIanaTimezone(input.timezone)) {
      throw new Error(
        `timezone must be IANA name (e.g. Asia/Ho_Chi_Minh, UTC) — got "${input.timezone}"`,
      );
    }
  }
}

export function toBackendCreate(input: ScheduleCreate): ScheduleCreate {
  assertValid(input);
  return input;
}

export function toBackendPatch(input: SchedulePatch): SchedulePatch {
  assertValid(input);
  return input;
}

export function fromBackendOut(raw: ScheduleOut): ScheduleDescriptor {
  return {
    id: raw.id,
    agentId: raw.agent_id,
    name: raw.name,
    description: raw.description,
    active: raw.active,
    scope: {
      workspaceCode: raw.scope.workspace_code,
      adAccountId: raw.scope.ad_account_id,
      gameName: raw.scope.game_name,
      campaignIds: raw.scope.campaign_ids,
      metricWindow: raw.scope.metric_window,
    },
    frequency: raw.frequency,
    runTime: raw.run_time,
    timezone: raw.timezone,
    createdAt: new Date(raw.created_at),
    updatedAt: new Date(raw.updated_at),
    lastRunAt: raw.last_run_at ? new Date(raw.last_run_at) : null,
    nextRunAt: new Date(raw.next_run_at),
    inboxSessionId: raw.inbox_session_id,
  };
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function formatRelative(date: Date | null): string {
  if (!date) return "—";
  const diff = date.getTime() - Date.now();
  const abs = Math.abs(diff);
  let rough: string;
  if (abs < MINUTE) rough = `${Math.round(abs / SECOND)}s`;
  else if (abs < HOUR) rough = `${Math.round(abs / MINUTE)}m`;
  else if (abs < DAY) rough = `${Math.round(abs / HOUR)}h`;
  else rough = `${Math.round(abs / DAY)}d`;
  return diff < 0 ? `${rough} ago` : `in ${rough}`;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/features/global-chat/lib/schedule-serializer.test.ts`
Expected: PASS, all 7 tests green.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/lib/schedule-serializer.ts src/features/global-chat/lib/schedule-serializer.test.ts
git commit -m "feat(schedules): add serializer (BE↔FE shape, validation, formatRelative)"
```

---

## Task 3: schedule-mutations

**Files:**
- Create: `src/features/global-chat/lib/schedule-mutations.ts`
- Test: `src/features/global-chat/lib/schedule-mutations.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/features/global-chat/lib/schedule-mutations.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createScheduleRequest,
  deleteScheduleRequest,
  patchScheduleRequest,
} from "./schedule-mutations";

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

const create = {
  agent_id: "daily_ua_manager" as const,
  name: "x",
  active: true,
  scope: {
    workspace_code: "ws",
    ad_account_id: "act",
    game_name: null,
    campaign_ids: [],
    metric_window: { preset: "yesterday", timezone: "UTC" },
  },
  frequency: "daily" as const,
  run_time: "09:00",
  timezone: "UTC",
};

describe("schedule-mutations", () => {
  it("createScheduleRequest POSTs and returns parsed body", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: "sched_1", agent_id: "daily_ua_manager" }),
    });
    const out = await createScheduleRequest(create);
    expect(out.id).toBe("sched_1");
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/agent\/schedules$/);
    expect(init.method).toBe("POST");
  });

  it("createScheduleRequest throws with status 422", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({ detail: [{ loc: ["body", "run_time"], msg: "bad" }] }),
    });
    await expect(createScheduleRequest(create)).rejects.toThrow(/422/);
  });

  it("patchScheduleRequest sends partial body", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: "sched_1", active: false }),
    });
    await patchScheduleRequest("sched_1", { active: false });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body as string)).toEqual({ active: false });
  });

  it("deleteScheduleRequest accepts 204", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204 });
    await expect(deleteScheduleRequest("sched_1")).resolves.toBeUndefined();
  });

  it("deleteScheduleRequest treats 404 as throw", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404 });
    await expect(deleteScheduleRequest("sched_1")).rejects.toThrow(/404/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/global-chat/lib/schedule-mutations.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/features/global-chat/lib/schedule-mutations.ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/features/global-chat/lib/schedule-mutations.test.ts`
Expected: PASS, all 5 tests green.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/lib/schedule-mutations.ts src/features/global-chat/lib/schedule-mutations.test.ts
git commit -m "feat(schedules): add mutation requests (create/patch/delete)"
```

---

## Task 4: Flip useScheduleCapability

**Files:**
- Modify: `src/features/global-chat/lib/use-schedule-capability.ts`
- Modify: `src/features/global-chat/lib/use-schedule-capability.test.ts`

- [ ] **Step 1: Update test for `enabled === true`**

Replace the file content with:

```ts
// src/features/global-chat/lib/use-schedule-capability.test.ts
import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import { useScheduleCapability } from "./use-schedule-capability";

describe("useScheduleCapability", () => {
  it("returns enabled=true (BE-04 shipped 2026-05-10)", () => {
    const { result } = renderHook(() => useScheduleCapability());
    expect(result.current.enabled).toBe(true);
  });
});
```

- [ ] **Step 2: Update implementation**

Replace `src/features/global-chat/lib/use-schedule-capability.ts` with:

```ts
"use client";

/**
 * BE-04 Schedule CRUD shipped 2026-05-10 — `/api/v2/agent/schedules`.
 * Capability flag retained as a single switch in case we ever need a
 * fast kill — flipping back is one line + commit.
 */
const SCHEDULE_ENABLED = true;

export function useScheduleCapability() {
  return { enabled: SCHEDULE_ENABLED };
}
```

- [ ] **Step 3: Run test**

Run: `npx vitest run src/features/global-chat/lib/use-schedule-capability.test.ts`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/features/global-chat/lib/use-schedule-capability.ts src/features/global-chat/lib/use-schedule-capability.test.ts
git commit -m "feat(schedules): flip SCHEDULE_ENABLED=true (BE-04 shipped)"
```

---

## Task 5: use-schedule-list

**Files:**
- Create: `src/features/global-chat/lib/use-schedule-list.ts`
- Test: `src/features/global-chat/lib/use-schedule-list.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/features/global-chat/lib/use-schedule-list.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useScheduleList } from "./use-schedule-list";

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

const sampleOut = {
  id: "s1",
  user_id: "alice",
  agent_id: "daily_ua_manager",
  name: "Brief",
  description: null,
  active: true,
  scope: {
    workspace_code: "ws",
    ad_account_id: "act",
    game_name: null,
    campaign_ids: [],
    metric_window: { preset: "yesterday", timezone: "UTC" },
  },
  frequency: "daily",
  run_time: "09:00",
  timezone: "UTC",
  created_at: "2026-05-10T00:00:00Z",
  updated_at: "2026-05-10T00:00:00Z",
  last_run_at: null,
  next_run_at: "2026-05-11T02:00:00Z",
  inbox_session_id: null,
};

describe("useScheduleList", () => {
  it("loads list on mount", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ items: [sampleOut] }),
    });
    const { result } = renderHook(() => useScheduleList());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].id).toBe("s1");
    expect(result.current.error).toBeNull();
  });

  it("handles 404 as empty list", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404, json: async () => ({}) });
    const { result } = renderHook(() => useScheduleList());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items).toEqual([]);
    expect(result.current.error).toMatch(/Endpoint/);
  });

  it("surfaces 500 error", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500, json: async () => ({}) });
    const { result } = renderHook(() => useScheduleList());
    await waitFor(() => expect(result.current.error).toMatch(/500/));
    expect(result.current.items).toEqual([]);
  });

  it("reload triggers re-fetch", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ items: [] }),
    });
    const { result } = renderHook(() => useScheduleList());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    act(() => result.current.reload());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/global-chat/lib/use-schedule-list.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/features/global-chat/lib/use-schedule-list.ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/features/global-chat/lib/use-schedule-list.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/lib/use-schedule-list.ts src/features/global-chat/lib/use-schedule-list.test.ts
git commit -m "feat(schedules): add useScheduleList hook (BE-driven, no static fallback)"
```

---

## Task 6: use-schedule-limit

**Files:**
- Create: `src/features/global-chat/lib/use-schedule-limit.ts`
- Test: `src/features/global-chat/lib/use-schedule-limit.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/features/global-chat/lib/use-schedule-limit.test.ts
import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useScheduleLimit } from "./use-schedule-limit";

const useKeysMock = vi.fn();
vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => useKeysMock(),
}));

beforeEach(() => useKeysMock.mockReset());

describe("useScheduleLimit", () => {
  it("admin (permission.admin === 1) → limit 5", () => {
    useKeysMock.mockReturnValue({ keys: { userInfo: { permission: { admin: 1 } } } });
    const { result } = renderHook(() => useScheduleLimit(0));
    expect(result.current.limit).toBe(5);
    expect(result.current.isAdmin).toBe(true);
    expect(result.current.atLimit).toBe(false);
  });

  it("non-admin → limit 1", () => {
    useKeysMock.mockReturnValue({ keys: { userInfo: { permission: { admin: 0 } } } });
    const { result } = renderHook(() => useScheduleLimit(0));
    expect(result.current.limit).toBe(1);
    expect(result.current.isAdmin).toBe(false);
  });

  it("atLimit when count >= limit", () => {
    useKeysMock.mockReturnValue({ keys: { userInfo: { permission: { admin: 0 } } } });
    const { result } = renderHook(() => useScheduleLimit(1));
    expect(result.current.atLimit).toBe(true);
  });

  it("missing keys.userInfo → treats as non-admin", () => {
    useKeysMock.mockReturnValue({ keys: {} });
    const { result } = renderHook(() => useScheduleLimit(0));
    expect(result.current.limit).toBe(1);
    expect(result.current.isAdmin).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/global-chat/lib/use-schedule-limit.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/features/global-chat/lib/use-schedule-limit.ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/features/global-chat/lib/use-schedule-limit.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/lib/use-schedule-limit.ts src/features/global-chat/lib/use-schedule-limit.test.ts
git commit -m "feat(schedules): add useScheduleLimit (1/non-admin, 5/admin)"
```

---

## Task 7: use-auto-session-flags

**Files:**
- Create: `src/features/global-chat/lib/use-auto-session-flags.ts`
- Test: `src/features/global-chat/lib/use-auto-session-flags.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/features/global-chat/lib/use-auto-session-flags.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useAutoSessionFlags, SEEN_STORAGE_KEY, SEEN_CAP } from "./use-auto-session-flags";

const useScheduleListMock = vi.fn();
vi.mock("./use-schedule-list", () => ({
  useScheduleList: () => useScheduleListMock(),
}));

function makeSchedule(id: string, sessionId: string | null) {
  return {
    id,
    inboxSessionId: sessionId,
  } as unknown as { id: string; inboxSessionId: string | null };
}

beforeEach(() => {
  useScheduleListMock.mockReset();
  localStorage.clear();
});
afterEach(() => localStorage.clear());

describe("useAutoSessionFlags", () => {
  it("flags inbox_session_id from schedules as auto, all unread when storage empty", () => {
    useScheduleListMock.mockReturnValue({
      items: [makeSchedule("s1", "sess_a"), makeSchedule("s2", "sess_b"), makeSchedule("s3", null)],
      loading: false,
      error: null,
      reload: () => {},
    });
    const { result } = renderHook(() => useAutoSessionFlags());
    expect(result.current.autoSessionIds.has("sess_a")).toBe(true);
    expect(result.current.autoSessionIds.has("sess_b")).toBe(true);
    expect(result.current.autoSessionIds.has("nope")).toBe(false);
    expect(result.current.unreadAutoIds.has("sess_a")).toBe(true);
    expect(result.current.unreadAutoIds.has("sess_b")).toBe(true);
  });

  it("markRead persists and removes from unread set", () => {
    useScheduleListMock.mockReturnValue({
      items: [makeSchedule("s1", "sess_a")],
      loading: false,
      error: null,
      reload: () => {},
    });
    const { result } = renderHook(() => useAutoSessionFlags());
    expect(result.current.unreadAutoIds.has("sess_a")).toBe(true);
    act(() => result.current.markRead("sess_a"));
    expect(result.current.unreadAutoIds.has("sess_a")).toBe(false);
    const stored = JSON.parse(localStorage.getItem(SEEN_STORAGE_KEY) ?? "{}");
    expect(stored.ids).toContain("sess_a");
  });

  it("caps stored ids at SEEN_CAP (drop oldest)", () => {
    useScheduleListMock.mockReturnValue({
      items: [],
      loading: false,
      error: null,
      reload: () => {},
    });
    const { result } = renderHook(() => useAutoSessionFlags());
    act(() => {
      for (let i = 0; i < SEEN_CAP + 5; i++) {
        result.current.markRead(`s_${i}`);
      }
    });
    const stored = JSON.parse(localStorage.getItem(SEEN_STORAGE_KEY) ?? "{}");
    expect(stored.ids.length).toBe(SEEN_CAP);
    expect(stored.ids).not.toContain("s_0");
    expect(stored.ids).toContain(`s_${SEEN_CAP + 4}`);
  });

  it("schedule with null inbox_session_id is not flagged", () => {
    useScheduleListMock.mockReturnValue({
      items: [makeSchedule("s1", null)],
      loading: false,
      error: null,
      reload: () => {},
    });
    const { result } = renderHook(() => useAutoSessionFlags());
    expect(result.current.autoSessionIds.size).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/global-chat/lib/use-auto-session-flags.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/features/global-chat/lib/use-auto-session-flags.ts
"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import { useScheduleList } from "./use-schedule-list";

export const SEEN_STORAGE_KEY = "globalChat.seenAutoSessions";
export const SEEN_CAP = 200;
const CHANGE_EVENT = "globalChat.seenAutoSessions:change";

interface SeenStored {
  ids: string[];
  updatedAt: number;
}

function readSeen(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SEEN_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SeenStored;
    return Array.isArray(parsed?.ids) ? parsed.ids : [];
  } catch {
    return [];
  }
}

function writeSeen(ids: string[]): void {
  if (typeof window === "undefined") return;
  const capped = ids.length > SEEN_CAP ? ids.slice(ids.length - SEEN_CAP) : ids;
  const payload: SeenStored = { ids: capped, updatedAt: Date.now() };
  window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(payload));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => cb();
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

function getSnapshot(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(SEEN_STORAGE_KEY) ?? "";
}

export interface AutoSessionFlags {
  autoSessionIds: Set<string>;
  unreadAutoIds: Set<string>;
  markRead: (sessionId: string) => void;
}

export function useAutoSessionFlags(): AutoSessionFlags {
  const list = useScheduleList();
  // Subscribe to localStorage changes so cross-component updates re-render
  const storeSnapshot = useSyncExternalStore(subscribe, getSnapshot, () => "");

  const autoSessionIds = useMemo(() => {
    const set = new Set<string>();
    for (const s of list.items) {
      if (s.inboxSessionId) set.add(s.inboxSessionId);
    }
    return set;
  }, [list.items]);

  const seenSet = useMemo(() => {
    void storeSnapshot;
    return new Set(readSeen());
  }, [storeSnapshot]);

  const unreadAutoIds = useMemo(() => {
    const set = new Set<string>();
    for (const id of autoSessionIds) {
      if (!seenSet.has(id)) set.add(id);
    }
    return set;
  }, [autoSessionIds, seenSet]);

  const markRead = useCallback((sessionId: string) => {
    if (!sessionId) return;
    const current = readSeen();
    if (current.includes(sessionId)) return;
    writeSeen([...current, sessionId]);
  }, []);

  return { autoSessionIds, unreadAutoIds, markRead };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/features/global-chat/lib/use-auto-session-flags.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/lib/use-auto-session-flags.ts src/features/global-chat/lib/use-auto-session-flags.test.ts
git commit -m "feat(schedules): add useAutoSessionFlags (auto/unread cross-ref + LRU cap)"
```

---

## Task 8: ScheduleFormFields

**Files:**
- Create: `src/features/global-chat/shell/ScheduleFormFields.tsx`
- Test: `src/features/global-chat/shell/ScheduleFormFields.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/features/global-chat/shell/ScheduleFormFields.test.tsx
import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ScheduleFormFields, type ScheduleFormValue } from "./ScheduleFormFields";

const baseValue: ScheduleFormValue = {
  name: "x",
  description: "",
  active: true,
  frequency: "daily",
  runTime: "09:00",
  timezone: "Asia/Ho_Chi_Minh",
};

describe("ScheduleFormFields", () => {
  it("renders all fields with controlled value", () => {
    render(<ScheduleFormFields value={baseValue} onChange={() => {}} errors={{}} />);
    expect(screen.getByLabelText(/Tên/i)).toHaveValue("x");
    expect(screen.getByLabelText(/Giờ chạy/i)).toHaveValue("09:00");
  });

  it("emits onChange patch on field edit", () => {
    const onChange = vi.fn();
    render(<ScheduleFormFields value={baseValue} onChange={onChange} errors={{}} />);
    fireEvent.change(screen.getByLabelText(/Tên/i), { target: { value: "Brief" } });
    expect(onChange).toHaveBeenCalledWith({ name: "Brief" });
  });

  it("renders inline error per field when provided", () => {
    render(
      <ScheduleFormFields
        value={baseValue}
        onChange={() => {}}
        errors={{ name: "Tên không được trống", timezone: "Dùng tên IANA" }}
      />,
    );
    expect(screen.getByText(/Tên không được trống/)).toBeInTheDocument();
    expect(screen.getByText(/Dùng tên IANA/)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/global-chat/shell/ScheduleFormFields.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Write the implementation**

```tsx
// src/features/global-chat/shell/ScheduleFormFields.tsx
"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { ScheduleFrequency } from "@/lib/types/schedule";

export interface ScheduleFormValue {
  name: string;
  description: string;
  active: boolean;
  frequency: ScheduleFrequency;
  runTime: string;
  timezone: string;
}

export type ScheduleFormErrors = Partial<Record<keyof ScheduleFormValue, string>>;

interface Props {
  value: ScheduleFormValue;
  onChange: (patch: Partial<ScheduleFormValue>) => void;
  errors: ScheduleFormErrors;
  disabled?: boolean;
}

export function ScheduleFormFields({ value, onChange, errors, disabled }: Props) {
  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="schedule-name">Tên</Label>
        <Input
          id="schedule-name"
          value={value.name}
          onChange={(e) => onChange({ name: e.target.value })}
          disabled={disabled}
          maxLength={120}
        />
        {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name}</p>}
      </div>

      <div>
        <Label htmlFor="schedule-desc">Ghi chú (optional)</Label>
        <Textarea
          id="schedule-desc"
          rows={2}
          value={value.description}
          onChange={(e) => onChange({ description: e.target.value })}
          disabled={disabled}
        />
      </div>

      <div className="flex items-center gap-2">
        <Switch
          checked={value.active}
          onCheckedChange={(v) => onChange({ active: v })}
          disabled={disabled}
        />
        <Label>Active</Label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="schedule-freq">Tần suất</Label>
          <select
            id="schedule-freq"
            value={value.frequency}
            onChange={(e) =>
              onChange({ frequency: e.target.value as ScheduleFrequency })
            }
            disabled={disabled}
            className="w-full rounded border border-input bg-background px-2 py-1 text-sm"
          >
            <option value="daily">Hàng ngày</option>
            <option value="weekly">Hàng tuần</option>
          </select>
          {errors.frequency && (
            <p className="mt-1 text-xs text-destructive">{errors.frequency}</p>
          )}
        </div>
        <div>
          <Label htmlFor="schedule-time">Giờ chạy</Label>
          <Input
            id="schedule-time"
            type="time"
            value={value.runTime}
            onChange={(e) => onChange({ runTime: e.target.value })}
            disabled={disabled}
          />
          {errors.runTime && (
            <p className="mt-1 text-xs text-destructive">{errors.runTime}</p>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="schedule-tz">Timezone</Label>
        <Input
          id="schedule-tz"
          value={value.timezone}
          onChange={(e) => onChange({ timezone: e.target.value })}
          disabled={disabled}
          placeholder="Asia/Ho_Chi_Minh"
        />
        {errors.timezone && (
          <p className="mt-1 text-xs text-destructive">{errors.timezone}</p>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/features/global-chat/shell/ScheduleFormFields.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/shell/ScheduleFormFields.tsx src/features/global-chat/shell/ScheduleFormFields.test.tsx
git commit -m "feat(schedules): extract ScheduleFormFields (controlled, shared step-2)"
```

---

## Task 9: Refactor ScheduleModal — use FormFields + wire BE

**Files:**
- Modify: `src/features/global-chat/shell/ScheduleModal.tsx`

- [ ] **Step 1: Replace file with refactored version**

```tsx
// src/features/global-chat/shell/ScheduleModal.tsx
"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAgentScope } from "../lib/use-agent-scope";
import { useKeys } from "@/providers/keys-provider";
import { createScheduleRequest } from "../lib/schedule-mutations";
import { isValidIanaTimezone } from "../lib/schedule-serializer";
import { getAgentById } from "../lib/agent-catalog";
import {
  ScheduleFormFields,
  type ScheduleFormErrors,
  type ScheduleFormValue,
} from "./ScheduleFormFields";
import type { AgentId } from "@/lib/types/agent-objects";

interface Props {
  open: boolean;
  onClose: () => void;
  initialAgentId?: AgentId;
  onCreated?: () => void;
}

/**
 * Quick-create modal opened from AgentCard.onSchedule. Scope/agent are
 * implicit from useAgentScope + initialAgentId — see ScheduleWizardModal
 * for the /schedules page entry where step-1 picks them explicitly.
 */
export function ScheduleModal({ open, onClose, initialAgentId, onCreated }: Props) {
  const { scope } = useAgentScope();
  const { keys } = useKeys();
  const agentId = initialAgentId ?? (scope.activeAgentId as AgentId);
  const agent = getAgentById(agentId);

  const [value, setValue] = useState<ScheduleFormValue>({
    name: `${agent?.displayName ?? "Agent"} run`,
    description: "",
    active: true,
    frequency: "daily",
    runTime: "09:00",
    timezone: scope.metricWindow.timezone,
  });
  const [errors, setErrors] = useState<ScheduleFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [topError, setTopError] = useState<string | null>(null);

  const onChange = (patch: Partial<ScheduleFormValue>) =>
    setValue((v) => ({ ...v, ...patch }));

  const handleSubmit = async () => {
    const next: ScheduleFormErrors = {};
    if (!value.name.trim()) next.name = "Tên không được trống";
    if (!isValidIanaTimezone(value.timezone)) {
      next.timezone = "Dùng tên IANA, ví dụ Asia/Ho_Chi_Minh";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const workspaceCode = keys?.workspace?.workspaceCode;
    const adAccountId = scope.adAccountIds[0];
    if (!workspaceCode || !adAccountId) {
      setTopError("Chọn workspace và ad account ở header trước.");
      return;
    }

    setSubmitting(true);
    setTopError(null);
    try {
      await createScheduleRequest({
        agent_id: agentId,
        name: value.name,
        description: value.description || undefined,
        active: value.active,
        scope: {
          workspace_code: workspaceCode,
          ad_account_id: adAccountId,
          game_name: scope.gameSlug,
          campaign_ids: scope.campaignIds,
          metric_window: { preset: "yesterday", timezone: value.timezone },
        },
        frequency: value.frequency,
        run_time: value.runTime,
        timezone: value.timezone,
      });
      onCreated?.();
      onClose();
    } catch (err) {
      setTopError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Lập lịch agent</DialogTitle>
        </DialogHeader>

        <ScheduleFormFields
          value={value}
          onChange={onChange}
          errors={errors}
          disabled={submitting}
        />

        <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
          <p className="font-medium">{agent?.displayName ?? agentId}</p>
          <p className="text-xs text-muted-foreground">
            Scope: {keys?.workspace?.workspaceCode ?? "Chưa chọn workspace"}
            {scope.gameSlug ? ` / ${scope.gameSlug}` : ""}
            {scope.adAccountIds[0] ? ` / ${scope.adAccountIds[0]}` : ""}
          </p>
        </div>

        {topError && (
          <p className="text-sm text-destructive">{topError}</p>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Huỷ
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Đang tạo…" : "Tạo lịch"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 2: Verify typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/shell/ScheduleModal.tsx
git commit -m "refactor(schedules): wire ScheduleModal to BE + reuse ScheduleFormFields"
```

---

## Task 10: ScheduleEditModal

**Files:**
- Create: `src/features/global-chat/shell/ScheduleEditModal.tsx`

- [ ] **Step 1: Write the file**

```tsx
// src/features/global-chat/shell/ScheduleEditModal.tsx
"use client";

import { useEffect, useState } from "react";
import { Trash2Icon } from "lucide-react";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

import { isValidIanaTimezone } from "../lib/schedule-serializer";
import {
  deleteScheduleRequest,
  patchScheduleRequest,
} from "../lib/schedule-mutations";
import {
  ScheduleFormFields,
  type ScheduleFormErrors,
  type ScheduleFormValue,
} from "./ScheduleFormFields";
import { getAgentById } from "../lib/agent-catalog";
import type { ScheduleDescriptor, SchedulePatch } from "@/lib/types/schedule";

interface Props {
  schedule: ScheduleDescriptor | null;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

function toFormValue(s: ScheduleDescriptor): ScheduleFormValue {
  return {
    name: s.name,
    description: s.description ?? "",
    active: s.active,
    frequency: s.frequency,
    runTime: s.runTime,
    timezone: s.timezone,
  };
}

function diff(initial: ScheduleFormValue, current: ScheduleFormValue): SchedulePatch {
  const out: SchedulePatch = {};
  if (initial.name !== current.name) out.name = current.name;
  if (initial.description !== current.description) out.description = current.description;
  if (initial.active !== current.active) out.active = current.active;
  if (initial.frequency !== current.frequency) out.frequency = current.frequency;
  if (initial.runTime !== current.runTime) out.run_time = current.runTime;
  if (initial.timezone !== current.timezone) out.timezone = current.timezone;
  return out;
}

export function ScheduleEditModal({ schedule, open, onClose, onSaved }: Props) {
  const initialFormValue = schedule ? toFormValue(schedule) : null;
  const [value, setValue] = useState<ScheduleFormValue | null>(initialFormValue);
  const [errors, setErrors] = useState<ScheduleFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [topError, setTopError] = useState<string | null>(null);

  useEffect(() => {
    setValue(schedule ? toFormValue(schedule) : null);
    setErrors({});
    setTopError(null);
    setConfirmDelete(false);
  }, [schedule]);

  if (!schedule || !value) {
    return (
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent />
      </Dialog>
    );
  }

  const agentName = getAgentById(schedule.agentId)?.displayName ?? schedule.agentId;
  const initial = toFormValue(schedule);

  const handleSave = async () => {
    const nextErrors: ScheduleFormErrors = {};
    if (!value.name.trim()) nextErrors.name = "Tên không được trống";
    if (!isValidIanaTimezone(value.timezone)) {
      nextErrors.timezone = "Dùng tên IANA, ví dụ Asia/Ho_Chi_Minh";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const patch = diff(initial, value);
    if (Object.keys(patch).length === 0) {
      onClose();
      return;
    }

    setSubmitting(true);
    setTopError(null);
    try {
      await patchScheduleRequest(schedule.id, patch);
      onSaved();
      onClose();
    } catch (err) {
      setTopError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    setTopError(null);
    try {
      await deleteScheduleRequest(schedule.id);
      onSaved();
      onClose();
    } catch (err) {
      setTopError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Chỉnh sửa lịch</DialogTitle>
        </DialogHeader>

        <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
          <p className="font-medium">{agentName}</p>
          <p className="text-xs text-muted-foreground">
            Scope: {schedule.scope.workspaceCode}
            {schedule.scope.gameName ? ` / ${schedule.scope.gameName}` : ""}
            {` / ${schedule.scope.adAccountId}`}
          </p>
          <p className="text-[11px] text-muted-foreground italic">
            Scope khoá sau khi tạo. Tạo lịch mới nếu cần đổi scope.
          </p>
        </div>

        <ScheduleFormFields
          value={value}
          onChange={(patch) => setValue((v) => ({ ...(v as ScheduleFormValue), ...patch }))}
          errors={errors}
          disabled={submitting}
        />

        {topError && <p className="text-sm text-destructive">{topError}</p>}

        <DialogFooter className="!justify-between">
          {confirmDelete ? (
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)} disabled={submitting}>
                Huỷ xoá
              </Button>
              <Button variant="destructive" size="sm" onClick={handleDelete} disabled={submitting}>
                Xác nhận xoá
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirmDelete(true)}
              disabled={submitting}
              className="text-destructive hover:text-destructive"
            >
              <Trash2Icon className="size-3.5" /> Xoá schedule
            </Button>
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose} disabled={submitting}>Huỷ</Button>
            <Button onClick={handleSave} disabled={submitting}>
              {submitting ? "Đang lưu…" : "Lưu"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 2: Verify typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/shell/ScheduleEditModal.tsx
git commit -m "feat(schedules): add ScheduleEditModal (PATCH partial + footer Delete)"
```

---

## Task 11: ScheduleWizardModal

**Files:**
- Create: `src/features/global-chat/shell/ScheduleWizardModal.tsx`
- Test: `src/features/global-chat/shell/ScheduleWizardModal.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/features/global-chat/shell/ScheduleWizardModal.test.tsx
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ScheduleWizardModal } from "./ScheduleWizardModal";

const fetchMock = vi.fn();

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: { workspace: { workspaceCode: "ws_a" } } }),
}));

vi.mock("../lib/use-agent-scope", () => ({
  useAgentScope: () => ({
    scope: {
      activeAgentId: "daily_ua_manager",
      workspaceCode: "ws_a",
      gameSlug: "g1",
      adAccountIds: ["act_1"],
      campaignIds: [],
      metricWindow: { preset: "yesterday", timezone: "Asia/Ho_Chi_Minh" },
    },
  }),
}));

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("ScheduleWizardModal", () => {
  it("happy path: Step 1 → Step 2 → Submit calls createScheduleRequest with correct shape", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: "s1" }),
    });
    const onCreated = vi.fn();
    render(<ScheduleWizardModal open={true} onClose={() => {}} onCreated={onCreated} />);
    // Step 1 — agent + scope already pre-populated by mock; click Next
    fireEvent.click(screen.getByRole("button", { name: /Tiếp/i }));
    // Step 2 — submit
    fireEvent.click(screen.getByRole("button", { name: /Tạo lịch/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [, init] = fetchMock.mock.calls[0];
    const body = JSON.parse(init.body as string);
    expect(body.agent_id).toBe("daily_ua_manager");
    expect(body.scope.workspace_code).toBe("ws_a");
    await waitFor(() => expect(onCreated).toHaveBeenCalled());
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/global-chat/shell/ScheduleWizardModal.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Write the implementation**

```tsx
// src/features/global-chat/shell/ScheduleWizardModal.tsx
"use client";

import { useState } from "react";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

import { useAgentScope } from "../lib/use-agent-scope";
import { useKeys } from "@/providers/keys-provider";
import { createScheduleRequest } from "../lib/schedule-mutations";
import { isValidIanaTimezone } from "../lib/schedule-serializer";
import { getAgentById } from "../lib/agent-catalog";
import { GameChip, AdAccountChip } from "./ScopeChipPopovers";
import {
  ScheduleFormFields,
  type ScheduleFormErrors,
  type ScheduleFormValue,
} from "./ScheduleFormFields";
import type { AgentId } from "@/lib/types/agent-objects";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

const SCHEDULABLE_AGENTS: AgentId[] = ["daily_ua_manager", "budget_autopilot"];

export function ScheduleWizardModal({ open, onClose, onCreated }: Props) {
  const { scope } = useAgentScope();
  const { keys } = useKeys();

  const initialAgent: AgentId = SCHEDULABLE_AGENTS.includes(scope.activeAgentId as AgentId)
    ? (scope.activeAgentId as AgentId)
    : "daily_ua_manager";

  const [step, setStep] = useState<1 | 2>(1);
  const [agentId, setAgentId] = useState<AgentId>(initialAgent);
  const [value, setValue] = useState<ScheduleFormValue>(() => ({
    name: "",
    description: "",
    active: true,
    frequency: "daily",
    runTime: "09:00",
    timezone: scope.metricWindow.timezone || "Asia/Ho_Chi_Minh",
  }));
  const [errors, setErrors] = useState<ScheduleFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [topError, setTopError] = useState<string | null>(null);

  const workspaceCode = keys?.workspace?.workspaceCode;
  const adAccountId = scope.adAccountIds[0];
  const canAdvance = Boolean(workspaceCode && adAccountId);

  const handleSubmit = async () => {
    const nextErrors: ScheduleFormErrors = {};
    if (!value.name.trim()) nextErrors.name = "Tên không được trống";
    if (!isValidIanaTimezone(value.timezone)) {
      nextErrors.timezone = "Dùng tên IANA, ví dụ Asia/Ho_Chi_Minh";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (!workspaceCode || !adAccountId) {
      setTopError("Workspace hoặc ad account chưa chọn.");
      return;
    }

    setSubmitting(true);
    setTopError(null);
    try {
      await createScheduleRequest({
        agent_id: agentId,
        name: value.name,
        description: value.description || undefined,
        active: value.active,
        scope: {
          workspace_code: workspaceCode,
          ad_account_id: adAccountId,
          game_name: scope.gameSlug,
          campaign_ids: scope.campaignIds,
          metric_window: { preset: "yesterday", timezone: value.timezone },
        },
        frequency: value.frequency,
        run_time: value.runTime,
        timezone: value.timezone,
      });
      onCreated();
      onClose();
    } catch (err) {
      setTopError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Lập lịch — {step === 1 ? "Bước 1: Agent + Scope" : "Bước 2: Chi tiết lịch"}
          </DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <Label>Agent</Label>
              <div className="grid gap-2 mt-1">
                {SCHEDULABLE_AGENTS.map((id) => {
                  const a = getAgentById(id);
                  return (
                    <label
                      key={id}
                      className="flex items-center gap-2 rounded border border-input p-2 cursor-pointer hover:bg-muted/40"
                    >
                      <input
                        type="radio"
                        name="agent"
                        checked={agentId === id}
                        onChange={() => setAgentId(id)}
                      />
                      <span className="text-sm font-medium">{a?.displayName ?? id}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <Label>Workspace</Label>
              <p className="text-sm text-muted-foreground border border-input rounded px-2 py-1">
                {workspaceCode ?? "Chưa chọn workspace ở header"}
              </p>
            </div>

            <div>
              <Label>Scope</Label>
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                <GameChip />
                <AdAccountChip />
              </div>
              {!adAccountId && (
                <p className="mt-1 text-xs text-destructive">Cần chọn 1 ad account để tiếp tục.</p>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <>
            <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              <p className="font-medium">{getAgentById(agentId)?.displayName ?? agentId}</p>
              <p className="text-xs text-muted-foreground">
                Scope: {workspaceCode}{scope.gameSlug ? ` / ${scope.gameSlug}` : ""}{` / ${adAccountId}`}
              </p>
            </div>
            <ScheduleFormFields
              value={value}
              onChange={(patch) => setValue((v) => ({ ...v, ...patch }))}
              errors={errors}
              disabled={submitting}
            />
          </>
        )}

        {topError && <p className="text-sm text-destructive">{topError}</p>}

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>Huỷ</Button>
          {step === 1 ? (
            <Button onClick={() => setStep(2)} disabled={!canAdvance}>Tiếp</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setStep(1)} disabled={submitting}>Quay lại</Button>
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? "Đang tạo…" : "Tạo lịch"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/features/global-chat/shell/ScheduleWizardModal.test.tsx`
Expected: PASS — the happy-path test exercises agent radio default, step transition, and request body shape. Step-1 disabled-Next behavior is covered by typecheck + manual verify in Task 18 (variant mocks across test runs are unreliable here).

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/shell/ScheduleWizardModal.tsx src/features/global-chat/shell/ScheduleWizardModal.test.tsx
git commit -m "feat(schedules): add ScheduleWizardModal (2-step create from /schedules)"
```

---

## Task 12: ScheduleCard

**Files:**
- Create: `src/features/global-chat/shell/ScheduleCard.tsx`

- [ ] **Step 1: Write the file**

```tsx
// src/features/global-chat/shell/ScheduleCard.tsx
"use client";

import Link from "next/link";
import { MoreHorizontalIcon, PencilIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

import { formatRelative } from "../lib/schedule-serializer";
import type { ScheduleDescriptor } from "@/lib/types/schedule";

interface Props {
  schedule: ScheduleDescriptor;
  agentDisplayName: string;
  onEdit: (id: string) => void;
  onToggleActive: (id: string, next: boolean) => void;
  togglePending?: boolean;
}

const AGENT_BADGE: Record<string, { label: string; cls: string }> = {
  daily_ua_manager: { label: "Daily UA", cls: "bg-sky-500/15 text-sky-300" },
  budget_autopilot: { label: "Budget AP", cls: "bg-violet-500/15 text-violet-300" },
};

export function ScheduleCard({
  schedule,
  agentDisplayName,
  onEdit,
  onToggleActive,
  togglePending,
}: Props) {
  const badge = AGENT_BADGE[schedule.agentId] ?? { label: agentDisplayName, cls: "bg-muted text-muted-foreground" };
  const lastRunUrl = schedule.inboxSessionId
    ? `/chat?session=${encodeURIComponent(schedule.inboxSessionId)}`
    : null;

  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-card p-3 text-sm space-y-2",
        !schedule.active && "opacity-70",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="font-medium truncate">{schedule.name}</div>
        <div className="flex items-center gap-1">
          <Switch
            checked={schedule.active}
            disabled={togglePending}
            onCheckedChange={(next) => onToggleActive(schedule.id, next)}
            aria-label={schedule.active ? "Pause schedule" : "Activate schedule"}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${schedule.name}`}
                className="inline-flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted"
              >
                <MoreHorizontalIcon className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-32">
              <DropdownMenuItem onClick={() => onEdit(schedule.id)}>
                <PencilIcon className="size-3.5" /> Edit
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs">
        <span className={cn("rounded px-1.5 py-0.5", badge.cls)}>{badge.label}</span>
        <span className="text-muted-foreground">
          {schedule.frequency === "daily" ? "Hàng ngày" : "Hàng tuần"} {schedule.runTime}{" "}
          · {schedule.timezone}
        </span>
      </div>

      <div className="text-xs text-muted-foreground truncate">
        {schedule.scope.workspaceCode}
        {schedule.scope.gameName ? ` · ${schedule.scope.gameName}` : ""}
        {` · ${schedule.scope.adAccountId}`}
      </div>

      <div className="flex items-center justify-between border-t border-border pt-2 text-xs text-muted-foreground">
        <span>Next: {formatRelative(schedule.nextRunAt)}</span>
        {lastRunUrl ? (
          <Link href={lastRunUrl} className="hover:underline">
            Last: {formatRelative(schedule.lastRunAt)}
          </Link>
        ) : (
          <span>Chưa chạy lần nào</span>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/shell/ScheduleCard.tsx
git commit -m "feat(schedules): add ScheduleCard (active toggle + last-run deep-link)"
```

---

## Task 13: SchedulesPage

**Files:**
- Create: `src/features/global-chat/shell/SchedulesPage.tsx`

- [ ] **Step 1: Write the file**

```tsx
// src/features/global-chat/shell/SchedulesPage.tsx
"use client";

import { useMemo, useState } from "react";
import { CalendarIcon, PlusIcon, RefreshCwIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

import { useAgentList } from "../lib/use-agent-list";
import { useScheduleList } from "../lib/use-schedule-list";
import { useScheduleLimit } from "../lib/use-schedule-limit";
import { patchScheduleRequest } from "../lib/schedule-mutations";
import { getAgentById } from "../lib/agent-catalog";
import { ScheduleCard } from "./ScheduleCard";
import { ScheduleWizardModal } from "./ScheduleWizardModal";
import { ScheduleEditModal } from "./ScheduleEditModal";
import type { AgentId } from "@/lib/types/agent-objects";
import type { ScheduleDescriptor } from "@/lib/types/schedule";

const FILTER_OPTIONS: { value: AgentId | "all"; label: string }[] = [
  { value: "all", label: "Tất cả agent" },
  { value: "daily_ua_manager", label: "Daily UA Manager" },
  { value: "budget_autopilot", label: "Budget Autopilot" },
];

export function SchedulesPage() {
  const list = useScheduleList();
  const agents = useAgentList();
  const limit = useScheduleLimit(list.items.length);
  const [filter, setFilter] = useState<AgentId | "all">("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [pendingToggle, setPendingToggle] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    if (filter === "all") return list.items;
    return list.items.filter((s) => s.agentId === filter);
  }, [list.items, filter]);

  const editingSchedule: ScheduleDescriptor | null = useMemo(
    () => list.items.find((s) => s.id === editId) ?? null,
    [list.items, editId],
  );

  const onToggleActive = async (id: string, next: boolean) => {
    setPendingToggle((s) => new Set(s).add(id));
    try {
      await patchScheduleRequest(id, { active: next });
      list.reload();
    } catch {
      // Revert UI by reload anyway — patchScheduleRequest threw, so reload pulls server truth
      list.reload();
    } finally {
      setPendingToggle((s) => {
        const next = new Set(s);
        next.delete(id);
        return next;
      });
    }
  };

  const overLimit = list.items.length > limit.limit;
  const createDisabled = limit.atLimit;
  const createTooltip = createDisabled
    ? `Beta: tối đa ${limit.limit} schedule (admin: 5, member: 1). Hiện tại ${limit.count}/${limit.limit}.`
    : undefined;

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
        <SidebarTrigger className="-ml-1" />
        <CalendarIcon className="size-4 text-muted-foreground" />
        <h1 className="text-sm font-medium">Schedules</h1>
        <span
          className={cn(
            "ml-1 rounded px-1.5 py-0.5 text-[11px]",
            overLimit ? "bg-amber-500/15 text-amber-400" :
            limit.atLimit ? "bg-amber-500/10 text-amber-400" : "bg-muted text-muted-foreground",
          )}
        >
          {limit.count}/{limit.limit} lịch
        </span>
      </header>

      <main className="flex-1 overflow-auto px-6 py-5">
        <div className="mx-auto w-full max-w-5xl space-y-4">
          <div className="flex items-center gap-3">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as AgentId | "all")}
              className="rounded border border-input bg-background px-2 py-1 text-sm"
            >
              {FILTER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <Button
              size="sm"
              variant="ghost"
              className="h-9 gap-1 text-xs"
              onClick={list.reload}
              title="Reload"
            >
              <RefreshCwIcon className={cn("size-3.5", list.loading && "animate-spin")} />
              <span className="sr-only">Reload</span>
            </Button>
            <Button
              size="sm"
              className="ml-auto h-9 gap-1"
              onClick={() => setCreateOpen(true)}
              disabled={createDisabled}
              title={createTooltip}
            >
              <PlusIcon className="size-3.5" /> Create
            </Button>
          </div>

          {overLimit && (
            <p className="rounded-md border border-amber-500/30 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-950/30 dark:text-amber-300">
              Bạn đang vượt giới hạn beta ({limit.count}/{limit.limit}) — xoá bớt để tạo mới.
            </p>
          )}

          {list.error && (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {list.error}
            </p>
          )}

          {list.loading && list.items.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">Đang tải…</p>
          ) : filtered.length === 0 ? (
            list.items.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Chưa có lịch nào. Bấm Create để tạo lịch đầu tiên.
              </p>
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Không có lịch cho agent này.
              </p>
            )
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filtered.map((s) => (
                <ScheduleCard
                  key={s.id}
                  schedule={s}
                  agentDisplayName={getAgentById(s.agentId)?.displayName ?? s.agentId}
                  onEdit={(id) => setEditId(id)}
                  onToggleActive={onToggleActive}
                  togglePending={pendingToggle.has(s.id)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <ScheduleWizardModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={list.reload}
      />

      <ScheduleEditModal
        schedule={editingSchedule}
        open={editId != null}
        onClose={() => setEditId(null)}
        onSaved={list.reload}
      />
    </div>
  );
}
```

- [ ] **Step 2: Verify typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/shell/SchedulesPage.tsx
git commit -m "feat(schedules): add SchedulesPage (list, filter, beta limit gate)"
```

---

## Task 14: /schedules route

**Files:**
- Create: `src/app/(private)/schedules/layout.tsx`
- Create: `src/app/(private)/schedules/page.tsx`

- [ ] **Step 1: Write layout.tsx (verbatim from agents/layout.tsx)**

```tsx
// src/app/(private)/schedules/layout.tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { ChatGlobalShell } from "@/features/global-chat/shell/ChatGlobalShell";
import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";
import { useEffectOnce } from "@/lib/hooks/use-general";
import { useKeys } from "@/providers/keys-provider";

export default function SchedulesLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { keys } = useKeys();
  const router = useRouter();
  const { getUserInfo } = useApiAuthentication();

  useEffect(() => {
    const userInfo = keys?.userInfo;
    if (!userInfo) {
      router.push("/login");
    }
  }, [router, keys]);

  useEffectOnce({
    callback: () => {
      const fetchInfo = async () => {
        const userInfo = await getUserInfo();
        if (!userInfo) {
          router.push("/login");
        }
      };
      fetchInfo();
    },
  });

  return <ChatGlobalShell>{children}</ChatGlobalShell>;
}
```

- [ ] **Step 2: Write page.tsx**

```tsx
// src/app/(private)/schedules/page.tsx
import { SchedulesPage } from "@/features/global-chat/shell/SchedulesPage";

export default function Page() {
  return <SchedulesPage />;
}
```

- [ ] **Step 3: Verify route compiles**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/app/\(private\)/schedules/
git commit -m "feat(schedules): add /schedules route (layout + page)"
```

---

## Task 15: ChatSidebar — add Schedules nav item

**Files:**
- Modify: `src/features/global-chat/shell/ChatSidebar.tsx` (around line 92-109)

- [ ] **Step 1: Add CalendarIcon to lucide imports**

In the existing import block at top of file, add `CalendarIcon`:

```tsx
import {
  BookOpenIcon,
  BotIcon,
  CalendarIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";
```

- [ ] **Step 2: Insert Schedules nav item between Agents and Knowledge Bases**

Find the existing block (line ~92-109):

```tsx
<SidebarMenu className="gap-0">
  <SidebarMenuItem>
    <SidebarMenuButton asChild tooltip="Agents">
      <Link href="/agents">
        <BotIcon className="h-4 w-4" />
        <span>Agents</span>
      </Link>
    </SidebarMenuButton>
  </SidebarMenuItem>
  <SidebarMenuItem>
    <SidebarMenuButton asChild tooltip="Knowledge Bases">
      <Link href="/knowledge/principles">
        <BookOpenIcon className="h-4 w-4" />
        <span>Knowledge Bases</span>
      </Link>
    </SidebarMenuButton>
  </SidebarMenuItem>
</SidebarMenu>
```

Insert a new `<SidebarMenuItem>` between Agents and Knowledge Bases:

```tsx
<SidebarMenu className="gap-0">
  <SidebarMenuItem>
    <SidebarMenuButton asChild tooltip="Agents">
      <Link href="/agents">
        <BotIcon className="h-4 w-4" />
        <span>Agents</span>
      </Link>
    </SidebarMenuButton>
  </SidebarMenuItem>
  <SidebarMenuItem>
    <SidebarMenuButton asChild tooltip="Schedules">
      <Link href="/schedules">
        <CalendarIcon className="h-4 w-4" />
        <span>Schedules</span>
      </Link>
    </SidebarMenuButton>
  </SidebarMenuItem>
  <SidebarMenuItem>
    <SidebarMenuButton asChild tooltip="Knowledge Bases">
      <Link href="/knowledge/principles">
        <BookOpenIcon className="h-4 w-4" />
        <span>Knowledge Bases</span>
      </Link>
    </SidebarMenuButton>
  </SidebarMenuItem>
</SidebarMenu>
```

- [ ] **Step 3: Verify typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/features/global-chat/shell/ChatSidebar.tsx
git commit -m "feat(schedules): add Schedules nav item to ChatSidebar"
```

---

## Task 16: ChatSidebar — auto-session indicator

**Files:**
- Modify: `src/features/global-chat/shell/ChatSidebar.tsx`

- [ ] **Step 1: Add `ClockIcon` to lucide imports**

```tsx
import {
  BookOpenIcon,
  BotIcon,
  CalendarIcon,
  ClockIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";
```

- [ ] **Step 2: Import the hook & lift it to ChatSidebar component**

Top of file, add:

```tsx
import { useAutoSessionFlags } from "../lib/use-auto-session-flags";
```

Inside `ChatSidebar` function (after the `matchesQuery` lines), call the hook once:

```tsx
const autoFlags = useAutoSessionFlags();
```

- [ ] **Step 3: Pass `isAuto`, `isUnreadAuto`, and a markRead-aware select handler to SessionListItem**

Wrap the existing `onSelect` so it calls markRead before propagating:

In both `pinned.map(...)` and `recents.map(...)` blocks, change `onSelect={onSelect}` to:

```tsx
onSelect={(id) => {
  if (autoFlags.unreadAutoIds.has(id)) autoFlags.markRead(id);
  onSelect(id);
}}
isAuto={autoFlags.autoSessionIds.has(s.id)}
isUnreadAuto={autoFlags.unreadAutoIds.has(s.id)}
```

(Apply identically to both pinned and recents map blocks.)

- [ ] **Step 4: Update `SessionItemProps` interface**

```tsx
interface SessionItemProps {
  session: SessionMeta;
  isActive: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string, pinned: boolean) => void;
  onRename: (id: string, title: string) => void;
  isAuto?: boolean;
  isUnreadAuto?: boolean;
}
```

- [ ] **Step 5: Render the indicator slot inside `SessionListItem`**

Modify the `SessionListItem` function signature to destructure the new props:

```tsx
function SessionListItem({
  session,
  isActive,
  onSelect,
  onDelete,
  onTogglePin,
  onRename,
  isAuto,
  isUnreadAuto,
}: SessionItemProps) {
```

Inside the `<SidebarMenuButton>` body (around line 220), insert the indicator BEFORE the `{isRenaming ? ... : <span>...}` block:

```tsx
<SidebarMenuButton
  onClick={() => !isRenaming && onSelect(session.id)}
  isActive={isActive}
  tooltip={session.title}
  className="pr-8"
>
  <span className="inline-flex w-3 items-center justify-center shrink-0">
    {isUnreadAuto ? (
      <span
        className="size-1.5 rounded-full bg-blue-500"
        title="Tự động · chưa đọc"
        aria-label="Auto-generated, unread"
      />
    ) : isAuto ? (
      <ClockIcon
        className="size-3 text-muted-foreground"
        aria-label="Auto-generated"
      />
    ) : null}
  </span>
  {isRenaming ? (
    /* existing input markup unchanged */
  ) : (
    <span className="truncate">{session.title}</span>
  )}
</SidebarMenuButton>
```

- [ ] **Step 6: Verify typecheck and run existing ChatSidebar tests if any**

Run: `npx tsc --noEmit && npx vitest run src/features/global-chat/shell`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/features/global-chat/shell/ChatSidebar.tsx
git commit -m "feat(schedules): add auto-session indicator (blue dot / clock) in ChatSidebar"
```

---

## Task 17: AgentManagementPage — pass atLimit to AgentCard

**Files:**
- Modify: `src/features/global-chat/shell/AgentManagementPage.tsx`

- [ ] **Step 1: Import useScheduleList + useScheduleLimit**

Add at top:

```tsx
import { useScheduleList } from "../lib/use-schedule-list";
import { useScheduleLimit } from "../lib/use-schedule-limit";
```

- [ ] **Step 2: Mount the hooks in AgentManagementPage**

Inside `AgentManagementPage` function, near the other hook calls (after `const list = useAgentList();`):

```tsx
const scheduleList = useScheduleList();
const scheduleLimit = useScheduleLimit(scheduleList.items.length);
```

- [ ] **Step 3: Pass new props to AgentCard render**

Find the `<AgentCard ... onSchedule={...} />` block (around line 162). Replace its `onSchedule` prop and add `scheduleDisabledReason`:

```tsx
onSchedule={
  descriptor.schedulable && !scheduleLimit.atLimit
    ? () => setScheduleAgentId(descriptor.id)
    : undefined
}
scheduleDisabledReason={
  descriptor.schedulable && scheduleLimit.atLimit
    ? `Beta: tối đa ${scheduleLimit.limit} schedule. Đang ở ${scheduleLimit.count}/${scheduleLimit.limit}.`
    : undefined
}
```

- [ ] **Step 4: Update AgentCard prop interface**

Find the AgentCard function declaration (around line 224). Add `scheduleDisabledReason` to both the prop destructuring and the inline type:

```tsx
function AgentCard({
  descriptor,
  isActive,
  onUseInChat,
  onView,
  onEdit,
  onDelete,
  onSchedule,
  scheduleDisabledReason,
}: {
  descriptor: AgentDescriptor;
  isActive: boolean;
  onUseInChat: () => void;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSchedule?: () => void;
  scheduleDisabledReason?: string;
}) {
```

- [ ] **Step 5: Render disabled Schedule menu item when reason is set**

Find the existing block (around line 294):

```tsx
{onSchedule && (
  <DropdownMenuItem onSelect={onSchedule}>
    <CalendarIcon className="size-3.5 text-muted-foreground" />
    <span>Schedule…</span>
  </DropdownMenuItem>
)}
```

Replace with:

```tsx
{descriptor.schedulable && (
  <DropdownMenuItem
    onSelect={onSchedule}
    disabled={!onSchedule}
    title={scheduleDisabledReason}
  >
    <CalendarIcon className="size-3.5 text-muted-foreground" />
    <span>Schedule…</span>
  </DropdownMenuItem>
)}
```

- [ ] **Step 6: After ScheduleModal creates a schedule, reload the list**

Find the `<ScheduleModal ... />` JSX. Add `onCreated`:

```tsx
<ScheduleModal
  key={scheduleAgentId ?? "default"}
  open={scheduleAgentId != null}
  onClose={() => setScheduleAgentId(undefined)}
  initialAgentId={scheduleAgentId}
  onCreated={scheduleList.reload}
/>
```

- [ ] **Step 7: Verify typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/features/global-chat/shell/AgentManagementPage.tsx
git commit -m "feat(schedules): gate AgentCard.onSchedule by beta limit"
```

---

## Task 18: Manual verification + lint/typecheck/test

**Files:** none (verification only)

- [ ] **Step 1: Full typecheck**

Run: `npm run typecheck`
Expected: PASS, no errors.

- [ ] **Step 2: Full lint**

Run: `npm run lint`
Expected: PASS.

- [ ] **Step 3: Full test suite**

Run: `npm test`
Expected: All tests green, no regressions in unrelated tests.

- [ ] **Step 4: Start dev server and exercise UI**

Run: `npm run dev` (or whatever the dev script is — `package.json` has it)
Then in the browser:
1. Login → header active workspace + ad account picked.
2. Click sidebar "Schedules" → page loads, badge shows "0/1 lịch" (or "0/5" for admin).
3. Click "Create" → wizard opens at Step 1 — agent + scope shown — click "Tiếp" → form fields → fill name "Test brief" → "Tạo lịch".
4. Schedule appears in list as a card. Switch toggles → re-fetch shows persisted state.
5. Open ⋯ menu → Edit → modal opens prefilled, scope locked. Change name → Save → list reflects.
6. Edit modal → click "Xoá schedule" → confirm → schedule disappears.
7. Re-create. Try creating a 2nd as non-admin → Create button disabled with tooltip.
8. Go to /agents → AgentCard with `schedulable=true` → if atLimit, Schedule button disabled with tooltip.
9. After running a schedule (manual or wait for next_run_at): /chat sidebar — auto session shows blue dot. Click it → dot turns into clock icon. Reload page → state persisted via localStorage.
10. Sign out / clear localStorage → indicator state resets.

- [ ] **Step 5: Final summary commit (if any drift)**

If anything was tweaked during manual verification, commit those tweaks with a "fix(schedules): …" message.

---

## Out-of-band notes

- Endpoint path is `/api/v2/agent/schedules` (singular `agent/`). Easy to mistype.
- Cross-user GET/PATCH/DELETE returns 404 (privacy mask), not 403.
- BE doesn't enforce beta limit — FE-only gate. Linear UA-platforms follow-up issue must be filed after merge.
