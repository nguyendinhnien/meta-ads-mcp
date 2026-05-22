# Smart Dashboard Insight Agent Spec

## 1. Context

Tài liệu này đặc tả việc thiết kế lại backend `insights.py` của repo `p25003_the_creator_report_api` để Smart Dashboard sinh insight bằng agent có khả năng gọi MCP tools thật, thay vì compile một prompt dài rồi hy vọng model tự "gọi tool" bằng lời nhắc.

Tài liệu được đặt trong repo frontend `p25002_the_creator` theo yêu cầu, vì luồng gọi hiện tại xuất phát từ Smart Dashboard UI tại `/v2/smart-dashboard`.

GitNexus blast radius trước khi viết spec:

- `compile_prompt` tại `src/dashboard/routers/insights.py`: risk `LOW`, impacted callers `0`, affected processes `0`.
- `compile_insight_prompt` tại `src/dashboard/services/insight_prompt_service.py`: risk `LOW`, impacted caller trực tiếp là `compile_prompt`.

## 2. Current Behavior

Luồng hiện tại:

```mermaid
sequenceDiagram
    participant FE as SmartCreativeAnalysis
    participant API as /dashboard/insights/compile-prompt
    participant Prompt as compile_insight_prompt
    participant LLM as _AnthropicLLMClient

    FE->>API: filters, date_range, viewType, metricPreset, top rows
    API->>Prompt: resolve Langfuse/local/default template
    Prompt-->>API: compiled_prompt
    API->>LLM: messages=[compiled_prompt], tools=[]
    LLM-->>API: markdown insights
    API-->>FE: { success, compiled_prompt, insights, trace_id }
```

Điểm yếu chính:

- `DEFAULT_PROMPT_TEMPLATE` có hướng dẫn gọi `ua_list_ad_accounts`, `ua_dashboard_get_performance`, `ua_dashboard_get_performance_daily`, nhưng `_AnthropicLLMClient.create_message()` không truyền tools nên model không thể gọi MCP thật.
- FE vẫn gửi `campaignData/adsetData/adData` top rows lên backend. Điều này làm payload lớn, dễ stale, và chỉ phân tích được snapshot đã chọn thay vì tự fetch đủ dữ liệu.
- Tool calls không xuất hiện trong trace, không có evidence ledger, không có kiểm chứng rằng insight dựa trên dữ liệu MCP.
- Endpoint tên `compile-prompt` không còn phản ánh behavior vì backend đã sinh luôn `insights`.

## 3. Goals

- Chuyển `insights.py` thành router mỏng gọi `InsightAgentService`.
- Agent bắt buộc dùng MCP tools thật để lấy dữ liệu trước khi trả lời.
- Redesign theo breaking-change trong feature branch: bỏ khái niệm `compile-prompt` khỏi Smart Dashboard insight path.
- FE chỉ gửi scope/filter/date/view/metric; backend tự lấy evidence qua MCP.
- Không còn nhúng bảng dữ liệu thô hoặc chuỗi "required MCP sequence" vào prompt người dùng.
- Mọi MCP call phải có auth/RBAC, trace metadata, tool input/output audit.
- Output vẫn là Markdown tiếng Việt, 200-300 từ, có action tags để FE render deep link/action button.

## 4. Non-Goals

- Không redesign visual layout Smart Dashboard trong spec này; chỉ redesign data/API/runtime cho insight card.
- Không thay thế agent chat stream `/api/v2/stream`.
- Không thực hiện write action như pause, edit budget, queue publish trong insight card.
- Không giữ Langfuse/local prompt compiler làm đường chính cho insight card.

## 5. Proposed Architecture

```mermaid
sequenceDiagram
    participant FE as Smart Dashboard FE
    participant Router as insights.py
    participant Service as InsightAgentService
    participant Agent as Insight Agent Loop
    participant MCP as Dashboard MCP Tools
    participant LLM as Anthropic Messages API

    FE->>Router: POST /insights/generate, no raw rows
    Router->>Service: validated request + user + bearer token
    Service->>Agent: compact task envelope
    Agent->>LLM: system + task + tool schemas
    LLM->>Agent: tool_use
    Agent->>MCP: allowed MCP tool call
    MCP-->>Agent: tool_result
    Agent->>LLM: tool_result evidence
    LLM-->>Agent: final Markdown
    Service-->>Router: insights + tool_calls + evidence_summary
    Router-->>FE: response
```

