# UA Dashboard MCP — Front-end Integration Guide

MCP server for UA ROAS Dashboard analytics, accessible via HTTPS at:

```
https://ua-booster-reporter-api.zingplay.com/dashboard/mcp/
```

## Authentication

All requests require an **RS256 JWT bearer token** in the `Authorization` header.

```
Authorization: Bearer <your-jwt-token>
```

JWT claims used by the server:

- `permission.admin` → admin flag (sees all games)
- `management.games` → authorized game IDs
- `management.ad_accounts` → manageable ad account IDs

Request a token from a team admin. If `AUTH_JWT_PUBLIC_KEY_BASE64` is not set on the server, auth is disabled (dev only).

---

## How to Call Tools (HTTPS)

All requests use **JSON-RPC 2.0** over HTTP POST with SSE streaming.

### Required Headers

```
Content-Type: application/json
Accept: text/event-stream
Authorization: Bearer <your-jwt-token>
```

### Request Format

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "<tool_name>",
    "arguments": { ... }
  }
}
```

### Example: fetch with JavaScript

```js
const MCP_URL = "https://ua-booster-reporter-api.zingplay.com/dashboard/mcp/";

async function callMcpTool(toolName, args, token) {
  const response = await fetch(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: toolName, arguments: args },
    }),
  });

  return response; // SSE stream
}

