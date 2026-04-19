import type { ComposerSpec } from "./ComposerForm";

export type ComposerIntent = {
  summary: string;
  assumptions: string[];
};

export type ComposerLabels = {
  gameName?: string;
  countryName?: string;
  audienceName?: string;
  creativeName?: string;
};

export type ComposerCreateRequest = {
  session_id: string;
  intent: ComposerIntent;
  spec: ComposerSpec;
};

export function deriveComposerIntent(spec: ComposerSpec, labels: ComposerLabels = {}): ComposerIntent {
  const gameLabel = labels.gameName ?? spec.game_id;
  const countryLabel = labels.countryName ?? spec.country_code;
  const summary = `CREATE campaign ${spec.objective} · ${gameLabel} · ${countryLabel}`;
  const assumptions = [
    `Daily budget = $${spec.daily_budget}/day`,
    `Optimization goal = ${spec.optimization_goal}`,
    `Saved audience = ${labels.audienceName ?? spec.saved_audience_id}`,
    `Creative pack = ${labels.creativeName ?? spec.creative_pack_id}`,
    `Status on create = ${spec.status}`,
  ];
  return { summary, assumptions };
}

export function buildComposerCreateBody(
  sessionId: string,
  spec: ComposerSpec,
  labels: ComposerLabels = {},
): ComposerCreateRequest {
  return {
    session_id: sessionId,
    intent: deriveComposerIntent(spec, labels),
    spec,
  };
}

export type ComposerSubmitOptions = {
  accessToken?: string;
  signal?: AbortSignal;
  baseUrl?: string;
};

export async function submitComposerCreate(
  body: ComposerCreateRequest,
  options: ComposerSubmitOptions = {},
): Promise<unknown> {
  const base = options.baseUrl ?? process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API ?? "";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.accessToken) headers["Authorization"] = `Bearer ${options.accessToken}`;
  const res = await fetch(`${base}/api/v1/preview/create`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: options.signal,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Composer submit failed (${res.status}): ${detail || res.statusText}`);
  }
  return res.json();
}