### 5.1 Backend Modules

Add in `p25003_the_creator_report_api`:

- `src/dashboard/services/insight_agent_service.py`
- `src/dashboard/services/insight_mcp_executor.py`
- `tests/dashboard/test_insight_agent_service.py`
- `tests/dashboard/test_insight_mcp_executor.py`

Modify:

- `src/dashboard/routers/insights.py`
- `tests/dashboard/test_insights_and_compat.py`
- `src/lib/hooks/use-api-smart-dashboard.ts`
- `src/features/smart-dashboard/components/SmartCreativeAnalysis.tsx`
- `src/features/smart-dashboard/hooks/use-card-insight.ts` if prompt-building code becomes dead code.

### 5.2 Router Contract

Canonical endpoint:

```http
POST /api/v1/dashboard/insights/generate
```

Remove or stop using the old endpoint in the same feature:

```http
POST /api/v1/dashboard/insights/compile-prompt
```

Target behavior for the old endpoint during development:

- Delete the route and update FE tests.
- If a local bridge is used while coding, it must not be merged.

Request DTO:

```ts
interface InsightAgentRequestDto {
  instanceId?: string;
  viewType: "campaign" | "adset" | "ad";
  metricPreset?: "cpi" | "roas";
  filters: {
    game?: string;
    geo?: string;
    platform?: string;
  };
  date_range: {
    from: string;
    to: string;
  };
}
```

Response DTO:

```ts
interface InsightAgentResponseDto {
  success: boolean;
  insights: string;
  trace_id?: string;
  tool_calls: {
    name: string;
    status: "success" | "error";
    duration_ms?: number;
  }[];
  evidence_summary: {
    accounts_scanned: number;
    campaign_rows: number;
    adset_rows: number;
    ad_rows: number;
    partial_failures: number;
  };
}
```

Frontend API hook should be renamed from `compilePromptApi` to `generateInsightApi`.

### 5.3 Agent Runtime

Use a bounded one-shot agent loop, not the SSE chat router.

Reason: insight cards need a synchronous response body and should not create chat sessions/messages. The implementation can reuse concepts from `src/agent_sdk_v2/agents/qa_agent_native.py`: Anthropic Messages API with `tools`, loop over `tool_use`, execute allowed tool, feed back `tool_result`, then return final text.

Runtime constraints:

- Max rounds: `6`
- Max output tokens: `4096`
- Max MCP calls per request: configurable, default `30`
- Max accounts scanned: configurable, default `20`
- Page size for performance tools: `500`
- Date range cap: `90` days unless product explicitly raises it.

Agent input should be a compact task envelope:

```json
{
  "task": "smart_dashboard_insight",
  "view_type": "campaign",
  "metric_preset": "cpi",
  "filters": { "game": "cacheta_br", "geo": "VN", "platform": "ios" },
  "date_range": { "from": "2026-02-19", "to": "2026-03-05" },
  "output_contract": "Vietnamese Markdown, 200-300 words, include action tags"
}
```

The system prompt stays small and only defines role, output format, and evidence rules. It must not contain raw dashboard rows.

### 5.4 MCP Tool Allowlist

MVP should use the existing Dashboard MCP surface because it matches current Smart Dashboard data and supports Facebook/Google account fan-out.

Allowed tools:

- `ua_list_ad_accounts`
- `ua_dashboard_get_performance`
- `ua_dashboard_get_performance_daily`
- `ua_dashboard_get_overall_summary`
- `ua_dashboard_get_breakdown`
- `ua_get_available_dimensions`

MCP account discovery contract for this module:

- `ua_list_ad_accounts` must be RBAC-filtered by caller identity.
- `admin`: can list all available account IDs.
- `non-admin`: can list only IDs in `manage_accounts`.
- Response shape remains grouped by provider:
  - `facebook: string[]`
  - `google: string[]`

MCP performance tool contract for this module:

