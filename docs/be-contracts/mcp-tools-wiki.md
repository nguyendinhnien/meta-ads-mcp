# BE contract — Agent V2 MCP tools wiki

FE feature: read-only catalog at `/knowledge/mcp-tools` documenting the MCP
tools that Agent V2 exposes. First scope: `analysis` + `metric` groups.

BE endpoint is live (NIE-35); FE calls it directly via the standard axios
instance.

## Endpoint

```
GET {base}/api/v2/agent/mcp-tools
GET {base}/api/v2/agent/mcp-tools?group=analysis
GET {base}/api/v2/agent/mcp-tools?group=metric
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
- `outputSchema` — optional JSON-Schema-7 object describing the tool response shape.
  Wave 1: 5 `mcp__campaign__*` tools. Top-level keys: `type`, `title`, `description?`,
  `required`, `properties`, `$defs`, `examples`. `properties` values use `$ref` pointers
  into `$defs` or `{ type: "array", items: { $ref } }`. `examples[0]` is a synthetic
  sample response payload. `trace_id` is BE runtime metadata — not part of the schema.

### Acceptance criteria

1. Endpoint returns ≥ all Agent V2 tools currently registered under
   groups `analysis` and `metric` (BE owner audits the registry).
2. `inputSchema` for every tool contains at least
   `{ type: "object", properties, required }`.
3. Standard UA auth — no new token / CORS work needed on the FE side.
4. The FE list at `/knowledge/mcp-tools` populates from this live endpoint.

### Out of scope (future tickets)

- “When to use” narrative.
- Wave 2: `outputSchema` for remaining 14 tools (pending FE Wave 1 sign-off).
- Other groups beyond analysis + metric.
- Write endpoints (this is read-only wiki).
- Per-tenant filtering.