// Example: list games
callMcpTool("ua_list_games", {}, jwtToken);
```

---

## Tools Reference

### Discovery Tools (no date range needed — use these first)

#### `ua_list_games`

List available game names. Non-admin users see only authorized games.

**Arguments:** none

**Returns:** `{ "games": ["Game A", "Game B", ...] }`

---

#### `ua_list_ad_accounts`

List ad account IDs grouped by provider.

**Arguments:** none

**Returns:** `{ "facebook": [...], "google": [...] }`

---

#### `ua_get_available_dimensions`

Get available platforms, date range, and months for a game.

**Arguments:**

| Name   | Type   | Required | Description          |
| ------ | ------ | -------- | -------------------- |
| `game` | string | yes      | Game name or game ID |

**Returns:** `{ game, date_range: { earliest, latest }, available_months, platforms }`

---

#### `ua_list_entities`

List campaigns, adsets, or ads with parent hierarchy.

**Arguments:**

| Name            | Type   | Required | Description                              |
| --------------- | ------ | -------- | ---------------------------------------- |
| `ad_account_id` | string | yes      | Ad account ID                            |
| `game`          | string | yes      | Game name or game ID                     |
| `target_type`   | string | yes      | `"campaign"` \| `"adset"` \| `"ad"`      |
| `search_name`   | string | no       | Case-insensitive substring filter        |
| `status`        | string | no       | `"ACTIVE"` \| `"PAUSED"` \| `"ARCHIVED"` |
| `limit`         | int    | no       | Default 50                               |

**Returns:** `{ target_type, total, items: [{ id, name, status, ad_account_id, provider, ...parent_fields }] }`

---

### Dashboard Tools (require `start_date` + `end_date` in `YYYY-MM-DD`)

#### `ua_dashboard_get_overall_summary`

Overall ROAS summary with period-over-period comparison.

**Arguments:**

| Name         | Type               | Required | Description                                         |
| ------------ | ------------------ | -------- | --------------------------------------------------- |
| `start_date` | string             | yes      | `YYYY-MM-DD`                                        |
| `end_date`   | string             | yes      | `YYYY-MM-DD`                                        |
| `game`       | string \| string[] | no       | Game name/ID or list. Omit for all authorized games |
| `platform`   | string             | no       | `"iOS"` \| `"Android"`                              |

**Returns:** `{ summary: { spend, cpd, roas_0/1/3/7/15/30, comparisons }, daily_metrics, filters_applied }`

---

#### `ua_dashboard_get_breakdown`

Breakdown by geography and channel.

**Arguments:** same as `get_overall_summary`

**Returns:** `{ geo_breakdown: { country_code: [daily_metrics] }, channel_breakdown: { media_source: [daily_metrics] }, filters_applied }`

---

#### `ua_dashboard_get_performance`

Paginated campaign/adset/ad performance metrics.

**Arguments:**

| Name            | Type               | Required | Description                                                |
| --------------- | ------------------ | -------- | ---------------------------------------------------------- |
| `start_date`    | string             | yes      | `YYYY-MM-DD`                                               |
| `end_date`      | string             | yes      | `YYYY-MM-DD`                                               |
| `ad_account_id` | string             | yes      | Ad account ID                                              |
| `target_type`   | string             | no       | `"campaign"` \| `"adset"` \| `"ad"` (default `"campaign"`) |
| `game`          | string \| string[] | no       | Game name/ID or list                                       |
| `platform`      | string             | no       | `"iOS"` \| `"Android"`                                     |
| `search_name`   | string             | no       | Name substring filter                                      |
| `page`          | int                | no       | Default 1                                                  |
| `page_size`     | int                | no       | Default 50, max 500                                        |
| `sort_by`       | string             | no       | Field name (e.g. `spend_roas`, `roas_7`)                   |
| `sort_order`    | string             | no       | `"asc"` \| `"desc"` (default `"desc"`)                     |

**Returns:** `{ metadata: { total, page, page_size, total_pages, has_more, next_page }, items: [...] }`

---

#### `ua_dashboard_get_performance_daily`

Performance with daily breakdown per entity.

**Arguments:** same as `get_performance` (without `sort_by` / `sort_order`)

**Returns:** `{ metadata, items: [{ id, name, daily_metrics: [{ date, spend, installs, ... }] }] }`

---

#### `ua_dashboard_get_performance_group`

Aggregate custom groups of entity IDs.

**Arguments:**

| Name            | Type               | Required | Description                                      |
| --------------- | ------------------ | -------- | ------------------------------------------------ |
| `start_date`    | string             | yes      | `YYYY-MM-DD`                                     |
| `end_date`      | string             | yes      | `YYYY-MM-DD`                                     |
| `ad_account_id` | string             | yes      | Ad account ID                                    |
| `groups`        | array              | yes      | `[{ group_name: string, target_ids: [string] }]` |
| `target_type`   | string             | no       | Default `"campaign"`                             |
| `game`          | string \| string[] | no       | Game name/ID or list                             |
| `platform`      | string             | no       | `"iOS"` \| `"Android"`                           |

**Returns:** `{ results: [{ group_id, group_name, group_type, group_status, target_ids, group_metrics, daily_metrics }], total_groups }`

---

#### `ua_dashboard_get_performance_breakdown`

Hierarchical parent→child performance breakdown.

**Arguments:**

| Name               | Type     | Required | Description                                       |
| ------------------ | -------- | -------- | ------------------------------------------------- |
| `start_date`       | string   | yes      | `YYYY-MM-DD`                                      |
| `end_date`         | string   | yes      | `YYYY-MM-DD`                                      |
| `ad_account_id`    | string   | yes      | Ad account ID                                     |
| `group_level`      | string   | yes      | Parent level: `"campaign"` \| `"adset"` \| `"ad"` |
| `breakdown_level`  | string   | yes      | Child level (must differ from `group_level`)      |
| `group_member_ids` | string[] | yes      | Parent entity IDs to break down                   |

**Returns:** `{ breakdown_config, member_metrics: [...], breakdown_metrics: [...] }`

---

## Available Metrics

| Category         | Metrics                                                         |
| ---------------- | --------------------------------------------------------------- |
| Volume           | `spend`, `installs`, `impressions`, `clicks`                    |
| Cost             | `cpd`, `cpi`, `cpm`                                             |
| Performance      | `ctr`, `cti`                                                    |
| ROAS             | `roas_0`, `roas_1`, `roas_3`, `roas_7`, `roas_15`, `roas_30`    |
| Conversion value | `cv_0`, `cv_1`, `cv_3`, `cv_7`, `cv_15`, `cv_30`                |
| Revenue per day  | `arpd_0`, `arpd_1`, ..., `arpd_30`                              |
| Spend variants   | `spend_cpi` (raw provider spend), `spend_roas` (cutoff-aligned) |

Metric windows (0, 1, 3, 7, 15, 30) = days of accumulated cohort revenue.

---

## Recommended Query Flow

```
1. ua_list_games                          → get available games
2. ua_get_available_dimensions(game)      → get date range & platforms
3. ua_list_ad_accounts                    → get ad account IDs
4. ua_dashboard_get_overall_summary(...)  → overall ROAS
5. ua_dashboard_get_performance(...)      → drill into campaigns
```

---

## Troubleshooting

| Symptom              | Cause                   | Fix                                               |
| -------------------- | ----------------------- | ------------------------------------------------- |
| `401 Unauthorized`   | Expired/missing token   | Get new token from team admin                     |
| Tools not responding | Server unreachable      | Check server status or health endpoint            |
| `Access denied`      | Token lacks game access | Use `ua_list_games` to see authorized games       |
| Empty results        | No data in date range   | Use `ua_get_available_dimensions` for valid dates |