- `ua_dashboard_get_performance.ad_account_id`: `string | string[] | null` (optional)
- `ua_dashboard_get_performance_daily.ad_account_id`: `string | string[] | null` (optional)
- `ad_account_id = null` or omitted: query all authorized accounts in caller scope.
- `ad_account_id = string`: single-account compatibility mode.
- `ad_account_id = string[]`: multi-account mode in one tool call.
- Response shape stays unchanged: `{ metadata, items }` as a flat merged list.

Default fetch plan:

1. Optionally call `ua_list_ad_accounts` to discover caller-scoped accounts.
2. Build `ad_account_id` argument:
   - selected subset exists -> pass `string[]`
   - no subset -> omit `ad_account_id`
3. Call `ua_dashboard_get_performance` once for requested `viewType`.
4. Follow pagination until `metadata.has_more = false`.
5. Call `ua_dashboard_get_performance_daily` only for trend/fatigue claims.
6. Fetch hierarchy evidence only when needed for recommendation justification.

The model may decide which optional evidence to fetch, but the service must enforce a hard evidence gate: final output is accepted only after at least one successful performance MCP call for the requested `viewType`.

### 5.5 MCP Execution Strategy

Preferred production path:

- Call the mounted MCP server through its HTTP transport at `/dashboard/mcp`.
- Forward the incoming Bearer token.
- Forward `X-Langfuse-User-Id`, `X-Langfuse-Session-Id`, and W3C trace context when available.
- Let `McpBearerAuthMiddleware` and `TraceUserContextMiddleware` enforce auth and produce tool traces.

Test/dev fallback:

- Provide an in-process executor with fake tool handlers.
- Tests should not require a live MCP HTTP server.

Avoid calling `DashboardService` directly from the agent path. Direct service calls recreate the old API behavior and lose the guarantee that the agent used MCP tools.

## 6. Output Rules

The final Markdown must:

- Use Vietnamese professional UA style.
- Stay around 200-300 words.
- Include executive summary, performance audit, and concrete actions.
- Not dump raw tables.
- Include entity action tags when recommending action:
  - Campaign: `[campaign: <campaign_id>]`
  - Adset: `[adset: <adset_id>,budget: <budget>,status: <status>]`
- Mention partial data only when MCP calls fail for some accounts.

The final Markdown must not:

- Claim a trend without daily or period-comparison evidence.
- Invent campaign/adset/ad IDs.
- Recommend write actions as already executed.
- Expose tool JSON verbatim.

## 7. Tracing And Observability

Trace name:

```text
smart_dashboard_insight_agent
```

Trace metadata:

- `instance_id`
- `view_type`
- `metric_preset`
- `filters`
- `date_from`
- `date_to`
- `accounts_scanned`
- `tool_call_count`
- `partial_failures`
- `agent_model`

Each MCP call should record:

- tool name
- redacted input
- duration
- success/error
- row count or metadata summary

Response should include `trace_id` for FE support/debug.

## 8. Security

- Keep `instanceId` regex validation from current `insights.py`.
- Only expose read-only MCP tools in the insight agent.
- Set request DTO `extra="forbid"` so stale FE payloads with `campaignData/adsetData/adData` fail fast during development.
- Use the caller Bearer token for MCP calls so existing game/account RBAC applies.
- Reject requests without auth context in production.
- Enforce date range and pagination caps at service level, independent of model behavior.
- If `geo` is unsupported by a tool, the agent may use it only as context and must not pretend it was a first-class MCP filter.

## 9. Implementation Plan

Phase 0: MCP contract upgrade (prerequisite)

- Update `ua_list_ad_accounts` to enforce RBAC filtering:
  - non-admin -> intersect DB-discovered IDs with `manage_accounts`
  - admin -> keep full list
- Update `ua_dashboard_get_performance` and `ua_dashboard_get_performance_daily` signatures to accept `ad_account_id: string | string[] | null`.
- Add argument normalization rules (`string`, comma-string, list, null/omitted).
- Keep response schema unchanged (`metadata`, `items`) to avoid FE/agent parser churn.
- Keep `ua_dashboard_get_performance_group` and `ua_dashboard_get_performance_breakdown` as single-account in this phase.

Phase 1: Backend agent foundation

- Rename the route-level DTOs from `CompilePrompt*` to `InsightAgent*`.
- Add `InsightAgentService` and `InsightMcpExecutor`.
- Add the canonical `POST /api/v1/dashboard/insights/generate` endpoint.
- Remove direct backend LLM call from `insights.py`; the router should only validate, authorize, call service, and return DTO.
- Delete `compile-prompt` before merge. If a temporary alias is needed while FE is being changed, mark it with a TODO and remove it in Phase 3.

