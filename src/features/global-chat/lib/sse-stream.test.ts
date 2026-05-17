import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { openSseStream, type SseFrame } from "./sse-stream";

// Mock global fetch with a ReadableStream body so the hand-rolled reader
// exercises the same path as production. setTimeout is faked so we can
// drive the 5s force-close backstop deterministically.

const encoder = new TextEncoder();

function makeStream(chunks: string[], opts?: { keepOpen?: boolean }): ReadableStream<Uint8Array> {
  let i = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (i < chunks.length) {
        controller.enqueue(encoder.encode(chunks[i++]));
        return;
      }
      if (opts?.keepOpen) {
        return new Promise<void>(() => { /* hang */ });
      }
      controller.close();
    },
  });
}

function mockFetchOnce(body: ReadableStream<Uint8Array>, init: { status?: number } = {}) {
  const spy = vi.spyOn(globalThis, "fetch").mockImplementation(() =>
    Promise.resolve(
      new Response(body, {
        status: init.status ?? 200,
        headers: { "content-type": "text/event-stream" },
      }),
    ),
  );
  return spy;
}

describe("openSseStream", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test("dispatches one onMessage per `data:` frame", async () => {
    mockFetchOnce(makeStream([
      `data: {"type":"text","content":"a"}\n\n`,
      `data: {"type":"text","content":"b"}\n\n`,
    ]));
    const frames: SseFrame[] = [];
    await openSseStream("http://stream.test/x", "tab-1", "token", {
      onMessage: (f) => frames.push(f),
    });
    expect(frames.map((f) => f.data)).toEqual([
      '{"type":"text","content":"a"}',
      '{"type":"text","content":"b"}',
    ]);
  });

  test("B1: force-close timer does NOT arm when text content quotes the result type literal", async () => {
    // Frame is type:"text" but content contains the string '"type":"result"'.
    // Old substring peek would false-positive and arm a 5 s cancel that
    // dropped any remaining text. With the structural type check it should
    // recognise this is a text frame and leave the timer disarmed.
    const textFrame = JSON.stringify({
      type: "text",
      content: 'BE emits {"type":"result"} when the agent finishes.',
    });
    mockFetchOnce(makeStream([
      `data: ${textFrame}\n\n`,
      `data: {"type":"text","content":"more text"}\n\n`,
    ]));
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    const frames: SseFrame[] = [];
    await openSseStream("http://stream.test/x", "tab-1", "token", {
      onMessage: (f) => frames.push(f),
    });
    // Both frames delivered — no 5s force-close cut things short.
    expect(frames).toHaveLength(2);
    // No 5000ms timer scheduled (the only timers we'd see would be unrelated).
    const fiveSecondTimer = setTimeoutSpy.mock.calls.find(([, ms]) => ms === 5000);
    expect(fiveSecondTimer).toBeUndefined();
  });

  test("B1: force-close timer arms on real result frames", async () => {
    mockFetchOnce(makeStream([
      `data: {"type":"result","session_id":"abc"}\n\n`,
    ]));
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    const frames: SseFrame[] = [];
    await openSseStream("http://stream.test/x", "tab-1", "token", {
      onMessage: (f) => frames.push(f),
    });
    expect(frames).toHaveLength(1);
    const fiveSecondTimer = setTimeoutSpy.mock.calls.find(([, ms]) => ms === 5000);
    expect(fiveSecondTimer).toBeDefined();
  });

  test("legacy `data: [DONE]` sentinel is skipped, real frames still flow", async () => {
    // BE Agent v2 (NIE-37) emits JSON `{type:"done"}` for the real
    // end-of-turn close — `data: [DONE]` is a BE backward-compat literal
    // that we must ignore (not close on) so the next real frame still
    // reaches the caller. The hook's `done` event handler aborts the
    // controller; that's the path that exits the reader.
    mockFetchOnce(makeStream([
      `data: {"type":"text","content":"hi"}\n\n`,
      `data: [DONE]\n\n`,
      `data: {"type":"text","content":"after-sentinel"}\n\n`,
    ]));
    const frames: SseFrame[] = [];
    await openSseStream("http://stream.test/x", "tab-1", "token", {
      onMessage: (f) => frames.push(f),
    });
    expect(frames.map((f) => f.data)).toEqual([
      '{"type":"text","content":"hi"}',
      '{"type":"text","content":"after-sentinel"}',
    ]);
  });

  test("B4: parses frames separated by CRLF", async () => {
    mockFetchOnce(makeStream([
      `data: {"type":"text","content":"a"}\r\n\r\n`,
      `data: {"type":"text","content":"b"}\r\n\r\n`,
    ]));
    const frames: SseFrame[] = [];
    await openSseStream("http://stream.test/x", "tab-1", "token", {
      onMessage: (f) => frames.push(f),
    });
    expect(frames.map((f) => f.data)).toEqual([
      '{"type":"text","content":"a"}',
      '{"type":"text","content":"b"}',
    ]);
  });

  test("B4: parses multi-line `data:` fields across CRLF line endings", async () => {
    mockFetchOnce(makeStream([
      `event: chunk\r\ndata: line1\r\ndata: line2\r\n\r\n`,
    ]));
    const frames: SseFrame[] = [];
    await openSseStream("http://stream.test/x", "tab-1", "token", {
      onMessage: (f) => frames.push(f),
    });
    expect(frames).toHaveLength(1);
    expect(frames[0].data).toBe("line1\nline2");
    expect(frames[0].eventType).toBe("chunk");
  });

  test("throws when initial fetch returns non-2xx", async () => {
    mockFetchOnce(makeStream([]), { status: 503 });
    await expect(
      openSseStream("http://stream.test/x", "tab-1", "token", { onMessage: () => {} }),
    ).rejects.toThrow(/SSE subscribe failed/);
  });
});
