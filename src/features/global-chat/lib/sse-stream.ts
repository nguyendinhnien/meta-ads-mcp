/**
 * Hand-rolled SSE reader using native `fetch` + ReadableStream.
 *
 * Replaces `@microsoft/fetch-event-source` for the global-chat turn. The
 * library variant was opaque in DevTools and bundled retry/reconnect we
 * don't want — when the connection drops the chat hook already owns the
 * "abort + surface error" UX. Hand-rolled keeps the network surface
 * inspectable and the lifecycle explicit.
 *
 * Caller pattern:
 *
 *   let resolveOpened!: () => void;
 *   const opened = new Promise<void>(r => { resolveOpened = r; });
 *   const done = openSseStream(streamUrl, tabId, token, {
 *     onOpen: () => resolveOpened(),
 *     onMessage: (e) => { ... JSON.parse(e.data) ... },
 *   }, { signal: controller.signal });
 *   await opened;                  // GET stream is live
 *   await fetch(messagesUrl, ...); // safe to POST — BE will buffer events
 *   await done;                    // wait for stream close
 *
 * `onOpen` firing before the POST guarantees BE has a subscriber when it
 * starts pushing events for the turn — avoids the race where a fast turn
 * finishes before the SSE socket was open.
 */

export type SseFrame = {
  data: string;
  /** Optional SSE `event:` field. Most BE messages don't set this. */
  eventType?: string;
  /** Optional SSE `id:` field. */
  id?: string;
};

export type SseStreamCallbacks = {
  /** Fired ONCE after the GET response returns 200 OK and reading starts. */
  onOpen?: () => void;
  /** Fired for every parsed SSE frame (one frame = one event). */
  onMessage: (frame: SseFrame) => void;
  /** Fired on read errors. Reader will throw after this; stream ends. */
  onError?: (err: unknown) => void;
};

export type OpenSseStreamOptions = {
  /** Aborts the fetch and read loop. */
  signal?: AbortSignal;
  /** Inject seam for tests. Defaults to globalThis.fetch. */
  fetchImpl?: typeof globalThis.fetch;
};

/**
 * Open an SSE stream and return a Promise that resolves when the stream
 * closes (server-side end OR caller aborted). Throws if the initial fetch
 * fails or returns non-2xx.
 *
 * `streamUrl` is honored verbatim — caller is responsible for resolving
 * BE's `stream_url` to an absolute URL (prepend origin if relative).
 * `tabId` is appended as `?tab_id=...` (or `&tab_id=...` if `?` present).
 */
