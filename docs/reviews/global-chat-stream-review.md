# Global-Chat Stream Architecture — Code Review

**Reviewer:** Em (Claude Opus 4.7, 1M ctx)
**Date:** 2026-05-16
**Scope:** `src/features/global-chat/` SSE stream lifecycle, abort, parsing, error, types, consumers, test coverage.
**Methodology:** Static review, 8 dimensions, dependency-first reading order (per [plan file](/Users/niennguyen/.claude/plans/em-plan-review-code-golden-pebble.md)).
**Verification posture:** Findings marked `[needs runtime verification]` require running the app or test suite to confirm; others are derivable from static reading.

> **📌 Update 2026-05-16** — Branch `fix/chat-stream-text-loss` active, scope ⊂ findings dưới đây:
> - **Resolved**: F-01 (unmount+sessionId abort), F-02 (test harness), F-05 (stream_url origin whitelist), F-07 (CRLF), F-08 (post-error meta surface), F-12 (stale `result` gate).
> - **Mitigated, not resolved**: F-03 (breadcrumb on unknown event.type only — full discriminated union để PR sau), F-04 (onTimestampUpdate hoisted out of reducer; other reducer-internal side effects like `agentSessionRef.current = event.session_id` còn nguyên).
> - **Còn lại**: F-06, F-09, F-10, F-11, F-13..F-18 (all P1/P2 maintainability/perf).
>
> Plan fix bổ sung 4 bug text-loss phát hiện trong follow-up audit (B1 substring false-positive, B2 parse swallow, B6 Anthropic SDK array shape, B5 stale result gate đã liệt ở F-12) — tra cứu trong [em-plan-fix-chat-stream-text-loss.md](/Users/niennguyen/.claude/plans/em-plan-fix-chat-stream-text-loss.md).
>
> Doc giữ làm snapshot historical tại commit `936baa7f`; line numbers sẽ drift sau khi PR merge.

---

## TL;DR

5 P0 issues. Architecture core (subscribe-before-POST handshake, dual-channel abort, force-close backstops) is sound and well-commented; failures sit at the **lifecycle edges** (unmount/session-switch) and **test coverage** (mocking the wrong transport).

**Top 3 P0 to fix this week:**

1. **[F-01]** Hook does not abort the in-flight stream on unmount or sessionId change. Cross-session bleed is currently masked by ChatShell calling `abort()` manually before `setActiveSessionId` — any consumer path that misses this call leaks state into the next session.
2. **[F-02]** [use-global-chat-messages.test.tsx](src/features/global-chat/use-global-chat-messages.test.tsx) still mocks `@microsoft/fetch-event-source` after the transport migrated to hand-rolled `openSseStream`. The 671-line test suite cannot be intercepting the real SSE path — coverage for the live transport is effectively zero. [needs runtime verification]
3. **[F-03]** [use-global-chat-messages.ts:899](src/features/global-chat/use-global-chat-messages.ts:899) `handleStreamEvent` types its event payload as `Record<string, any>` with no discriminated union and no exhaustive check. New BE event types silently drop to `default: return prev` — D5/D6 blast radius is huge.

Architecture trade-off worth revisiting: the 1,691-line `use-global-chat-messages.ts` holds 9 distinct responsibilities (transport, reducer, side-effects, history fallback, clarification queue, memory citations, preview decomposition, tool tracking, Sentry breadcrumbs). Phase 2 of the refactor roadmap below proposes a 4-module split.

---

## Methodology

8 review dimensions, priority bias in parens:

| # | Dimension | Bias |
|---|---|---|
| D1 | Stream lifecycle correctness | P0 |
| D2 | Abort & cleanup safety | P0 |
| D3 | Race & concurrency | P0 |
| D4 | Error handling & UX | P1 |
| D5 | Type safety & contract drift | P1 |
| D6 | State machine & reducer hygiene | P1 |
| D7 | Performance & re-renders | P2 |
| D8 | Observability & maintainability | P2 |

Reading order followed: `chat-types.ts` → `global-chat-contract.ts` → `lib/network-errors.ts` → `lib/sse-stream.ts` → `lib/session-history-api.ts` → `use-global-chat-messages.ts` (segment-by-segment) → `GlobalChatContext.tsx` → `shell/ChatShell.tsx` → test file.

---

## Findings by Priority

### P0 — Correctness / Safety

---

#### [F-01] No unmount abort — stream outlives component, can cross-pollute sessions

- **File:** [use-global-chat-messages.ts:457-1691](src/features/global-chat/use-global-chat-messages.ts:457)
- **Dimension:** D2 (Abort safety), D3 (Race)
- **Evidence:**
  - `abortRef` is created at [L520](src/features/global-chat/use-global-chat-messages.ts:520) and assigned in `sendMessage` at [L711-712](src/features/global-chat/use-global-chat-messages.ts:711).
  - All other useEffects in the hook clean up *adjacent* resources only — history fallback controller ([L625](src/features/global-chat/use-global-chat-messages.ts:625)), clarification timer ([L1565-1570](src/features/global-chat/use-global-chat-messages.ts:1565)), recentAssets cancellation ([L506-508](src/features/global-chat/use-global-chat-messages.ts:506)).
  - There is **no** `useEffect(() => () => abortRef.current?.abort(), [])` for component unmount.
  - The `sessionId`-change layout effect at [L579-584](src/features/global-chat/use-global-chat-messages.ts:579) replaces `messages`, resets `justSwitchedRef`, `agentSessionRef`, `streamUrlRef` — but does **not** abort `abortRef.current`.
