import { act, renderHook } from "@testing-library/react";
import type { MutableRefObject } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import {
  useClarificationQueue,
  type ClarificationResponseBody,
} from "./clarification-queue";

type SendFn = (text: string, opts: { clarificationResponse: ClarificationResponseBody }) => void;

function makeRef(send: SendFn): MutableRefObject<SendFn> {
  return { current: send } as MutableRefObject<SendFn>;
}

describe("useClarificationQueue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("scheduleSend fires after the first backoff step (400 ms)", async () => {
    const send = vi.fn<SendFn>();
    const { result } = renderHook(() =>
      useClarificationQueue({ isStreaming: false, sendMessageRef: makeRef(send) }),
    );

    act(() => {
      result.current.scheduleSend({
        text: "Facebook",
        clarificationResponse: { request_id: "req_1", choice: "facebook" },
      });
    });

    expect(send).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(399);
    });
    expect(send).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith("Facebook", {
      clarificationResponse: { request_id: "req_1", choice: "facebook" },
    });
  });

  test("scheduleSend with higher attempt picks a longer backoff", async () => {
    const send = vi.fn<SendFn>();
    const { result } = renderHook(() =>
      useClarificationQueue({ isStreaming: false, sendMessageRef: makeRef(send) }),
    );

    act(() => {
      result.current.scheduleSend(
        { text: "x", clarificationResponse: { request_id: "req_2" } },
        2, // third step = 1800 ms
      );
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1799);
    });
    expect(send).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(send).toHaveBeenCalledTimes(1);
  });

  test("calling scheduleSend twice replaces the pending payload", async () => {
    const send = vi.fn<SendFn>();
    const { result } = renderHook(() =>
      useClarificationQueue({ isStreaming: false, sendMessageRef: makeRef(send) }),
    );

    act(() => {
      result.current.scheduleSend({
        text: "first",
        clarificationResponse: { request_id: "req_a" },
      });
      result.current.scheduleSend({
        text: "second",
        clarificationResponse: { request_id: "req_b" },
      });
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith("second", expect.anything());
  });

  test("storePending only fires once isStreaming flips to false (drain effect)", async () => {
    const send = vi.fn<SendFn>();
    const { result, rerender } = renderHook(
      (props: { isStreaming: boolean }) =>
        useClarificationQueue({ isStreaming: props.isStreaming, sendMessageRef: makeRef(send) }),
      { initialProps: { isStreaming: true } },
    );

    act(() => {
      result.current.storePending({
        text: "queued while busy",
        clarificationResponse: { request_id: "req_q" },
      });
    });

    // Streaming — drain effect must NOT fire.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(send).not.toHaveBeenCalled();

    // Stream ends — drain effect arms the backoff.
    rerender({ isStreaming: false });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(send).toHaveBeenCalledWith("queued while busy", expect.anything());
  });

  test("unmount clears the pending timer (no orphan setTimeout)", async () => {
    const send = vi.fn<SendFn>();
    const { result, unmount } = renderHook(() =>
      useClarificationQueue({ isStreaming: false, sendMessageRef: makeRef(send) }),
    );

    act(() => {
      result.current.scheduleSend({
        text: "should not fire",
        clarificationResponse: { request_id: "req_unmount" },
      });
    });

    unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });

    expect(send).not.toHaveBeenCalled();
  });
});
