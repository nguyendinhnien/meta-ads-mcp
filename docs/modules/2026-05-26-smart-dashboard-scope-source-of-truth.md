# Smart Dashboard Scope Source Of Truth

Date: 2026-05-26

This note records the production finding behind the Smart Dashboard game-to-ad-account scope refactor. Use this as the source of truth before changing `V2ScopeProvider`, `SmartDashboardPage`, or `scope-resolution.ts`.

## Decision

Smart Dashboard must build game and ad-account scope from Creator-owned data:

1. JWT/auth user `management` block: entitlement boundary for workspaces, games, and ad accounts.
2. Creator game catalog from `/v1/general/data`: maps numeric game ids to display/app names.
3. Creator team workspaces from `/v1/workspaces/?limit=9999&position=team`: maps games to workspace-managed ad accounts.

Reporter `/api/v1/auth/me` `cross_workspace_scope` is useful as an additional scope source, but it is not the complete source of truth for Smart Dashboard game filtering.

## Why

Production showed that relying only on reporter `cross_workspace_scope.games` can hide valid game/workspace/account mappings. The concrete failure was filtering Smart Dashboard by `tongits_ph`: the UI had no usable ad-account list even though Creator workspace data had valid mappings.

The bug was not a frontend hardcode problem. `tongits_ph = 103` comes from Creator `/v1/general/data`, where `AppNameID = "103"` and `AppName = "tongits_ph"`.

## Real Production Finding

Given the production JWT/auth payload:

- Top-level `manage_games`: `129`, `191`, `479`, `611`
- `management.games`: contains `103`
- `management.workspaces`: 11 workspaces
- `management.ad_accounts`: 18 ad accounts

Product confirmed `129`, `191`, and `611` are deprecated and should not drive Smart Dashboard game visibility by themselves.

### JWT/Auth Payload Scope Snapshot

Do not store the raw JWT. The decoded production payload used for this finding had these scope fields:

```json
{
  "manage_games": ["129", "191", "479", "611"],
  "manage_ad_accounts": [],
  "workspaces": [],
  "management": {
    "workspaces": [
      "workspace_xd6ydywv6xk6wgyth9r5wson7",
      "workspace_qf2wpt3c03htz05sd30rlry4n",
      "workspace_axxyprad42pekvn8l7k8g8qsc",
      "workspace_79u53vhrz85z2fh023es3z6cg",
      "workspace_fmaas4ufj8unk2zf8ebr1vuqf",
      "workspace_vn1msvo1fxe70jwlnh69k271c",
      "workspace_vab692xkbcsw9wxxbxbbh5q01",
      "workspace_csduaulfx7f7qiwmdair1jhd5",
      "workspace_y9b221qrqtcp5emq4js9ad4f3",
      "workspace_cbhhcexodijiim5ouiik0m8hw",
      "workspace_jzo0wkkfqn86u6w45v9jjk2gt"
    ],
    "ad_accounts": [
      "301031781327416",
      "828780661254624",
      "3083022490",
      "2390748077972547",
      "469967859509040",
      "3102516639949659",
      "1178623487681698",
      "318069082699011",
      "1302547865043581",
      "909126925025279",
      "1178623487681698",
      "1764529440381016",
      "8734092244",
      "736305186987829",
      "2099905516691475",
      "2810029819239748",
      "447959025691993",
      "1203752161526049"
    ],
    "games": [
      "479",
      "113",
      "103",
      "480",
      "202",
      "610",
      "522",
      "45",
      "103",
      "450",
      "653",
      "638",
      "639",
      "612",
      "648",
      "87",
      "13",
      "522",
      "632",
      "579",
      "579",
      "450",
      "126",
      "134",
      "479",
      "155",
      "197",
      "533",
      "645",
      "614",
      "103",
      "354"
    ]
  }
}
```

Notes:

- `management.ad_accounts` contains a duplicate `1178623487681698`; scope builders must dedupe by id.
- `management.games` contains duplicates (`103`, `522`, `579`, `450`, `479`); scope builders must dedupe by `game_id` while preserving every workspace mapping.
- Top-level `manage_games` is not enough for Smart Dashboard because it only listed deprecated/legacy-facing ids plus `479`, while the real active `tongits_ph` entitlement was in `management.games`.

For `tongits_ph`:

- Game catalog: `103 -> tongits_ph`
- Creator workspaces with game `103`:
  - `workspace_xd6ydywv6xk6wgyth9r5wson7` (`For Dev`)
  - `workspace_qf2wpt3c03htz05sd30rlry4n` (`ZPI - MKT Automation Tool`)
  - `workspace_jzo0wkkfqn86u6w45v9jjk2gt` (`ZPI - I4A (PH)`)
- Expected raw Creator workspace scope: 6 ad accounts across those 3 workspaces.

Reporter `/api/v1/auth/me` only returned `game_id = "103"` for `workspace_xd6ydywv6xk6wgyth9r5wson7`, so reporter-only scope was incomplete for this case.