- **Risk:** When the component unmounts (route change to /v2/dashboard, tab close on Tauri, React error boundary catch) during an active turn, the SSE reader keeps looping, `setMessages` runs against an unmounted tree → React warning, memory leak, partial state writes that surface again if the user remounts the same `sessionId`. When the user clicks a different session in `ChatSidebar` ([ChatShell.tsx:669 `onSelect={setActiveSessionId}`](src/features/global-chat/shell/ChatShell.tsx:669)) the bleed [explicitly called out at ChatShell.tsx:458-460](src/features/global-chat/shell/ChatShell.tsx:458) for `handleNewChat`) is **not** prevented in the sidebar select path — only `handleNewChat` calls `abort()`.
- **Fix sketch:** Add a single unmount cleanup inside the hook:
  ```ts
  useEffect(() => () => {
    abortRef.current?.abort();
  }, []);
  ```
  Also add a `sessionId`/`userKey` change effect that calls `abort()` when those switch mid-stream, so the bleed bug doesn't depend on the consumer remembering to call it. Update `abort()` at [L1684-1688](src/features/global-chat/use-global-chat-messages.ts:1684) to set `abortReasonRef.current = "user"` only when the call originates from a UI action — for unmount-driven aborts use a new reason `"unmount"` so the outer catch can skip the Sentry "user_abort" bubble.

---

#### [F-02] Test file mocks `@microsoft/fetch-event-source` but production uses `openSseStream`

- **File:** [use-global-chat-messages.test.tsx:15, 57-59, 128, 192, 242](src/features/global-chat/use-global-chat-messages.test.tsx:57)
- **Dimension:** D8 (Test gap), D1
- **Evidence:**
  - [use-global-chat-messages.ts:32](src/features/global-chat/use-global-chat-messages.ts:32): `import { openSseStream } from "./lib/sse-stream";` — production transport.
  - No reference to `fetchEventSource` in the hook body (the only mention at [L863](src/features/global-chat/use-global-chat-messages.ts:863) is a stale comment).
  - Test file [L57-59](src/features/global-chat/use-global-chat-messages.test.tsx:57): `vi.mock("@microsoft/fetch-event-source", () => ({ fetchEventSource: fetchEventSourceMock }))`.
  - 14 test-file references to `fetchEventSourceMock` (mockImplementation, mockImplementationOnce, toHaveBeenCalledTimes). The mock will **never** be invoked by the production code, so:
    - `expect(fetchEventSourceMock).toHaveBeenCalledTimes(1)` ([L192](src/features/global-chat/use-global-chat-messages.test.tsx:192), [L242](src/features/global-chat/use-global-chat-messages.test.tsx:242), [L542](src/features/global-chat/use-global-chat-messages.test.tsx:542)) must fail.
    - The `fetchEventSourceMock.mockImplementationOnce` blocks (which drive the SSE event sequence) never run, so tests like "renders assistant content when BE emits assistant_text event" ([L259-293](src/features/global-chat/use-global-chat-messages.test.tsx:259)) have no path to inject the event.
- **Risk:** The 671-line test file is providing **zero real coverage** for the stream path. Every SSE-related test is either failing in CI or passing for the wrong reason (e.g. happy-path resolves without ever asserting on the streamed content). The error-handling assertions for partial-content preservation, `finalized` flag, `sse_idle_timeout`, and `503` POST failure — all P1 UX guarantees — are unverified.
- **Fix sketch:** Migrate every `fetchEventSourceMock` invocation to drive the production transport via the `fetchImpl` seam already exposed in `openSseStream` ([sse-stream.ts:48](src/features/global-chat/lib/sse-stream.ts:48): `OpenSseStreamOptions.fetchImpl`). Pattern:
  ```ts
  // mock global fetch to return a ReadableStream that emits SSE frames
  const sseBody = new ReadableStream({ start(c) {
    c.enqueue(new TextEncoder().encode('data: {"type":"text","content":"hi"}\n\n'));
    c.enqueue(new TextEncoder().encode('data: {"type":"result"}\n\n'));
    c.close();
  }});
  // ... resolve fetch with new Response(sseBody, { status: 200 })
  ```
  Delete the `vi.mock("@microsoft/fetch-event-source", ...)` block. Run `npm test use-global-chat-messages` and fix every failure — they're real coverage gaps, not flaky tests.
- [needs runtime verification] — confirm whether CI currently runs this file and reports failures, or whether the test is silently skipped/expected-fail.

---

#### [F-03] Stream events are typed `Record<string, any>` with no discriminated union or exhaustive check

- **File:** [use-global-chat-messages.ts:899, 1233-1322, 1370](src/features/global-chat/use-global-chat-messages.ts:899)
- **Dimension:** D5 (Type safety), D6
- **Evidence:**
  - [L899](src/features/global-chat/use-global-chat-messages.ts:899): `const handleStreamEvent = (event: Record<string, any>) => { ... }` — every BE event flows through this `any` shape.
  - [L1370](src/features/global-chat/use-global-chat-messages.ts:1370): `let event: Record<string, any>; try { event = JSON.parse(jsonStr); }` — no schema validation on parse.
  - [L1233-1321](src/features/global-chat/use-global-chat-messages.ts:1233): the giant `switch (event.type)` handles `text`, `assistant_text`, `stream_delta`, `text_delta`, `thinking`, `tool_use`, `tool_result`, `tool_result_user`, `task_started`, `task_progress`, `task_done`, `error`, `result`. Top-level branches before the switch handle `connected`, `aborted`, `done`, `presence`, `agent_thinking_started`, `decision_attempt`, `decision_event`, `message_added`, `preview`, `clarification_request`. `default: return prev` silently drops unknown events.
  - The contract in [global-chat-contract.ts](src/features/global-chat/global-chat-contract.ts) only types the *preview sub-events* (which DO have a clean discriminated union + `incoming satisfies never` exhaustive check at [L468-474](src/features/global-chat/global-chat-contract.ts:468)). The **top-level SSE event union** is nowhere defined.
  - Casts like `event as unknown as DecisionAttemptEvent` ([L1084](src/features/global-chat/use-global-chat-messages.ts:1084), [L1103](src/features/global-chat/use-global-chat-messages.ts:1103)) and `event.code as string | undefined` ([L1289](src/features/global-chat/use-global-chat-messages.ts:1289)) accept whatever the wire says.
