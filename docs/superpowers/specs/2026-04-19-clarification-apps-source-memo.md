# Memo to BE — Clarification `options_source: "apps"` + goal filter

**Date:** 2026-04-19
**From:** FE (UA Companion)
**To:** BE (UA Agent)
**Status:** Proposal — waiting for BE ack before FE wires resolver branch

---

## 1. Why

The composer form already enforces goal × app.haveEvent cross-validation (legacy rule from `campaign-creator/update-campaign.tsx`: non-`APP_INSTALLS` goals require `app.haveEvent === 1`). Commit `dbcb2c23` wired this into the composer so users can't pick an AEO/VEO goal then pick an app that has no FB event tracking.

When the agent raises a clarification for app selection (via `mcp__campaign__raise_clarification`), the same rule should apply. Right now it can't, because the clarification contract doesn't know about apps as a catalog source and doesn't know about the optimization goal the user already picked.

## 2. What FE needs from BE

Extend `raise_clarification` tool schema with:

### 2.1 New `options_source` enum value: `"apps"`

FE will resolve the option list from `keys.apps` (same store the composer reads), projected to `{id: appCode, label: "{name} ({platform})"}`.

### 2.2 Extended `filter_by` on sub-question context

```jsonc
{
  "question_id": "app",
  "question": "Chọn app để chạy campaign",
  "widget": "choice",
  "options_source": "apps",
  "context": {
    "field": "campaigns[*].app_code",
    "filter_by": {
      "optimization_goal": "OUTCOME_APP_PROMOTION"   // NEW
      // or any other goal key BE wants to gate on;
      // FE reads as string, matches against app.haveEvent rule
    }
  }
}
```

Rule FE applies:
- `optimization_goal === "APP_INSTALLS"` (MAI) → show all active apps.
- `optimization_goal` is anything else (AEO / VEO / …) → drop apps whose `haveEvent !== 1`.
- Option is **filtered out** entirely (no disabled + red reason) — matches the behaviour we already use for audiences and the composer.

### 2.3 Workspace scope (already enforced)

FE will still apply `workspace.manageApps` filter so users only see apps they can manage. BE does not need to duplicate this.

## 3. Sample payload

```jsonc
{
  "type": "clarification_request",
  "request_id": "req_xxx",
  "preview_id": "draft-…",
  "question": "Chọn app và page",
  "questions": [
    {
      "question_id": "app",
      "question": "App",
      "widget": "choice",
      "options_source": "apps",
      "context": {
        "field": "campaigns[*].app_code",
        "filter_by": { "optimization_goal": "OUTCOME_APP_PROMOTION" }
      }
    },
    {
      "question_id": "page",
      "question": "FB Page",
      "widget": "choice",
      "options_source": "pages",   // also NEW if BE wants it — currently only composer uses pages
      "context": { "field": "campaigns[*].page_code" }
    }
  ]
}
```

## 4. FE follow-up (after BE ack)

Single commit, ~20-line diff:

- `ClarificationSubQuestion.options_source` union gains `"apps"` (and optionally `"pages"` if BE confirms).
- `ClarificationSubQuestion.context.filter_by.optimization_goal?: string`.
- `ChoiceWidgetBody.useResolvedOptions`: add branch for `src === "apps"` mirroring the audiences branch — read `lookup.apps` (already populated by `useComposerCatalog`), apply workspace filter, then apply goal × haveEvent rule (only drops when `optimization_goal !== "APP_INSTALLS"` and `app.haveEvent !== 1`). `haveEvent:undefined` is tolerated, same defense as the audiences `active:undefined` rule.

## 5. Back-compat

Additive. Agents that don't emit `options_source: "apps"` keep rendering via the existing inline-options path. Agents that emit without `filter_by.optimization_goal` get the full workspace-scoped app list (no goal gating).

## 6. Open questions for BE

- Does BE want the FE `filter_by.optimization_goal` value to come from the *already-resolved* preview state (e.g. previous turn picked goal = `"AEO"`) or the current clarification's sibling sub-question? FE can read whichever is in the payload — just needs to know which field name to look for.
- Same question surface (`pages` as `options_source`)? Currently composer has `pages` but clarification doesn't need it unless BE wants to pivot page-select into chat flow.

---

Ping FE when the BE side is ready and I'll land the FE resolver in one commit.
