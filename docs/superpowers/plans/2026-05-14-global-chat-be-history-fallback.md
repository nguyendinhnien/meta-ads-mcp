# Global Chat BE History Fallback Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When the FE opens a chat session whose messages are not in localStorage (typical: inbox session created by a schedule run on the BE), fetch history from `GET /api/v2/sessions/{id}/messages` and seed the UI state — so the operator no longer sees an empty chat shell.

**Architecture:** Add a thin API module (`session-history-api.ts`) that fetches + transforms the BE payload into `ChatMessage[]`. Wire it into `use-global-chat-messages.ts` as a one-shot async effect that fires after the synchronous localStorage hydrate: if local cache is empty AND the user is authenticated, fetch BE history, then `setMessages` and persist. Abort on session switch and never overwrite optimistic state.

**Tech Stack:** Next.js (client component), React hooks, native `fetch` via the shared `fetchWithRetry` helper (`network-errors.ts`), Vitest + Testing Library.

**Out of scope (separate work):**
- Schedule card `/chat?session=` → `/v2/chat?session=` bug (1-line fix).
- Adding a path-segment route `/v2/chat/[id]/page.tsx`.
- Pagination (`?cursor=`, "load older").
- Multi-device sync / always-refresh on auto sessions.

---

## File Structure

| File | Status | Responsibility |
|---|---|---|
| `src/features/global-chat/chat-types.ts` | Modify | Add `ServerChatMessage` + `ServerSessionHistoryResponse` types. |
| `src/features/global-chat/lib/session-history-api.ts` | Create | `fetchSessionHistory()` HTTP call + `serverToClientMessage()` transform. |
| `src/features/global-chat/lib/session-history-api.test.ts` | Create | Unit tests for transform + fetcher (mocked `fetch`). |
| `src/features/global-chat/use-global-chat-messages.ts` | Modify | New `useEffect` after the load effect (~line 545) to fall back to BE when local store is empty. |
| `src/features/global-chat/use-global-chat-messages.test.tsx` | Modify | Add 2 tests: (a) empty local → BE history seeds state; (b) non-empty local → no BE call. |

**Estimated LOC:** ~250 prod + ~250 test. Well under the 1500-LOC trigger.

---

## Task 1: Verify BE Response Shape

**Files:** none yet — this is a verification step. The shape we lock in here is what every later task assumes.

- [ ] **Step 1: Read BE handler**

In the BE repo (`UA-platforms` or wherever `src/agent_sdk_v2/routers/chat_messages.py:17` lives), read the handler and serializer for `GET /api/v2/sessions/{session_id}/messages`. Capture in this task's checklist:
- Top-level shape: `{ messages: [...] }` vs. raw array.
- Per-message fields: `id`, `session_id`, `role` (values?), `content` (string or chunked?), `created_at` (ISO?), `tool_calls`, `tool_results`, `thinking`, `metadata`, `error`.
- Auth: Bearer token? Same gate as `/stream/sessions/{id}`?
- Failure modes: 401 unauthenticated, 403 cross-owner, 404 not found.

- [ ] **Step 2: Curl staging as cross-check**

```bash
TOKEN=$(cat ~/.creator-staging.token)
SESSION_ID=<a-known-inbox-session>
curl -s -H "Authorization: Bearer $TOKEN" \
  "https://<staging-base>/api/v2/sessions/$SESSION_ID/messages" | jq .
```
Confirm field names match what the handler returns. Note any divergence between FastAPI Pydantic model and actual JSON (e.g., camelCase vs. snake_case alias).

- [ ] **Step 3: Lock the assumed shape**

Fill this block in the plan before continuing. Default assumption (snake_case, matches BE convention):

