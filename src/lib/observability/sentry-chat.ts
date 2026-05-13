/**
 * Sentry helper module for the global-chat feature. Centralizes capture
 * patterns so consumers (use-global-chat-messages.ts, etc.) call one of a
 * handful of named helpers instead of importing `@sentry/react` directly.
 *
 * Design:
 *   - Init is opt-in via NEXT_PUBLIC_SENTRY_DSN — missing/empty DSN turns
 *     every helper into a silent no-op. Build never crashes when the env
 *     var isn't wired yet.
 *   - Helpers tag every event with `feature: "global-chat"` so the project
 *     dashboard can filter chat traffic separately.
 *   - We never send raw message bodies to Sentry (PII / privacy); only
 *     error code, status, and structural metadata.
 */

import * as Sentry from "@sentry/react";

type ChatErrorContext = {
  phase: string;
  sessionId?: string;
  agentId?: string;
  workspaceCode?: string;
  adAccountId?: string;
  attempt?: number;
  traceId?: string;
  clientRequestId?: string;
  status?: number;
};

let initialized = false;

export function initChatSentry() {
  if (initialized) return;
  if (typeof window === "undefined") return;
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return; // No-op until DSN is provisioned.
  Sentry.init({
    dsn,
    environment: process.env.NEXT_PUBLIC_ENVIRONMENT ?? "unknown",
    release: process.env.NEXT_PUBLIC_BUILD,
    // Disable performance + replay until self-hosted Sentry has those products
    // enabled. With them on, the SDK attaches a trace envelope header and the
    // self-hosted Relay rejects it ("ProjectId" outcome reason). Pure error /
    // message events go through fine.
    tracesSampleRate: 0,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    // integrations: [] disables BrowserTracing + Replay auto-init, leaving
    // only the defaults that are safe for self-hosted Relay.
    integrations: [],
  });
  Sentry.setTag("feature", "global-chat");
  initialized = true;
}

function isActive(): boolean {
  return initialized;
}

export function setChatScope(ctx: Pick<ChatErrorContext, "workspaceCode" | "adAccountId" | "agentId">) {
  if (!isActive()) return;
  Sentry.setContext("chat", {
    workspace_code: ctx.workspaceCode ?? null,
    ad_account_id: ctx.adAccountId ?? null,
    agent_id: ctx.agentId ?? null,
  });
}

export function reportChatError(err: unknown, ctx: ChatErrorContext) {
  if (!isActive()) return;
  Sentry.captureException(err, {
    tags: { phase: ctx.phase },
    contexts: {
      chat: {
        session_id: ctx.sessionId,
        agent_id: ctx.agentId,
        attempt: ctx.attempt,
        trace_id: ctx.traceId,
        client_request_id: ctx.clientRequestId,
        status: ctx.status,
      },
    },
  });
}

export function reportChatMessage(
  message: string,
  level: "info" | "warning" | "error",
  ctx: Partial<ChatErrorContext>,
) {
  if (!isActive()) return;
  Sentry.captureMessage(message, {
    level,
    tags: ctx.phase ? { phase: ctx.phase } : undefined,
    contexts: {
      chat: {
        session_id: ctx.sessionId,
        agent_id: ctx.agentId,
        attempt: ctx.attempt,
        trace_id: ctx.traceId,
        client_request_id: ctx.clientRequestId,
        status: ctx.status,
      },
    },
  });
}

const BREADCRUMB_CAP_PER_TURN = 50;
let breadcrumbCount = 0;
let breadcrumbCapHit = false;

export function addChatBreadcrumb(
  category: string,
  message: string,
  data?: Record<string, unknown>,
) {
  if (!isActive()) return;
  if (breadcrumbCount >= BREADCRUMB_CAP_PER_TURN) {
    if (!breadcrumbCapHit) {
      breadcrumbCapHit = true;
      Sentry.addBreadcrumb({
        category,
        message: "chat.breadcrumb_cap_hit",
        level: "warning",
      });
    }
    return;
  }
  breadcrumbCount += 1;
  Sentry.addBreadcrumb({
    category,
    message,
    data,
    level: "info",
  });
}

/** Reset the per-turn breadcrumb counter — caller (sendMessage start) invokes
 *  this so each turn gets a fresh 50-event budget. */
export function resetChatBreadcrumbBudget() {
  breadcrumbCount = 0;
  breadcrumbCapHit = false;
}