Phase 2: Tool-first runtime

- Implement the Anthropic tool loop with allowlisted MCP tools.
- Make multi-account performance call the default path (no per-account fanout loop in agent layer).
- Add evidence gate: no successful performance MCP call means no final insight.
- Add row compaction before tool results are sent back to the model.
- Add trace spans and tool call summaries.

Phase 3: Frontend cleanup

- Stop sending `campaignData/adsetData/adData` from `SmartCreativeAnalysis`.
- Replace `compilePromptApi` with `generateInsightApi`.
- Delete unused `buildInsightPrompt` and SSE insight runtime code if no other caller remains.
- Keep local cache invalidation based on filters/date/viewType/metricPreset.

Phase 4: Delete prompt compiler path

- Delete `DEFAULT_PROMPT_TEMPLATE` from `insights.py`.
- Delete or quarantine `insight_prompt_service.py` tests that only validate template interpolation.
- Remove any assertion that checks `compiled_prompt` contents.
- Keep Langfuse tracing, but stop using Langfuse prompt templates for this feature.

## 10. Test Plan

Backend unit tests:

- Invalid `instanceId` still returns `400`.
- `ua_list_ad_accounts` returns full list for admin.
- `ua_list_ad_accounts` returns only `manage_accounts` for non-admin.
- `ua_list_ad_accounts` returns empty arrays for non-admin with no account scope.
- `ua_dashboard_get_performance` accepts `ad_account_id` as string, string[], comma-string, and null/omitted.
- `ua_dashboard_get_performance_daily` mirrors the same multi-account input behavior.
- Agent rejects final output when no performance MCP call occurred.
- Agent paginates `ua_dashboard_get_performance` until complete.
- Agent handles partial account failure and returns `partial_failures > 0`.
- Tool allowlist blocks write or unknown tools.
- Request rejects legacy raw-row fields.
- Response returns `success`, `insights`, `trace_id`, `tool_calls`, and `evidence_summary`.

Backend integration tests:

- With fake MCP transport, verify performance tool call sequence is valid with and without a prior `ua_list_ad_accounts` call.
- Verify agent does not loop per account when `ad_account_id` list is available (one performance call per view/page, not per account).
- With fake Anthropic stream, verify `tool_use -> tool_result -> final text` loop.
- Verify auth headers and trace headers are forwarded to MCP transport.

Frontend tests:

- `generateInsightApi` sends only filters/date/viewType/metricPreset.
- `SmartCreativeAnalysis` renders `insights` and does not reference `compiled_prompt`.
- Cached insights still invalidate on filters/date/viewType/metricPreset changes.

## 11. Risks

- Query payload can grow in a single multi-account call and increase DB pressure. Mitigation: account/page caps, row compaction, and optional account batching guard.
- Latency can rise on wide scope + deep pagination windows. Mitigation: enforce date range cap, page size cap, and max pages per insight request.
- Tool output can exceed model context. Mitigation: executor summarizes rows before feeding tool results back to the model.
- Model may skip tools. Mitigation: evidence gate rejects final output and retries once with a tool-required correction.
- HTTP MCP self-call can be operationally fragile if base URL/auth is misconfigured. Mitigation: explicit health check at startup and in-process fake executor for tests.
- Existing prompt tests will be deleted or rewritten around tool-call/evidence assertions.

## 12. Acceptance Criteria

- A Smart Dashboard insight request produces at least one successful MCP tool call in trace.
- FE receives `insights` without sending raw top rows.
- Langfuse trace shows parent insight agent trace and child MCP tool spans.
- `ua_list_ad_accounts` never returns out-of-scope IDs for non-admin users.
- MCP performance tools accept `ad_account_id` as `string | string[] | null` without changing response shape.
- Output includes valid entity tags when recommending campaign/adset actions.
- `SmartCreativeAnalysis` calls `/insights/generate`, not `/insights/compile-prompt`.
- Agent layer does not fan out one MCP performance call per account by default.
- No prompt-only generation path remains in the Smart Dashboard insight card.