- **Risk:**
  - BE renaming or adding an event type ships silently — FE drops the event with no warning, no test failure, no Sentry alarm. Past examples already visible in code: comments at [L1238-1242](src/features/global-chat/use-global-chat-messages.ts:1238) ("the previous startsWith() heuristic created duplicates") and [L1241](src/features/global-chat/use-global-chat-messages.ts:1241) ("Without this case + the `event.delta` fallback the FE silently dropped every text chunk").
  - Refactoring the reducer is dangerous because TypeScript provides zero help on which fields each branch reads.
- **Fix sketch:** Define a discriminated union `StreamEvent` keyed on `type` next to the preview union, e.g.:
  ```ts
  export type StreamEvent =
    | { type: "text" | "assistant_text" | "stream_delta" | "text_delta"; delta?: string; content?: string; ...; finalized?: boolean; cumulative?: boolean; }
    | { type: "thinking"; content: string }
    | { type: "tool_use"; id: string; name: string; input?: Record<string, unknown> }
    | { type: "tool_result" | "tool_result_user"; tool_use_id: string; content?: unknown; data?: unknown }
    | { type: "result"; session_id?: string; cost_usd?: number; turns?: number; duration_ms?: number; ... }
    | { type: "error"; code?: string; message?: string; blocking?: boolean }
    | { type: "done" | "aborted" | "connected" | "presence" | "agent_thinking_started"; ... }
    | { type: "decision_attempt"; status: string; ... }
    | { type: "decision_event"; escalation_flag: boolean; ... }
    | { type: "message_added"; role: "user" | "assistant"; metadata?: ... }
    | { type: "preview"; preview: CampaignManagePreviewEvent | { ui_action: ... } }
    | { type: "clarification_request"; request: ClarificationRequest };
  ```
  Switch handler signature to `(event: StreamEvent)`, add `event satisfies never` in `default`. For untrusted boundary parsing, validate with zod at [L1370-1372](src/features/global-chat/use-global-chat-messages.ts:1370). Out-of-schema events should breadcrumb to Sentry rather than drop silently.

---

#### [F-04] Reducer is impure — `onTimestampUpdate(sessionId)` fires inside `setMessages` callback

- **File:** [use-global-chat-messages.ts:1228, 1301-1320](src/features/global-chat/use-global-chat-messages.ts:1301)
- **Dimension:** D6 (Reducer hygiene), D3
- **Evidence:**
  - [L1228](src/features/global-chat/use-global-chat-messages.ts:1228): `setMessages((prev) => { ... `
  - [L1318](src/features/global-chat/use-global-chat-messages.ts:1318) inside the `case "result"` branch: `onTimestampUpdate?.(sessionId);` — this runs **inside the state updater callback** that React may invoke twice in StrictMode or replay during concurrent rendering.
  - The `setActivePreviewId` / `onPreview` calls at [L981-983, L1008-1009, L1154-1155](src/features/global-chat/use-global-chat-messages.ts:981) are outside `setMessages` (good), but `onTimestampUpdate` and `extractCampaignCodeFromContent` + downstream `setMessages` at [L1164-1168](src/features/global-chat/use-global-chat-messages.ts:1164) are mixed with the reducer's prev-derived branches.
- **Risk:** React 18 StrictMode dev double-invocation will call `onTimestampUpdate` twice per `result` event, which writes to `sessions` storage twice. In concurrent mode (future), a discarded render could fire the side-effect for a state that React rolls back. Visible symptom: session "updated_at" timestamp moves forward without a real new message.
- **Fix sketch:** Move `onTimestampUpdate?.(sessionId)` out of the reducer — call it in the outer `if (event.type === "result")` block, alongside the `addChatBreadcrumb("chat.sse", "sse.result", ...)` at [L910-924](src/features/global-chat/use-global-chat-messages.ts:910). Then the reducer becomes side-effect-free over the `result` event. Apply the same pattern to any other reducer-internal callback (none others spotted, but add a lint rule).

---

#### [F-05] `streamUrlRef` from `/sessions` response can build a cross-origin URL via env fallback

- **File:** [use-global-chat-messages.ts:1333-1342](src/features/global-chat/use-global-chat-messages.ts:1333)
- **Dimension:** D1 (Lifecycle), D4 (Security)
- **Evidence:**
  ```ts
  const sseUrl = (() => {
    const fromBe = streamUrlRef.current;
    if (fromBe && fromBe.length > 0) {
      const origin = fromBe.startsWith("http")
        ? ""
        : (process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API ?? "");
      return `${origin}${fromBe}`;
    }
    return `${generateBaseAgentApiUrl()}/stream/sessions/${encodeURIComponent(turnSessionId)}`;
  })();
  ```
  - FE captures `reg.stream_url` verbatim at [L835-837](src/features/global-chat/use-global-chat-messages.ts:835): `if (typeof reg?.stream_url === "string" && reg.stream_url.length > 0) streamUrlRef.current = reg.stream_url;`
  - No validation that `stream_url`'s origin matches the API host.
