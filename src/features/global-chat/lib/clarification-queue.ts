"use client";

import { useCallback, useEffect, useRef } from "react";

import type { ClarificationResponseValue } from "../global-chat-contract";

/**
 * Backoff sweep for clarification responses that race the previous turn's
 * BE-side finalizer. The original 400 ms covered most cases but occasional
 * slow finalizers leaked through; the multi-step delay gives BE up to
 * ~3 s total to clear is_active=True before we re-attempt the POST.
 */
export const CLARIFICATION_RESPONSE_BACKOFF_MS = [400, 900, 1800];

export type ClarificationResponseBody = {
  request_id: string;
  value?: ClarificationResponseValue;
  /** Batch mode entries — one per sub-question, ordered like
   * request.questions[]. */
  values?: Array<{ question_id: string; value: ClarificationResponseValue }>;
  /** Legacy hint for BE flavors that still expect `choice: "<id>"` on
   * single-choice picks. Drop once BE consumes `value` exclusively. */
  choice?: string;
};

export type PendingClarificationResponse = {
  text: string;
  clarificationResponse: ClarificationResponseBody;
};

export type ClarificationQueueOptions = {
  /** Set to true while a turn is in-flight. The drain effect fires when
   * this flips to false to retry the queued response. */
  isStreaming: boolean;
  /** Stable ref to the latest `sendMessage` implementation. Held as a
   * ref so the queue's effect dependencies don't churn on every message
   * append (which would otherwise re-arm the drain). */
  sendMessageRef: React.MutableRefObject<
    (text: string, opts: { clarificationResponse: ClarificationResponseBody }) => unknown
  >;
};

export type ClarificationQueue = {
  /**
   * Stash a payload to fire later (typically when the user clicked a
   * clarification widget while the agent was still mid-turn). The drain
   * effect or a manual `scheduleSend` call dispatches it via
   * `sendMessageRef`.
   */
  storePending: (pending: PendingClarificationResponse) => void;
  /**
   * Arm an exponential-backoff timer that fires the queued response. If
   * the timer is already armed, the new `pending` replaces the in-flight
   * one and the timer resets. `attempt` selects which backoff step to
   * use; pass 0 for first attempt.
   */
  scheduleSend: (pending: PendingClarificationResponse, attempt?: number) => void;
};

/**
 * Holds clarification responses the user submitted while the agent's
 * turn was still running (BE returns 409 on concurrent POST against
 * `is_active=True`). Two entry points:
 *
 *   - `storePending` — non-timed stash. The drain effect picks it up
 *     when `isStreaming` flips false.
 *   - `scheduleSend` — armed backoff send. Used by the public
 *     `sendClarificationResponse` when the agent is idle and we want
 *     a single POST regardless of upstream race timing.
 *
 * The unmount cleanup clears any pending timer so the component can
 * tear down without leaving an orphaned setTimeout.
 */
export function useClarificationQueue(options: ClarificationQueueOptions): ClarificationQueue {
  const { isStreaming, sendMessageRef } = options;
  const pendingRef = useRef<PendingClarificationResponse | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleSend = useCallback<ClarificationQueue["scheduleSend"]>(
    (pending, attempt = 0) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      pendingRef.current = pending;
      const idx = Math.min(attempt, CLARIFICATION_RESPONSE_BACKOFF_MS.length - 1);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        const queued = pendingRef.current;
        if (!queued) return;
        // Bail out if the agent is still running — drain effect re-arms
        // us after isStreaming flips false. Avoids a 409 storm if the BE
        // finalizer is consistently slow.
        pendingRef.current = null;
        sendMessageRef.current(queued.text, { clarificationResponse: queued.clarificationResponse });
      }, CLARIFICATION_RESPONSE_BACKOFF_MS[idx]);
    },
    [sendMessageRef],
  );

  const storePending = useCallback<ClarificationQueue["storePending"]>((pending) => {
    pendingRef.current = pending;
  }, []);

  // Unmount: clear any in-flight backoff timer so the component can
  // tear down without leaving an orphaned setTimeout.
  useEffect(() => () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Drain a queued response once the current turn ends. The short
  // backoff inside scheduleSend lets BE finish clearing is_active=True
  // after emitting the result SSE event — without it the POST races the
  // task finalizer and still returns 409.
  useEffect(() => {
    if (isStreaming) return;
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;
    scheduleSend(pending);
  }, [isStreaming, scheduleSend]);

  return { storePending, scheduleSend };
}
