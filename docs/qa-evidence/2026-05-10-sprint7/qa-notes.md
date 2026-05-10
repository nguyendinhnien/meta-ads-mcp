# Sprint 7 — QA Evidence

Branch: `feat/sprint7-agent-object-chat`
Last commit at handoff: <fill commit SHA when QA starts>
Date captured: <YYYY-MM-DD>
QA owner: <name>

## Manual capture checklist

Capture these artifacts into this directory and tick boxes:

- [ ] `request-snapshot-daily_ua_manager.json` — DevTools Network → POST `/api/v2/agent/chat/stream` with Daily UA Manager active. Copy as JSON. Verify URL contains `?agent=daily_ua_manager` and body contains `workspace_code`, `ad_account_id`, `game_id`, `campaign_ids`, `metric_window`.
- [ ] `request-snapshot-budget_autopilot.json` — same procedure with Budget Autopilot.
- [ ] `request-snapshot-creative_testing.json` — same procedure with Creative Testing (this agent typically also needs `metric_window`).
- [ ] `request-snapshot-generalist.json` — chip removed (back to Generalist). URL must still contain `?agent=generalist`.
- [ ] `screenshot-agent-chip.png` — composer with chip "Daily UA Manager" visible.
- [ ] `screenshot-context-chips.png` — 4 scope chips (Workspace / Game / Ad Account / Campaign or partial subset).
- [ ] `screenshot-discovery-drawer.png` — drawer with 4 cards (purpose, needs, boundary, Use in chat / Schedule).
- [ ] `screenshot-schedule-modal-disabled.png` — Submit greyed, hover tooltip "Đang chờ BE schedule API…" captured.
- [ ] `screenshot-unknown-agent-fallback.png` — bubble error + inline "Chuyển sang Generalist" button. Trigger by sending with an agent id BE doesn't recognise (e.g. monkey-patch the chip's stored id to `not_a_real_agent`, then send).

## BE field acceptance verification

For each `request-snapshot-*.json`, attach a short note here confirming whether BE consumes the new fields (read BE log for the corresponding turn):

| Field          | Status (consumed / ignored / unknown) | Note |
|----------------|---------------------------------------|------|
| `workspace_code` | consumed (existing) | — |
| `ad_account_id`  | consumed (existing) | — |
| `game_id`        | <fill>              | <link BE log line> |
| `campaign_ids`   | <fill>              | <link BE log line> |
| `metric_window`  | <fill>              | <link BE log line> |

If any new field is silently ignored, this is the BE follow-up tracked in Linear UA-platforms (see ticket below).

## Cypress smoke run

Run: `pnpm cypress run --spec cypress/e2e/sprint7-agent-objects.cy.ts`

- [ ] Case A (agent select routes ?agent=daily_ua_manager) — pass
- [ ] Case B (scope chips persist + cascade clear) — pass
- [ ] Case C (schedule modal disabled state) — pass

If a fixture id (`act_meta_brl_main`) needs adjustment to match the test workspace's `manageAdAccounts`, update the spec and re-run.

## Linear ticket — BE follow-up

Created in project `UA-platforms`: **[NIE-37](https://linear.app/niennd/issue/NIE-37/be-sprint-7-follow-up-agent-context-fields-schedule-crud)** — `[BE] Sprint 7 follow-up — agent context fields + schedule CRUD` (priority: High).

Body archived for reference:

```markdown
## Sprint 7 FE đã ship

Repo p25002_the_creator branch `feat/sprint7-agent-object-chat`,
commit <hash>, MR #<number>.

Spec: docs/superpowers/specs/2026-05-10-sprint7-agent-object-chat-design.md
Plan: docs/superpowers/plans/2026-05-10-sprint7-agent-object-chat.md

## FE expects BE to accept (priority HIGH)

Top-level fields FE now sends in `/api/v2/agent/chat/stream` body — confirm BE consumes them and document the filter logic:

- `workspace_code` (existing ✅)
- `ad_account_id` (existing ✅)
- `game_id` (NEW)
- `campaign_ids` (NEW)
- `metric_window`: `{ preset: 'yesterday'|'last_7d'|'last_14d'|'last_30d', timezone: string }` (NEW)

If BE silently drops any of these (FastAPI `extra='ignore'`), specialist agents will not actually scope-filter as the chip implies.

## FE expects BE to ship Sprint 8 (priority HIGH)

Schedule CRUD endpoints (BE-04):

- POST /v1/schedules
- GET  /v1/schedules?agent_id=<id>
- PATCH /v1/schedules/{id}  (active toggle)
- DELETE /v1/schedules/{id}

Body shape FE expects: see `ScheduleSpec` in `src/lib/types/agent-objects.ts`.

Scheduled run output (BE-05): recommend writing to chat session inbox with `role=system` and `metadata.scheduled_run = { agent_id, run_time, trace_id }`.

## Sprint 9+ (not blocking Sprint 7)

- BE-01 dynamic agent catalog endpoint
- BE-08 trace_id always-on response
- BE-07 cross-workspace target detection (existing redirect flow holds for now)
```

## Open issues found in QA

- 

## Sign-off

Signed-off-by: <PM/QA name>
Date: <YYYY-MM-DD>
