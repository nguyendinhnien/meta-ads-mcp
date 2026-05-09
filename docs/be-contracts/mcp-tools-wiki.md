# BE contract — Agent V2 MCP tools wiki

FE feature: read-only catalog at `/knowledge/mcp-tools` documenting the MCP
tools that Agent V2 exposes. First scope: `analysis` + `metric` groups.

FE ships against a local fixture (`src/lib/fixtures/mcp-tools-mock.ts`)
gated by `NEXT_PUBLIC_MCP_TOOLS_MOCK=1`. Once BE ships the endpoint below,
unset the env var (or leave default-undefined) and the FE will hit the real
endpoint with no further code change.

## Endpoint

```
GET {tracking-base}/api/v2/agent/mcp-tools
GET {tracking-base}/api/v2/agent/mcp-tools?group=analysis
GET {tracking-base}/api/v2/agent/mcp-tools?group=metric
```

Auth: standard UA platform auth (the same axios instance the FE already
uses — no new token flow).

### Query params

| name  | type   | required | values             |
|-------|--------|----------|--------------------|
| group | string | no       | `analysis`, `metric` (single value) |

When `group` is omitted, return tools for ALL supported groups in the same
shape (FE filters client-side).

### Response — success

```json
{
  "result": "success",
  "data": [
    {
      "name": "mcp__analysis__rank_creatives",
      "description": "Xếp hạng creatives theo CPI / CTR / install volume...",
      "group": "analysis",
      "version": "v2.3.1",
      "inputSchema": {
        "type": "object",
        "required": ["adAccountId", "windowDays"],
        "properties": {
          "adAccountId": {
            "type": "string",
            "description": "ID ad account FB/TikTok."
          },
          "windowDays": {
            "type": "integer",
            "description": "Số ngày lookback (1..30).",
            "default": 7
          }
        }
      }
    }
  ]
}
```

`unwrapList` on the FE accepts either flat envelope `{ result, data: [...] }`
or `{ data: { records: [...] } }`. Either is fine but flat `data` is
preferred for consistency with the metrics catalog endpoint.

### Response — error

```json
{ "result": "error", "error": { "code": "...", "description": "..." } }
```

FE surfaces `error.description` (or generic toast fallback) and renders an
empty list.

### Field semantics

- `name` — full MCP tool identifier as registered in Agent V2 (e.g.
  `mcp__analysis__rank_creatives`). Must be stable; FE keys list rows on it.
- `description` — Vietnamese, 1–2 sentences, end-user readable.
- `group` — `"analysis" | "metric"` for this iteration. Future groups
  (composer, campaign, ...) will piggyback on the same endpoint when added.
- `version` — optional Agent V2 build tag. FE displays it in a small
  monospace cell; if omitted it shows `—`.
- `inputSchema` — JSON-Schema-7 shaped object. FE only reads
  `properties` (keyed by param name), `required[]`, and per-param fields:
  `type`, `enum`, `description`. Other JSON Schema keywords are ignored.

### Acceptance criteria

1. Endpoint returns ≥ all Agent V2 tools currently registered under
   groups `analysis` and `metric` (BE owner audits the registry).
2. `inputSchema` for every tool contains at least
   `{ type: "object", properties, required }`.
3. Standard UA auth — no new token / CORS work needed on the FE side.
4. With `NEXT_PUBLIC_MCP_TOOLS_MOCK` unset, the FE list at
   `/knowledge/mcp-tools` populates from the live endpoint and the mock
   banner disappears.

### Out of scope (future tickets)

- Output schema, examples, “when to use” narrative.
- Other groups beyond analysis + metric.
- Write endpoints (this is read-only wiki).
- Per-tenant filtering.