```jsonc
// GET /api/v2/sessions/{session_id}/messages — 200 OK
{
  "messages": [
    {
      "id": "msg_01H...",
      "session_id": "sess_01H...",
      "role": "user" | "assistant",
      "content": "...",            // assistant: final concatenated text
      "created_at": "2026-05-14T08:00:00Z",
      "tool_calls": [ { "name": "...", "input": {...}, "result": "..." } ] | null,
      "thinking_blocks": [ "..." ] | null,
      "metadata": { "queue_ref": {...}, "campaign_manage_url": "..." } | null,
      "error": { "code": "...", "message": "...", "hint": "...", "retryable": false } | null
    }
  ]
}
```

If BE differs, update Task 2's types and transform code blocks to match exactly. **Do NOT proceed to Task 2 until this shape is locked.**

- [ ] **Step 4: No commit** — verification only.

---

## Task 2: Types + Transform

**Files:**
- Modify: `src/features/global-chat/chat-types.ts` (append at end of file)
- Create: `src/features/global-chat/lib/session-history-api.ts` (transform only — fetcher in Task 3)
- Create: `src/features/global-chat/lib/session-history-api.test.ts`

- [ ] **Step 1: Add server-side types**

Append to `src/features/global-chat/chat-types.ts`:

```ts
/**
 * Raw payload shape from `GET /api/v2/sessions/{id}/messages`.
 * Mirrors BE pydantic model in src/agent_sdk_v2/routers/chat_messages.py.
 * snake_case verbatim — transform layer maps to ChatMessage.
 */
export type ServerChatMessage = {
  id: string;
  session_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  tool_calls?: Array<{ name: string; input?: Record<string, unknown>; result?: string }> | null;
  thinking_blocks?: string[] | null;
  metadata?: {
    queue_ref?: ChatMessage["metadata"] extends infer M
      ? M extends { queue_ref?: infer Q }
        ? Q
        : never
      : never;
    campaign_manage_url?: string;
  } | null;
  error?: {
    code?: string;
    message?: string;
    hint?: string;
    retryable?: boolean;
  } | null;
};

export type ServerSessionHistoryResponse = {
  messages: ServerChatMessage[];
};
```

- [ ] **Step 2: Write the failing transform tests**

Create `src/features/global-chat/lib/session-history-api.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { serverToClientMessage } from "./session-history-api";
import type { ServerChatMessage } from "../chat-types";

describe("serverToClientMessage", () => {
  it("maps a plain user message", () => {
    const server: ServerChatMessage = {
      id: "m1",
      session_id: "s1",
      role: "user",
      content: "hi agent",
      created_at: "2026-05-14T08:00:00Z",
    };
    expect(serverToClientMessage(server)).toEqual({
      role: "user",
      content: "hi agent",
    });
  });

  it("maps an assistant message with tool calls and thinking blocks", () => {
    const server: ServerChatMessage = {
      id: "m2",
      session_id: "s1",
      role: "assistant",
      content: "Đã tạo campaign.",
      created_at: "2026-05-14T08:00:05Z",
      tool_calls: [
        { name: "create_campaign", input: { name: "X" }, result: "queued" },
      ],
      thinking_blocks: ["Cần verify ngân sách"],
      metadata: { campaign_manage_url: "https://qa/..." },
    };
    const out = serverToClientMessage(server);
    expect(out.role).toBe("assistant");
    expect(out.content).toBe("Đã tạo campaign.");
    expect(out.toolCalls).toEqual([
      { name: "create_campaign", input: { name: "X" }, result: "queued" },
    ]);
    expect(out.thinkingBlocks).toEqual(["Cần verify ngân sách"]);
    expect(out.metadata?.campaign_manage_url).toBe("https://qa/...");
  });

  it("maps a BE error payload into errorMeta and does NOT mark retryable when BE says false", () => {
    const server: ServerChatMessage = {
      id: "m3",
      session_id: "s1",
      role: "assistant",
      content: "",
      created_at: "2026-05-14T08:00:10Z",
      error: { code: "rate_limited", message: "Quá nhiều yêu cầu", retryable: false },
    };
    const out = serverToClientMessage(server);
    expect(out.errorMeta).toEqual({
      code: "rate_limited",
      message: "Quá nhiều yêu cầu",
      retryable: false,
    });
  });

  it("drops null/undefined optional fields rather than emitting empty arrays", () => {
    const server: ServerChatMessage = {
      id: "m4",
      session_id: "s1",
      role: "assistant",
      content: "ok",
      created_at: "2026-05-14T08:00:15Z",
      tool_calls: null,
      thinking_blocks: null,
    };
    const out = serverToClientMessage(server);
    expect(out.toolCalls).toBeUndefined();
    expect(out.thinkingBlocks).toBeUndefined();
  });
});
```

