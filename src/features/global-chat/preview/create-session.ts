export type CreateSessionRequest = {
  workspace_code: string;
  ad_account_id: string;
  title?: string;
};

export type CreateSessionResponse = {
  session_id: string;
  title: string;
  status: string;
  stream_url: string;
  created_at: string;
};

export type CreateSessionOptions = {
  accessToken?: string;
  signal?: AbortSignal;
  baseUrl?: string;
};

export async function createChatSession(
  body: CreateSessionRequest,
  options: CreateSessionOptions = {},
): Promise<CreateSessionResponse> {
  const base = options.baseUrl ?? process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API ?? "";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.accessToken) headers["Authorization"] = `Bearer ${options.accessToken}`;
  const res = await fetch(`${base}/api/v1/sessions`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: options.signal,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`createChatSession failed (${res.status}): ${detail || res.statusText}`);
  }
  return (await res.json()) as CreateSessionResponse;
}
