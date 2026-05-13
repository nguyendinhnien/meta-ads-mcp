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
        if (options.signal?.aborted) return;
        callbacks.onError?.(err);
        throw err;
      }
      if (chunk.done) return;
      if (!chunk.value) continue;

      buffer += decoder.decode(chunk.value, { stream: true });

      // SSE frames are separated by a blank line (\n\n). Drain every
      // complete frame the buffer currently holds, then wait for the
      // next chunk.
      let frameEnd: number;
      while ((frameEnd = buffer.indexOf("\n\n")) !== -1) {
        const frame = buffer.slice(0, frameEnd);
        buffer = buffer.slice(frameEnd + 2);
        const parsed = parseFrame(frame);
        if (!parsed) continue;
        // OpenAI-style stream terminator. BE emits `data: [DONE]` as the
        // final frame; stop reading immediately instead of waiting for
        // the server to close the TCP connection.
        if (parsed.data === "[DONE]") return;
        callbacks.onMessage(parsed);
        // Arm the force-close backstop on terminal frames. Cheap substring
        // peek avoids re-parsing the JSON; false positives only cost a
        // 5s no-op cancel of an already-closed reader.
        if (
          forceCloseTimer === null &&
          (parsed.data.includes('"type":"result"') ||
            parsed.data.includes('"type":"aborted"'))
        ) {
          forceCloseTimer = setTimeout(() => {
            reader.cancel().catch(() => { /* ignore */ });
          }, 5000);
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
function parseFrame(frame: string): SseFrame | null {
  const lines = frame.split("\n");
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