- [ ] **Step 3: Run test, verify it fails**

```bash
npx vitest run src/features/global-chat/lib/session-history-api.test.ts
```
Expected: FAIL — `Cannot find module './session-history-api'`.

- [ ] **Step 4: Write minimal transform**

Create `src/features/global-chat/lib/session-history-api.ts`:

```ts
import type { ChatMessage, ServerChatMessage } from "../chat-types";

export function serverToClientMessage(m: ServerChatMessage): ChatMessage {
  const out: ChatMessage = {
    role: m.role,
    content: m.content ?? "",
  };
  if (m.tool_calls && m.tool_calls.length > 0) {
    out.toolCalls = m.tool_calls.map((t) => ({
      name: t.name,
      input: t.input,
      result: t.result,
    }));
  }
  if (m.thinking_blocks && m.thinking_blocks.length > 0) {
    out.thinkingBlocks = [...m.thinking_blocks];
  }
  if (m.metadata && (m.metadata.queue_ref || m.metadata.campaign_manage_url)) {
    out.metadata = {
      queue_ref: m.metadata.queue_ref,
      campaign_manage_url: m.metadata.campaign_manage_url,
    };
  }
  if (m.error) {
    out.errorMeta = {
      code: m.error.code,
      message: m.error.message,
      hint: m.error.hint,
      retryable: m.error.retryable,
    };
  }
  return out;
}
```

- [ ] **Step 5: Run test, verify it passes**

```bash
npx vitest run src/features/global-chat/lib/session-history-api.test.ts
```
Expected: PASS (4 tests).

- [ ] **Step 6: Commit**

```bash
git add src/features/global-chat/chat-types.ts \
        src/features/global-chat/lib/session-history-api.ts \
        src/features/global-chat/lib/session-history-api.test.ts
git commit -m "feat(global-chat): add BE session history types + transform"
```

---

## Task 3: HTTP Fetcher

**Files:**
- Modify: `src/features/global-chat/lib/session-history-api.ts`
- Modify: `src/features/global-chat/lib/session-history-api.test.ts`

- [ ] **Step 1: Append failing fetcher tests**

Append to `src/features/global-chat/lib/session-history-api.test.ts`:

```ts
import { vi, beforeEach, afterEach } from "vitest";
import { fetchSessionHistory } from "./session-history-api";

describe("fetchSessionHistory", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("calls GET /api/v2/sessions/{id}/messages with Bearer auth and returns transformed messages", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({
      messages: [
        { id: "m1", session_id: "s1", role: "user", content: "hi", created_at: "2026-05-14T08:00:00Z" },
        { id: "m2", session_id: "s1", role: "assistant", content: "hello", created_at: "2026-05-14T08:00:01Z" },
      ],
    }), { status: 200 }));

    const result = await fetchSessionHistory({
      baseUrl: "https://api.test",
      sessionId: "s1",
      accessToken: "tok123",
    });

    expect(result).toEqual([
      { role: "user", content: "hi" },
      { role: "assistant", content: "hello" },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.test/sessions/s1/messages");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer tok123");
  });

  it("returns [] on 404 (session not found / never persisted)", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(new Response("not found", { status: 404 }));
    const result = await fetchSessionHistory({
      baseUrl: "https://api.test",
      sessionId: "missing",
      accessToken: "tok",
    });
    expect(result).toEqual([]);
  });

  it("throws mapped error on 401 so caller can surface auth UX", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(new Response("unauth", { status: 401 }));
    await expect(fetchSessionHistory({
      baseUrl: "https://api.test",
      sessionId: "s1",
      accessToken: "bad",
    })).rejects.toThrow(/401/);
  });

  it("respects AbortSignal", async () => {
    const controller = new AbortController();
    vi.mocked(globalThis.fetch).mockImplementation((_url, init) => {
      return new Promise((_, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("aborted", "AbortError"));
        });
      });
    });
    const promise = fetchSessionHistory({
      baseUrl: "https://api.test",
      sessionId: "s1",
      accessToken: "tok",
      signal: controller.signal,
    });
    controller.abort();
    await expect(promise).rejects.toThrow(/abort/i);
  });
});
```