export async function openSseStream(
  streamUrl: string,
  tabId: string,
  token: string | null,
  callbacks: SseStreamCallbacks,
  options: OpenSseStreamOptions = {},
): Promise<void> {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
  const url = appendTabId(streamUrl, tabId);

  const headers: Record<string, string> = {
    Accept: "text/event-stream",
    "Cache-Control": "no-cache",
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetchImpl(url, {
    method: "GET",
    headers,
    signal: options.signal,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`SSE subscribe failed (${response.status}).`);
  }
  if (!response.body) {
    throw new Error("SSE response has no body.");
  }

  callbacks.onOpen?.();

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  // Known BE issue: the SSE generator may not close cleanly after emitting
  // the terminal `result` frame — the HTTP connection stays half-open and
  // reader.read() hangs forever. As a defensive backstop, when we see a
  // frame whose data looks like a result event, schedule a hard cancel
  // 5s later. Plain `controller.abort()` from outside is also wired by the
  // caller, but a second-layer guard here means we recover even when the
  // outer abort signal doesn't propagate (browser bug / fetch edge case).
  let forceCloseTimer: ReturnType<typeof setTimeout> | null = null;

  try {
    for (;;) {
      let chunk: ReadableStreamReadResult<Uint8Array>;
      try {
        chunk = await reader.read();
      } catch (err) {
        if (options.signal?.aborted) {
          // F-08: re-throw as AbortError so the caller's outer try/catch can
          // run its abort-taxonomy logic (user / post_error / completion).
          // Returning normally here would skip the catch entirely, leaving
          // postErrorMetaRef unread and the "Anh đã dừng lượt này" UX silent.
          throw err instanceof Error && err.name === "AbortError"
            ? err
            : new DOMException("Aborted", "AbortError");
        }
        callbacks.onError?.(err);
        throw err;
      }
      if (chunk.done) return;
      if (!chunk.value) continue;

      buffer += decoder.decode(chunk.value, { stream: true });

      // SSE frames are separated by a blank line. Per spec the separator
      // is any of `\n\n`, `\r\n\r\n`, or `\r\r` — we accept all three so
      // a reverse proxy / firewall that rewrites line endings to CRLF
      // can't quietly stall the parser (buffer would otherwise grow
      // unbounded with no event ever flushed).
      let match: RegExpExecArray | null;
      while ((match = FRAME_SEPARATOR.exec(buffer)) !== null) {
        const frame = buffer.slice(0, match.index);
        buffer = buffer.slice(match.index + match[0].length);
        const parsed = parseFrame(frame);
        if (!parsed) continue;
        // BE Agent v2 (NIE-37) migrated to JSON `{ type: "done" }` for end-
        // of-turn signalling. The legacy `data: [DONE]` literal is still
        // emitted in parallel until BE flips EMIT_DONE_SENTINEL=false
        // (target 2026-07-31). Skip the sentinel here so the JSON `done`
        // event drives reader close via the caller's controller.abort path.
        if (parsed.data === "[DONE]") continue;
        callbacks.onMessage(parsed);
        // Arm the force-close backstop on terminal frames. Previously this
        // used a substring peek (`parsed.data.includes('"type":"result"')`),
        // which false-positived whenever an assistant text chunk happened to
        // quote that JSON literal — e.g. a reply explaining BE SSE event
        // shapes. The reader would cancel 5 s later, dropping any remaining
        // text. Parse once and check the structural `type` field instead.
        if (forceCloseTimer === null) {
          let terminalType: string | null = null;
          try {
            const obj = JSON.parse(parsed.data);
            if (obj && typeof obj === "object" && typeof (obj as { type?: unknown }).type === "string") {
              terminalType = (obj as { type: string }).type;
            }
          } catch { /* non-JSON frame — definitely not terminal */ }
          if (terminalType === "result" || terminalType === "aborted") {
            forceCloseTimer = setTimeout(() => {
              reader.cancel().catch(() => { /* ignore */ });
            }, 5000);
          }
        }
      }
    }
  } finally {
    if (forceCloseTimer) clearTimeout(forceCloseTimer);
    try { reader.releaseLock(); } catch { /* ignore */ }
  }
}

function appendTabId(streamUrl: string, tabId: string): string {
  const sep = streamUrl.includes("?") ? "&" : "?";
  return `${streamUrl}${sep}tab_id=${encodeURIComponent(tabId)}`;
}

/**
 * Parse a single SSE frame (the text between two blank lines) into a
 * SseFrame. Returns null when the frame has no `data:` field — comments,
 * heartbeats, and `event:`-only frames are dropped.
 */
// SSE spec line terminators: LF, CRLF, or CR. The frame separator is any
// of those doubled. RegExp uses non-capturing groups so .exec returns just
// the matched separator at match[0].
const FRAME_SEPARATOR = /\r\n\r\n|\n\n|\r\r/;
const LINE_SEPARATOR = /\r\n|\n|\r/;

function parseFrame(frame: string): SseFrame | null {
  const lines = frame.split(LINE_SEPARATOR);
  const dataLines: string[] = [];
  let eventType: string | undefined;
  let id: string | undefined;
  for (const raw of lines) {
    if (raw.length === 0 || raw.startsWith(":")) continue;
    const colonIdx = raw.indexOf(":");
    const field = colonIdx === -1 ? raw : raw.slice(0, colonIdx);
    let value = colonIdx === -1 ? "" : raw.slice(colonIdx + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    switch (field) {
      case "data": dataLines.push(value); break;
      case "event": eventType = value; break;
      case "id": id = value; break;
      // `retry:` and unknown fields are ignored per SSE spec.
    }
  }
  if (dataLines.length === 0) return null;
  return { data: dataLines.join("\n"), eventType, id };
}