- **Risk:** A BE compromise (or misconfiguration / staging-prod cross-talk) could send a `stream_url` pointing at an attacker-controlled host. FE would then ship the bearer token to that host (`Authorization: Bearer {accessToken}` is set unconditionally in [sse-stream.ts:73-74](src/features/global-chat/lib/sse-stream.ts:73)). The risk profile depends on how BE is hardened; if BE is the source of truth for `stream_url` and it can return arbitrary strings, FE has no defense.
- **Fix sketch:** Whitelist allowed origins. Either (a) reject any absolute `stream_url` whose origin is not in `[generateBaseAgentApiUrl(), NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API]`, or (b) accept only the path portion of `stream_url` and always prepend a trusted origin. Document the chosen contract with BE.

---

### P1 — UX, Contract, State

---

#### [F-06] `fetchWithRetry` couples retry classification to error-message string format

- **File:** [lib/network-errors.ts:42-69, 99-114](src/features/global-chat/lib/network-errors.ts:42)
- **Dimension:** D4
- **Evidence:**
  - [L104](src/features/global-chat/lib/network-errors.ts:104): `lastErr = new Error(\`HTTP ${res.status}\`);` — synthesizes the error message.
  - [L42](src/features/global-chat/lib/network-errors.ts:42): `const httpMatch = err.message.match(/\((\d{3})\)/);` — but mapNetworkError expects parentheses around the code. **The retry path produces `"HTTP 500"` (no parens). `mapNetworkError` on that error returns `unknown_error`, not `server_error`.**
  - Callers do work around this — e.g. [use-global-chat-messages.ts:844](src/features/global-chat/use-global-chat-messages.ts:844) constructs `new Error(\`HTTP (${regRes.status})\`)` with parens before passing to `mapNetworkError`. But [fetchWithRetry](src/features/global-chat/lib/network-errors.ts:99) on retry-exhausted throws **without** parens.
  - No jitter on the backoff array `[200, 600, 1400]` ([L94](src/features/global-chat/lib/network-errors.ts:94)) — N concurrent tabs hit the server in lock-step on a transient 5xx.
- **Risk:** Retry-exhausted 5xx surfaces as `unknown_error` ("Có lỗi xảy ra. Vui lòng thử lại.") instead of `server_error` ("Máy chủ tạm thời lỗi — anh thử lại sau ít phút."). The UX is wrong only in the *exhausted-retry* branch — the cosmetic single-attempt status path is fine because callers wrap explicitly.
- **Fix sketch:** Change [L104](src/features/global-chat/lib/network-errors.ts:104) to `new Error(\`HTTP (${res.status})\`)` to match the parser. Better: stop string-encoding the status code at all — attach as a property: `Object.assign(new Error("HTTP error"), { status: res.status })` and read it in `mapNetworkError` via `(err as any).status`. Add ±20% jitter to the backoff array.

---

#### [F-07] SSE frame parsing only accepts `\n\n` separator, not `\r\n\r\n`