- [ ] **Step 2: Run tests, verify they fail**

```bash
npx vitest run src/features/global-chat/lib/session-history-api.test.ts
```
Expected: FAIL — `fetchSessionHistory is not exported`.

- [ ] **Step 3: Implement fetcher**

Append to `src/features/global-chat/lib/session-history-api.ts`:

```ts
import { fetchWithRetry } from "./network-errors";
import type { ServerSessionHistoryResponse } from "../chat-types";

export type FetchSessionHistoryParams = {
  baseUrl: string;
  sessionId: string;
  accessToken: string;
  signal?: AbortSignal;
};

/**
 * GET /api/v2/sessions/{id}/messages — server-side chat history.
 * Returns [] for 404 (session doesn't exist on BE → treat as fresh).
 * Throws mapped Error("HTTP 4xx/5xx") for other non-OK status so the
 * caller can decide whether to surface auth UX or stay silent.
 */
export async function fetchSessionHistory(params: FetchSessionHistoryParams): Promise<ChatMessage[]> {
  const { baseUrl, sessionId, accessToken, signal } = params;
  const url = `${baseUrl}/sessions/${encodeURIComponent(sessionId)}/messages`;
  const res = await fetchWithRetry(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
    signal,
  });
  if (res.status === 404) return [];
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const payload = (await res.json()) as ServerSessionHistoryResponse;
  if (!payload?.messages || !Array.isArray(payload.messages)) return [];
  return payload.messages.map(serverToClientMessage);
}
```

Add the import line at top:
```ts
import type { ChatMessage, ServerChatMessage, ServerSessionHistoryResponse } from "../chat-types";
```
(Replace the existing import — both types now needed.)

- [ ] **Step 4: Run tests, verify they pass**

```bash
npx vitest run src/features/global-chat/lib/session-history-api.test.ts
```
Expected: PASS (8 tests total: 4 transform + 4 fetcher).

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/lib/session-history-api.ts \
        src/features/global-chat/lib/session-history-api.test.ts