### Creator Game Catalog Snapshot

From Creator `/v1/general/data?force=true`:

| AppNameID | AppName |
| --- | --- |
| `103` | `tongits_ph` |
| `251` | `tongits_glo` |
| `477` | `tongitspro_ph` |
| `579` | `tongitstonk_us` |

This is the canonical place to resolve `103 -> tongits_ph`.

### Creator Workspace Snapshot For `tongits_ph`

From Creator `/v1/workspaces/?limit=9999&position=team`, game `103` appeared in these team workspaces:

| Workspace code | Workspace name | `manage_games` contains | Ad accounts |
| --- | --- | --- | --- |
| `workspace_xd6ydywv6xk6wgyth9r5wson7` | `For Dev` | `103` | `301031781327416`, `828780661254624`, `3083022490` |
| `workspace_qf2wpt3c03htz05sd30rlry4n` | `ZPI - MKT Automation Tool` | `103` | `2390748077972547` |
| `workspace_jzo0wkkfqn86u6w45v9jjk2gt` | `ZPI - I4A (PH)` | `103` | `447959025691993`, `1203752161526049` |

Expected Smart Dashboard account scope for `tongits_ph` from Creator data:

```json
{
  "game_id": "103",
  "app_name": "tongits_ph",
  "workspace_codes": [
    "workspace_xd6ydywv6xk6wgyth9r5wson7",
    "workspace_qf2wpt3c03htz05sd30rlry4n",
    "workspace_jzo0wkkfqn86u6w45v9jjk2gt"
  ],
  "ad_account_ids": [
    "301031781327416",
    "828780661254624",
    "3083022490",
    "2390748077972547",
    "447959025691993",
    "1203752161526049"
  ]
}
```

### Reporter Scope Comparison

From reporter `/api/v1/auth/me`:

```json
{
  "cross_workspace_scope": {
    "games": [
      {
        "game_id": "103",
        "app_name": "103",
        "scope": "active",
        "workspace_code": "workspace_xd6ydywv6xk6wgyth9r5wson7"
      },
      {
        "game_id": "579",
        "app_name": "tongitstonk_us"
      }
    ],
    "workspace_to_ad_accounts": {
      "workspace_xd6ydywv6xk6wgyth9r5wson7": [
        "301031781327416",
        "828780661254624"
      ]
    }
  }
}
```

Reporter scope was missing:

- `workspace_qf2wpt3c03htz05sd30rlry4n` for game `103`
- `workspace_jzo0wkkfqn86u6w45v9jjk2gt` for game `103`
- ad account `3083022490` under `workspace_xd6ydywv6xk6wgyth9r5wson7`

That is why reporter-only scope returned no or incomplete ad-account options for `tongits_ph` in Smart Dashboard.

## Endpoint Debug Checklist

Use the user's real JWT in `Authorization: Bearer <token>` and do not paste the token into docs, logs, or commits.

Creator API base:

```text
https://ua-booster-api.zingplay.com
```

Check:

```text
GET /v1/auth/info/
GET /v1/general/data?force=true
GET /v1/workspaces/?limit=9999&position=team
```

Reporter API base:

```text
https://ua-booster-reporter-api.zingplay.com
```

Check only as supplementary data:

```text
GET /api/v1/auth/me
```

## Implementation Rules

- Do not hardcode `tongits_ph` or any game-name-to-id mapping in frontend code.
- Do not treat top-level `manage_games` as workspace mapping. It is entitlement/legacy metadata and can contain deprecated games.
- Preserve all workspace mappings for the same game id via `workspace_codes`.
- Build friendly game names from `/v1/general/data`.
- Merge workspace-owned game/account mappings from `/v1/workspaces/?limit=9999&position=team`.
- If `userInfo.management` exists, filter merged workspaces, games, and ad accounts by it.
- Missing game-to-workspace mapping must return no ad accounts, not all accounts.
- Reporter `cross_workspace_scope` may be merged in, but must not be the only source for Smart Dashboard game/account scope.

## Current Code Owners

- `src/features/v2-scope/use-v2-scope.tsx`
  - Builds `allGameOptions`, `gameOptions`, and `adAccountOptionsByWorkspace`.
- `src/features/smart-dashboard/scope-resolution.ts`
  - Resolves selected game name to exact ad accounts.
- `src/features/smart-dashboard/SmartDashboardPage.tsx`
  - Applies resolved ad-account options to Smart Dashboard cards.
- `src/features/smart-dashboard/components/SmartFilterBar.tsx`
  - Displays searchable/recent game picker based on `allGameOptions`.

## Regression Tests

Keep these cases covered:

- `tongits_ph` resolves as `game_id = "103"`.
- Reporter scope incomplete for `103`, Creator team workspaces complete it.
- Duplicate/shared game ids preserve every workspace in `workspace_codes`.
- Missing mapping does not fallback to all ad accounts.