- **File:** [lib/sse-stream.ts:117, 123, 164](src/features/global-chat/lib/sse-stream.ts:117)
- **Dimension:** D1
- **Evidence:**
  - [L117](src/features/global-chat/lib/sse-stream.ts:117): `buffer += decoder.decode(chunk.value, { stream: true });`
  - [L123](src/features/global-chat/lib/sse-stream.ts:123): `while ((frameEnd = buffer.indexOf("\n\n")) !== -1) { ... }`
  - [L164](src/features/global-chat/lib/sse-stream.ts:164): `const lines = frame.split("\n");` — single LF.
  - SSE spec ([whatwg.org/specs/server-sent-events](https://html.spec.whatwg.org/multipage/server-sent-events.html#parsing-an-event-stream)) accepts `LF`, `CR`, or `CRLF` as line terminators and double of any of those as frame separator.
- **Risk:** A reverse proxy / corporate firewall that normalizes line endings to CRLF would break the parser — `buffer.indexOf("\n\n")` would never match, frames would accumulate in the buffer forever, no events would dispatch. BE is currently `LF`-only so this is dormant; it would manifest if traffic ever passes through an HTTP layer that rewrites bodies.
- **Fix sketch:** Replace `buffer.indexOf("\n\n")` with a small state machine that accepts `\n\n` OR `\r\n\r\n` OR `\r\r`. Same for `frame.split("\n")` — split on `\r?\n` regex.

---

#### [F-08] POST `.then`/`.catch` can fire after the `finally` block resets refs

- **File:** [use-global-chat-messages.ts:1421-1455, 1519-1538](src/features/global-chat/use-global-chat-messages.ts:1421)
- **Dimension:** D3 (Race), D2
- **Evidence:**
  - [L1421-1455](src/features/global-chat/use-global-chat-messages.ts:1421): POST promise's `.then` and `.catch` are attached but **not awaited**. The hook awaits `subscribePromise` at [L1457](src/features/global-chat/use-global-chat-messages.ts:1457), then enters `finally` at [L1519](src/features/global-chat/use-global-chat-messages.ts:1519).
  - If SSE completes (stream ends naturally) **before** POST resolves, `finally` runs first: clears timers, sets `isStreaming=false`, nulls `abortRef.current`, sets `inFlightRef.current=false`. Then the POST `.then` fires; if `postRes.ok` is true, the guard at [L1422](src/features/global-chat/use-global-chat-messages.ts:1422) short-circuits — harmless.
  - But if `postRes.ok` is **false** and `!controller.signal.aborted` — at this point controller has been GC-eligible because no one holds it; signal is still falsy because nobody aborted it on this code path. `postErrorMetaRef.current` is then set, `abortReasonRef.current = "post_error"`, `controller.abort()` runs — but the outer catch and finally have already executed, so the error never surfaces to the UI. Sentry's `reportChatMessage("chat.post_failed", ...)` fires (telemetry-only).
  - Same pattern in `.catch` at [L1440](src/features/global-chat/use-global-chat-messages.ts:1440).
- **Risk:** Operator sees a successful-looking bubble (because SSE happy-path completed) while the POST that triggered the agent was a 5xx. The next turn may surface the BE-side inconsistency. Sentry will note the post-failure but the user sees no error UI.
- **Fix sketch:** `await postPromise` (or `Promise.allSettled([subscribePromise, postPromise])`) so the lifecycle ends only when both channels close. Note: the existing handshake (SSE first, then POST) means POST returning before SSE completes is the norm; the race is the reverse direction (SSE completes first via terminal event), which is rare but real. Alternative: don't bother — accept that this is a phantom error and just remove the `.then`/`.catch` machinery once the controller is null.

---

#### [F-09] `unwrapToolResultTextBlocks` recurses to depth 4 — risk of redundant JSON parsing & quadratic work on deeply nested tool_results

- **File:** [use-global-chat-messages.ts:307-333](src/features/global-chat/use-global-chat-messages.ts:307)
- **Dimension:** D7, D6
- **Evidence:** Each `text` block is appended to `out`, then **also** `JSON.parse`'d to check for nested `content` arrays. For a tool_result that wraps the inner JSON in multiple envelopes, this fires `JSON.parse` repeatedly on the same string until depth bails at 4.
- **Risk:** Low on the hot path (tool_results are infrequent vs text_delta), but the function is called twice per `tool_result` event ([L1218, L1223](src/features/global-chat/use-global-chat-messages.ts:1218) and [L1186](src/features/global-chat/use-global-chat-messages.ts:1186)) and three times in `decomposePreviewBundle` callers. For a 50KB tool_result with nested content, that's 6× full-string JSON parses per event.
- **Fix sketch:** Memoize the unwrap result per `event.content` reference, or change callers to call once and pass the array around.

---

#### [F-10] `sendMessage` is in-flight-guarded by **two** flags that can drift apart

- **File:** [use-global-chat-messages.ts:519-521, 661, 686, 1533-1534](src/features/global-chat/use-global-chat-messages.ts:519)
- **Dimension:** D6
- **Evidence:**
  - `isStreaming` (state) at [L519](src/features/global-chat/use-global-chat-messages.ts:519); `inFlightRef.current` (ref) at [L521](src/features/global-chat/use-global-chat-messages.ts:521).
  - Both are checked at [L661](src/features/global-chat/use-global-chat-messages.ts:661): `if (inFlightRef.current || isStreaming)`.
  - `inFlightRef` is set true at [L673](src/features/global-chat/use-global-chat-messages.ts:673) **before** the grace `await` at [L676](src/features/global-chat/use-global-chat-messages.ts:676); `isStreaming` is set true at [L686](src/features/global-chat/use-global-chat-messages.ts:686) **after** the grace.
  - Between L673 and L686 (up to 800ms), `inFlightRef=true` but `isStreaming=false`. If a parallel React effect dereferences `isStreaming`, it sees stale value.
- **Risk:** Subtle: the drain effect at [L1579](src/features/global-chat/use-global-chat-messages.ts:1579) reads `isStreaming` (not `inFlightRef`), so a queued clarification that arrived in the 800ms gap could drain into a fresh sendMessage and trip the inFlight guard. The early `return` at L669 handles it correctly (re-queues), so this is currently safe — but the dual-flag invariant is undocumented and brittle.
- **Fix sketch:** Either (a) derive `isStreaming` from `inFlightRef` (use `useSyncExternalStore` or a state variable updated in lock-step), or (b) document the invariant explicitly at the ref decl: `// inFlightRef is the source of truth; isStreaming mirrors it for React subscribers and lags by up to POST_GRACE_MS.`

---

#### [F-11] Asset list mapping uses `(a: any)` and tolerates 3 different shape conventions

- **File:** [use-global-chat-messages.ts:497-501](src/features/global-chat/use-global-chat-messages.ts:497)
- **Dimension:** D5
- **Evidence:**
  ```ts
  setRecentAssets(items.map((a: any) => ({
    code: a.asset_code ?? a.assetCode ?? "",
    name: a.asset_name ?? a.assetName ?? "",
    type: a.asset_type ?? a.assetType ?? "",
  })));
  ```
  The fact that we accept both `asset_code` and `assetCode` says the BE shape is unstable / has migrated. The `?? ""` fallback produces zero-content rows on a mismatched key.
- **Risk:** A renamed key on BE would silently surface empty rows in the assets recall context (downstream: agent sees empty assets, asks user "what creative do you want?"). No alarm.
- **Fix sketch:** Define `RecentAsset` type, pick ONE BE contract, validate with zod at the API boundary in `getListAssetsApi`. Drop the `any`.

---

#### [F-12] `result` and `done` event handling are intertwined — easy to introduce off-by-one terminal bugs

- **File:** [use-global-chat-messages.ts:910-947, 1301-1320](src/features/global-chat/use-global-chat-messages.ts:910)
- **Dimension:** D1, D6
- **Evidence:**
  - `result` event arrives first (BE emits before draining session lock) — handler at [L910-925](src/features/global-chat/use-global-chat-messages.ts:910) starts a 3s `doneFallbackTimer`.
  - `done` event handler at [L926-947](src/features/global-chat/use-global-chat-messages.ts:926) sets `turnComplete=true`, clears the timer.
  - `result` is ALSO handled inside the reducer switch at [L1301-1320](src/features/global-chat/use-global-chat-messages.ts:1301) — this is where `isStreaming=false` per-bubble is set, where `onTimestampUpdate` fires.
  - The "stale terminal" guard at [L926-934](src/features/global-chat/use-global-chat-messages.ts:926) (drop `done`/`error` if `sawTurnEvent=false`) does NOT apply to `result` — a stale `result` from a prior turn's broadcast would clean up the bubble incorrectly.
  - [needs runtime verification] — but reading the code, `result` doesn't set `turnComplete` (only `done` does), so a stale `result` would just write `resultMeta` to the current placeholder bubble; the 3s `doneFallbackTimer` then aborts, the outer catch sees abortReason=`completion`, the bubble is closed empty. This is precisely the empty-bubble symptom BE noted at [L869-878](src/features/global-chat/use-global-chat-messages.ts:869) for `done` — same risk exists for `result`.
- **Risk:** A second turn's first POST may still see a replayed `result` from the prior turn before `sawTurnEvent` flips. The reducer writes `resultMeta`, kills `isStreaming` on the new placeholder. 3s later, `doneFallbackTimer` aborts. New turn's actual events arrive but bubble is already closed.
- **Fix sketch:** Extend the staleness guard to cover `result`: relocate the `if (event.type === "result")` block from L910 to AFTER the `sawTurnEvent` flip at L977. Add a test fixture that replays `result` before any other event.

---

### P2 — Maintainability, Performance, Observability

---

#### [F-13] Hook file is 1,691 lines with 9 responsibilities — refactor candidate

- **File:** [use-global-chat-messages.ts](src/features/global-chat/use-global-chat-messages.ts)
- **Dimension:** D8
- **Responsibilities currently mixed:**
  1. SSE transport orchestration (subscribe-before-POST, abort, timers).
  2. State reducer (the `setMessages` switch).
  3. History fallback fetch.
  4. Clarification response queueing + drain.
  5. Memory citation accumulation.
  6. Preview bundle decomposition (already partly extracted to `decompose-preview-bundle.test.ts` co-located).
  7. Tool name tracking + tool_result preview/composer-redirect extraction.
  8. Sentry breadcrumbs + scope tagging.
  9. Asset recent-list fetch.
- **Fix sketch (Phase 2 of roadmap below):**
  ```
  use-global-chat-messages.ts (public hook, ~200 LOC)
    ├ uses: useStreamRunner (transport + abort + retry)
    ├ uses: useStreamReducer (pure reducer + dispatch)
    ├ uses: useHistoryFallback (fetchSessionHistory + seed)
    ├ uses: useClarificationQueue (pending + drain + backoff)
    └ uses: useRecentAssets (assets fetch)
  lib/stream-runner.ts (~400 LOC) — handleStreamEvent, sendMessage internals
  lib/stream-reducer.ts (~250 LOC) — pure (prev, event) => next
  lib/stream-event-types.ts (~120 LOC) — discriminated union from F-03
  ```

---

#### [F-14] String concat per text_delta is O(n²) for long messages

- **File:** [use-global-chat-messages.ts:1258](src/features/global-chat/use-global-chat-messages.ts:1258)
- **Dimension:** D7
- **Evidence:** `return [...rest, { ...last, content: last.content + chunk }];` — for a 50KB message arriving in 500 chunks, that's `0+100 + 100+100 + 200+100 + ... ≈ 12MB` of allocation.
- **Risk:** Negligible for typical chat (a few KB), real for long agent narrations or large tool_result echoes. Empirically a Claude reply rarely exceeds 10KB.
- **Fix sketch:** Either accept it (typical case fine), or switch the in-flight bubble to a `chunks: string[]` array and join lazily when rendering. Only worth doing if perf traces show this on the hot path.

---

#### [F-15] Magic numbers — 3000ms `doneFallbackTimer`, 5000ms `forceCloseTimer`

- **Files:**
  - [use-global-chat-messages.ts:919](src/features/global-chat/use-global-chat-messages.ts:919): `setTimeout(... 3000)` — no name.
  - [lib/sse-stream.ts:143](src/features/global-chat/lib/sse-stream.ts:143): `setTimeout(... 5000)` — no name.
- **Dimension:** D8
- **Fix sketch:** Promote to named constants alongside `POST_GRACE_MS` and `IDLE_TIMEOUT_MS`. Add a comment block at top of file explaining the timer hierarchy.

---

#### [F-16] `appendTabId` doesn't handle URL fragments

- **File:** [lib/sse-stream.ts:153-156](src/features/global-chat/lib/sse-stream.ts:153)
- **Dimension:** D8
- **Evidence:** `const sep = streamUrl.includes("?") ? "&" : "?";` — if `streamUrl` is `https://api/x#frag`, the fragment is treated as path and `?tab_id=...` is appended after the fragment.
- **Risk:** Low — BE-supplied `stream_url` should never contain a fragment. Defensive only.
- **Fix sketch:** Use `URL` API: `const u = new URL(streamUrl); u.searchParams.set("tab_id", tabId); return u.toString();`

---

#### [F-17] `setMessages` consumers re-render whole message list on every delta

- **File:** [use-global-chat-messages.ts:1228+](src/features/global-chat/use-global-chat-messages.ts:1228); consumer [ChatShell.tsx:684](src/features/global-chat/shell/ChatShell.tsx:684)
- **Dimension:** D7
- **Evidence:** Every text_delta returns a new array `[...rest, {...last, content: ...}]` — referential identity changes for the array AND the last message. If `ChatMessages` renders all messages with no `memo`/key-stable identity, every existing bubble re-renders per delta.
- **Risk:** Visible jank on long threads with rapid stream. Need to check ChatMessages render scope.
- **Fix sketch:** Memoize `ChatMessages` per-message with `React.memo`; key by message index + stable identity. Defer until profiling shows it's hot.

---

#### [F-18] `decomposePreviewBundle` and contract preview event union diverge in branch coverage

- **File:** [use-global-chat-messages.ts:160-287](src/features/global-chat/use-global-chat-messages.ts:160), [global-chat-contract.ts:431-475](src/features/global-chat/global-chat-contract.ts:431)
- **Dimension:** D5
- **Evidence:** `mergeCampaignManagePreview` exhaustively handles 8 `kind`s with `incoming satisfies never`. `decomposePreviewBundle` synthesizes 5 of them: `risk_summary`, `campaign_diff`, `execution_plan`, `queue_result`, `list_preview`, `artifact_meta` — missing `agent_interpretation` and `reasoning_bundle`. May be intentional (tool_result doesn't carry those), but no exhaustive check or comment explains why.
- **Fix sketch:** Add a top-of-function comment listing which `kind`s are intentionally not synthesized and why (e.g. "agent_interpretation only arrives as a top-level SSE event, never inside a tool_result bundle"). If that assumption breaks on a BE change, FE will silently miss the event.

---

## Findings by Dimension (cross-index)

| Dim | Findings |
|---|---|
| D1 Stream lifecycle | F-01, F-05, F-07, F-12 |
| D2 Abort safety | F-01, F-08 |
| D3 Race | F-01, F-04, F-08, F-10 |
| D4 Error UX | F-05 (security overlap), F-06 |
| D5 Types & contract | F-03, F-11, F-18 |
| D6 State machine | F-03, F-04, F-10, F-12 |
| D7 Performance | F-09, F-14, F-17 |
| D8 Observability/maint | F-02, F-13, F-15, F-16 |

---

## Architecture Observations

### Lifecycle of one turn (current)

```
sendMessage(text)
  ├─ guard: inFlightRef || isStreaming → return / queue clarification
  ├─ inFlightRef = true, await POST_GRACE_MS since last turn
  ├─ optimistic: push user msg + empty assistant placeholder
  ├─ controller = new AbortController(); abortRef = controller
  ├─ idleTimeoutId armed (5min)
  ├─ if (!agentSessionRef) POST /sessions → capture session_id + stream_url
  │   └─ fetchWithRetry (3 attempts, backoff 200/600/1400)
  ├─ subscribePromise = openSseStream(sseUrl, ...)
  │   ├─ onOpen → resolveSubscribeOpened() + resetIdleTimeout()
  │   ├─ onMessage(frame) → JSON.parse → handleStreamEvent
  │   └─ onError → Sentry breadcrumb
  ├─ await subscribeOpened   ← gates POST until SSE is live
  ├─ postPromise = fetch POST /stream/sessions/{id}/messages
  │   ├─ .then(postRes => if !ok && !aborted: set postErrorMeta, abort)
  │   └─ .catch(err => if !AbortError: set postErrorMeta, abort)
  ├─ await subscribePromise   ← waits until stream closes / aborts
  └─ finally
      ├─ clearTurnTimers, doneFallbackTimer
      ├─ setIsStreaming(false), inFlightRef = false
      ├─ abortRef = null
      └─ (postPromise still pending → its .then/.catch may fire post-finally) ⚠ F-08

handleStreamEvent(event)
  ├─ harvest trace_id
  ├─ if "result" → arm doneFallbackTimer (3s)
  ├─ if "done"/"error blocking" → turnComplete=true (gated by sawTurnEvent)
  ├─ if "connected" → return (transport heartbeat)
  ├─ if "aborted" → turnComplete=true (gated by sawTurnEvent)
  ├─ sawTurnEvent = true
  ├─ if "preview" / "clarification_request" → dispatch context
  ├─ if "error UNKNOWN_AGENT blocking=false" → toast + clearAgent
  ├─ if "presence" / "agent_thinking_started" → setMessages(analysisStatus)
  ├─ if "decision_attempt"/"decision_event" → setMessages(enforcementBadge)
  ├─ if "message_added with queue_ref" → setMessages(metadata)
  ├─ if "tool_use" → toolNameById.set
  ├─ if "tool_result" → decomposePreviewBundle, hoist clarification, hoist composer-redirect
  ├─ setMessages(prev => switch event.type { ... })   ⚠ side-effect onTimestampUpdate inside (F-04)
  └─ if (turnComplete && !aborted) controller.abort()
```

### Proposed module split (Phase 2)

```
features/global-chat/
├ use-global-chat-messages.ts (~200 LOC, public hook composing the below)
├ lib/
│  ├ sse-stream.ts                    (existing — keep)
│  ├ network-errors.ts                (existing — keep, fix F-06)
│  ├ session-history-api.ts           (existing — keep)
│  ├ stream-event-types.ts            (NEW — discriminated union from F-03)
│  ├ stream-reducer.ts                (NEW — pure (state, event) → state)
│  ├ stream-runner.ts                 (NEW — orchestrates subscribe/POST/abort)
│  ├ clarification-queue.ts           (NEW — pending ref + backoff + drain)
│  └ chat-sentry.ts                   (NEW — extracted breadcrumb shaping)
└ tool-result-extractors.ts           (NEW — unwrap, decompose, clarification/composer hoist)
```

### Hand-rolled SSE vs library — trade-off snapshot

| Concern | Hand-rolled (current) | `@microsoft/fetch-event-source` |
|---|---|---|
| Auth header support | Yes (direct) | Yes (init.fetch wrapper) |
| Network surface in DevTools | Visible as a normal fetch | Library-internal, less visible |
| Reconnect/retry baked in | No (we own it via outer abort + retry) | Yes (often unwanted) |
| Bundle size | ~5 KB (sse-stream.ts) | ~20 KB |
| Test seam | `fetchImpl` param ([sse-stream.ts:48](src/features/global-chat/lib/sse-stream.ts:48)) | Library mock |
| SSE spec compliance | Partial (F-07: LF-only) | Full |

The hand-rolled choice is well-motivated; F-07 is the one small spec-compliance gap. The bigger issue is that the test suite (F-02) is still mocking the library. Once F-02 is resolved by migrating to the `fetchImpl` seam, the hand-rolled path is preferable.

---

## Refactor Roadmap

### Phase 1 — P0 fixes (≤1 day dev, 1 dev)

| Finding | Fix | Acceptance |
|---|---|---|
| F-01 | Add unmount + sessionId-change abort effects in hook. | New test: render hook, call `sendMessage` to start stream, unmount → assert AbortController.signal.aborted=true. Verify cross-session bleed test (switch sessionId mid-stream → second session's messages unchanged). |
| F-02 | Migrate test file from `fetchEventSource` mock to `openSseStream.fetchImpl` seam. Fix all assertions. | `npm test use-global-chat-messages` green; remove `vi.mock("@microsoft/fetch-event-source", ...)`. |
| F-03 | Introduce `StreamEvent` discriminated union; switch handler signature; add exhaustive `never` check. Validate parse with zod (optional). | Type-check passes; new test: emit `{type:"unknown_future_event"}` → Sentry breadcrumb fires, `setMessages` unchanged. |
| F-04 | Move `onTimestampUpdate` out of `setMessages` callback to outer `if (event.type === "result")` block. | New test: enable StrictMode, send turn → `onTimestampUpdate` called exactly once. |
| F-05 | Whitelist `stream_url` origin against allowed hosts. | New test: BE returns `stream_url: "https://attacker.example/..."` → fall back to default URL, log Sentry warning. |

### Phase 2 — Module split (≤3 days dev, 1 dev)

- Extract `stream-event-types.ts`, `stream-reducer.ts`, `stream-runner.ts`, `clarification-queue.ts` per the diagram above.
- Each new module ships with its own unit test file.
- Public hook API in `use-global-chat-messages.ts` unchanged — consumers (`ChatShell`) untouched.
- Acceptance: hook file ≤300 LOC; reducer is a pure function testable without React.

### Phase 3 — Reducer test harness + contract drift detector (≤5 days dev, 1 dev)

- Build a fixture-based test for `stream-reducer`: a directory of recorded SSE event sequences from real turns; each fixture asserts the final `ChatMessage[]` snapshot. Migrating BE event shapes becomes a one-line fixture update.
- Build a zod parse layer at the SSE boundary: validate every frame against `StreamEvent`. On parse failure, breadcrumb + drop (don't throw).
- Acceptance: ≥10 fixture turns covering text-only, tool-heavy, clarification, error, abort, decision, preview, list-preview, memory clarification.

---

## Test Gap Matrix

| Dim | Current coverage | Gap |
|---|---|---|
| D1 Lifecycle | F-02 — test file targets wrong transport, ~0 effective coverage | All happy/error/stale paths |
| D2 Abort | None (unmount-abort path doesn't exist; F-01) | unmount, sessionId change, AbortError vs network error |
| D3 Race | Clarification-queue drain test exists ([L160-206](src/features/global-chat/use-global-chat-messages.test.tsx:160)) but mocks wrong transport | overlapping sends, stale `result`/`done` (F-12) |
| D4 Error UX | 401/503/partial-content tests exist but are unverified (F-02) | retry-exhausted classification (F-06) |
| D5 Types | Preview events use exhaustive check; top-level events don't | F-03 |
| D6 Reducer | None — reducer is embedded, untestable | Whole dimension |
| D7 Perf | None | F-14, F-17 |
| D8 Observability | Sentry mock exists | Magic-number constants, file split |

---

## Appendix: Heuristics applied

Red-flag patterns scanned for, per the [plan file](/Users/niennguyen/.claude/plans/em-plan-review-code-golden-pebble.md):

| Pattern | Hits in this codebase |
|---|---|
| `ref.current` in async closure | Pervasive but appears safe — refs are read inside `setMessages((prev) => ...)` which provides a fresh `prev`. No findings escalated. |
| `setState` in cleanup without mounted guard | F-01 (the lack of unmount cleanup means `setState` happens after unmount). |
| Missing useEffect deps | None spotted; large dep arrays at [L1539](src/features/global-chat/use-global-chat-messages.ts:1539) include all closure refs. |
| Empty `catch {}` | [L150](src/features/global-chat/use-global-chat-messages.ts:150), [L163](src/features/global-chat/use-global-chat-messages.ts:163), [L348](src/features/global-chat/use-global-chat-messages.ts:348), [L367](src/features/global-chat/use-global-chat-messages.ts:367) — all are inside `JSON.parse` try blocks where bailing is correct. No finding escalated. |
| `as any` / cast without validate | F-03, F-11. |
| `AbortController` without abort path | F-01 (unmount), F-08 (post-finally fire). |
| `setTimeout` not cleared in early-return | Idle timeout cleared in finally (good). doneFallbackTimer cleared in finally + done handler (good). forceCloseTimer in sse-stream cleared in finally (good). No findings. |
| Magic numbers inline | F-15. |
| Reducer side-effects | F-04. |
| String concat in delta loop | F-14. |
| `while(true)` reader without signal exit | sse-stream `for(;;)` exits via `chunk.done` and `signal.aborted` checks (good). No finding. |
| Mixed concerns in one effect | F-13. |

---

*End of review. Generated by Claude Opus 4.7 (1M ctx) — escalations from this doc should be reproduced & verified before code changes; line numbers are static-snapshot at commit `936baa7f`.*