git commit -m "feat(global-chat): add fetchSessionHistory client for GET /sessions/{id}/messages"
```

---

## Task 4: Hook Integration

**Files:**
- Modify: `src/features/global-chat/use-global-chat-messages.ts` (around lines 540–555)
- Modify: `src/features/global-chat/use-global-chat-messages.test.tsx` (add 2 tests)

- [ ] **Step 1: Write failing integration tests**

Append to `src/features/global-chat/use-global-chat-messages.test.tsx` (inside the existing top-level `describe`):

```tsx
it("seeds messages from BE when localStorage is empty for the session", async () => {
  localStorage.clear();
  const fetchMock = vi.fn(async (url: string) => {
    if (url.endsWith("/sessions/inbox-abc/messages")) {
      return new Response(JSON.stringify({
        messages: [
          { id: "m1", session_id: "inbox-abc", role: "user", content: "ping", created_at: "2026-05-14T08:00:00Z" },
          { id: "m2", session_id: "inbox-abc", role: "assistant", content: "pong", created_at: "2026-05-14T08:00:01Z" },
        ],
      }), { status: 200 });
    }
    return new Response("{}", { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);

  const { result } = renderHook(() => useGlobalChatMessages({
    sessionId: "inbox-abc",
    userKey: "user1",
    onTitleUpdate: vi.fn(),
    onTimestampUpdate: vi.fn(),
    onPreview: vi.fn(),
  }));

  await waitFor(() => {
    expect(result.current.messages).toHaveLength(2);
  });
  expect(result.current.messages[0]).toMatchObject({ role: "user", content: "ping" });
  expect(result.current.messages[1]).toMatchObject({ role: "assistant", content: "pong" });

  // Verify history endpoint was called exactly once for this session.
  const historyCalls = fetchMock.mock.calls.filter(([url]) =>
    String(url).endsWith("/sessions/inbox-abc/messages"),
  );
  expect(historyCalls).toHaveLength(1);

  vi.unstubAllGlobals();
});

it("does NOT call BE history when localStorage already has messages for the session", async () => {
  localStorage.setItem(
    "global_chat_session:user1:cached-session",
    JSON.stringify([{ role: "user", content: "from cache" }]),
  );
  const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);

  const { result } = renderHook(() => useGlobalChatMessages({
    sessionId: "cached-session",
    userKey: "user1",
    onTitleUpdate: vi.fn(),
    onTimestampUpdate: vi.fn(),
    onPreview: vi.fn(),
  }));

  // Give the effect a chance to run.
  await new Promise((r) => setTimeout(r, 20));

  expect(result.current.messages).toEqual([{ role: "user", content: "from cache" }]);
  const historyCalls = fetchMock.mock.calls.filter(([url]) =>
    String(url).endsWith("/sessions/cached-session/messages"),
  );
  expect(historyCalls).toHaveLength(0);

  vi.unstubAllGlobals();
});
```

- [ ] **Step 2: Run tests, verify they fail**

```bash
npx vitest run src/features/global-chat/use-global-chat-messages.test.tsx -t "seeds messages from BE"
```
Expected: FAIL — `result.current.messages` is empty (no BE fallback yet).

- [ ] **Step 3: Add the fallback effect to the hook**

In `src/features/global-chat/use-global-chat-messages.ts`, find the existing `useLayoutEffect` at lines 540–545:

```ts
  useLayoutEffect(() => {
    setMessages(loadGlobalSessionMessages(userKey, sessionId));
    justSwitchedRef.current = true;
    agentSessionRef.current = null;
    streamUrlRef.current = null;
  }, [sessionId, userKey]);
```

Add a new `useEffect` directly below it:

```ts
  // BE history fallback (PRD: inbox sessions land here with empty
  // localStorage because the session was created server-side by a
  // schedule run, not by this device). Only fires when the local cache
  // is empty for this session — once we've ever written anything to
  // localStorage for it, that becomes the source of truth and we never
  // re-fetch (avoids overwriting optimistic user messages and keeps
  // the offline-friendly behavior). Aborts on session switch.
  useEffect(() => {
    if (loadGlobalSessionMessages(userKey, sessionId).length > 0) return;
    const accessToken = getAuthToken();
    if (!accessToken) return;
    const controller = new AbortController();
    let cancelled = false;
    (async () => {
      try {
        const history = await fetchSessionHistory({
          baseUrl: generateBaseAgentApiUrl(),
          sessionId,
          accessToken,
          signal: controller.signal,
        });
        if (cancelled || history.length === 0) return;
        // Race guard: only seed if the user hasn't typed anything yet.
        // We can't read `messages` here without re-subscribing the effect,
        // so we re-check localStorage — if any save() ran during the
        // fetch (e.g. user sent first message), bail out.
        if (loadGlobalSessionMessages(userKey, sessionId).length > 0) return;
        setMessages(history);
        saveGlobalSessionMessages(userKey, sessionId, history);
      } catch (err) {
        // Silent for v1: 401/network errors leave the session empty,
        // which is the same UX as today. Log for diagnostics.
        if (err instanceof Error && err.name !== "AbortError") {
          console.warn("[global-chat] history fallback failed", err);
        }
      }
    })();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [sessionId, userKey]);
```

Add the import at the top of the file (next to other `./lib/...` imports):

```ts
import { fetchSessionHistory } from "./lib/session-history-api";
```

`getAuthToken`, `generateBaseAgentApiUrl`, `loadGlobalSessionMessages`, `saveGlobalSessionMessages` are already imported in this file.

- [ ] **Step 4: Run hook tests, verify they pass**

```bash
npx vitest run src/features/global-chat/use-global-chat-messages.test.tsx
```
Expected: PASS — both new tests plus all pre-existing tests in the file.

- [ ] **Step 5: Run the full feature test suite for regression**

```bash
npx vitest run src/features/global-chat
```
Expected: PASS for the whole feature.

- [ ] **Step 6: Commit**

```bash
git add src/features/global-chat/use-global-chat-messages.ts \
        src/features/global-chat/use-global-chat-messages.test.tsx
git commit -m "feat(global-chat): fall back to GET /sessions/{id}/messages when localStorage empty"
```

---

## Task 5: Manual Smoke Test

**Files:** none.

- [ ] **Step 1: Run dev server**

```bash
npm run dev
```

- [ ] **Step 2: Reproduce the original 404-ish case**

1. Sign in as a user with an active schedule whose last run produced an `inbox_session_id`.
2. From devtools → Application → Local Storage, **delete** all `global_chat_session:*` keys for that user.
3. Navigate to `/v2/chat?session=<inbox_session_id>`.

Expected before this plan: empty chat shell.
Expected after this plan: chat thread renders the BE history.

- [ ] **Step 3: Verify cached-session path stays fast (no extra request)**

1. Open an existing session you've used before (localStorage has messages).
2. Watch Network tab — confirm there is **no** `GET /sessions/{id}/messages` request.

- [ ] **Step 4: Verify session switch aborts in-flight history fetch**

1. With local storage cleared, navigate quickly between two session ids in the sidebar.
2. Network tab should show the first `/messages` request **cancelled** when you switch.

- [ ] **Step 5: Verify auth error doesn't break the UI**

1. Manually invalidate the access token (devtools → set to `"broken"`).
2. Open a session with empty local storage.
3. Expected: empty chat shell, console warn `[global-chat] history fallback failed Error: HTTP 401`. Sending a new message still surfaces the existing 401 error bubble through the normal POST path.

- [ ] **Step 6: gitnexus impact + detect_changes**

```bash
# Run from a Claude Code shell that has gitnexus MCP
# gitnexus_impact({ target: "useGlobalChatMessages", direction: "upstream" })
# gitnexus_detect_changes({ scope: "all" })
```
Confirm only `use-global-chat-messages.ts` callers are flagged (ChatShell, ChatGlobalShell) and that no execution flow outside `global-chat` is touched.

- [ ] **Step 7: No commit** — manual verification only.

---

## Self-Review

**Spec coverage:**
- ✅ `GET /api/v2/sessions/{id}/messages` is wired (Task 3, used in Task 4).
- ✅ Inbox session opens correctly when localStorage is empty (Task 4 test 1, Task 5 smoke 2).
- ✅ Existing local-cache behavior preserved when storage has data (Task 4 test 2, Task 5 smoke 3).
- ✅ Race vs. user typing first message handled (Task 4 re-check before `setMessages`).
- ✅ Race vs. session switch handled via `AbortController` (Task 4 effect cleanup, Task 5 smoke 4).
- ⚠️ Out of scope explicitly: schedule card `/chat` → `/v2/chat` bug, path-segment route, pagination, auto-session always-refresh. Each is its own follow-up.

**Type consistency:**
- `ServerChatMessage.role` is `"user" | "assistant"` (matches `ChatMessage.role`). If BE actually emits `"system"`, Task 1 verification will catch it and Task 2's union needs widening + the transform needs a filter.
- `fetchSessionHistory` returns `ChatMessage[]`, callsite passes it straight to `setMessages` (same type as `useState<ChatMessage[]>`). OK.

**Placeholder scan:** No "TBD" / "implement later". Task 1 has a verification step the engineer must complete before Task 2's code is meaningful; that's intentional, not a placeholder.
