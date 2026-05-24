# Implementation Plan: Deterministic Bulk Adset Selection & Campaign Creator Redirection

We will implement a complete, robust, and 100% deterministic solution across the frontend (`p25002_the_creator`) and backend (`p25003_the_creator_report_api`). 

The backend will automatically capture, sanitize, and enrich adset tags with correct database values (budget/status) before returning the Markdown. The frontend will render interactive checkboxes, a toggle for Bulk Action Mode, a gorgeous glassmorphism floating bar, and perform prefilled Campaign Creator redirection.

---

## Proposed Changes

### 1. Backend: p25003_the_creator_report_api

#### [MODIFY] [insight_mcp_executor.py](file:///Users/niennguyen/zp_ws/_GitLog/p25003_the_creator_report_api/src/dashboard/services/insight_mcp_executor.py)
- Add `self._fetched_entities: dict[str, dict[str, Any]] = {}` in `__init__`.
- Inside `execute()`, extract and cache every returned item by its ID:
  ```python
  items = result.get("items") if isinstance(result, dict) else None
  if isinstance(items, list):
      for item in items:
          if isinstance(item, dict) and "id" in item:
              self._fetched_entities[str(item["id"])] = item
  ```

#### [MODIFY] [insight_agent_service.py](file:///Users/niennguyen/zp_ws/_GitLog/p25003_the_creator_report_api/src/dashboard/services/insight_agent_service.py)
- Implement `_post_process_insights(self, text: str, executor: InsightMcpExecutor) -> str` to regex scan the generated Markdown for `[adset: <id>]` or `[adset: <id>,...]` tags, look up the actual budget/status from `executor._fetched_entities`, and rewrite them in the standard format: `[adset: <id>,budget: <budget>,status: <status>]`.
- Intercept the generated `final_text` in `generate()` and sanitize it:
  ```python
  processed_insights = self._post_process_insights(final_text, executor) if final_text else None
  ```

---

### 2. Frontend: p25002_the_creator

#### [MODIFY] [markdown-renderer.tsx](file:///Users/niennguyen/zp_ws/_GitLog/p25002_the_creator/src/components/custom/markdown-renderer.tsx)
- Update `MarkdownRendererProps` to accept `onBulkCreateCampaign?: (adsetIds: string[]) => void`.
- Parse all `[adset: ...]` tags globally via regex to extract available adset IDs.
- If adsets exist and `onBulkCreateCampaign` is provided, render:
  - A small top header with a "Bulk Action Mode" toggle.
  - A checkbox next to each recommendation row containing an adset. When selected, the adset badge turns solid primary color.
  - A sticky, glassmorphism-designed floating dashboard bar at the bottom with:
    - Selection count (`Selected 3 / 8 adsets`).
    - "Select All" / "Deselect All" button.
    - "Bulk Create" button to trigger the redirect callback.

#### [MODIFY] [SmartCreativeAnalysis.tsx](file:///Users/niennguyen/zp_ws/_GitLog/p25002_the_creator/src/features/smart-dashboard/components/SmartCreativeAnalysis.tsx)
- Add `handleBulkCreateCampaign(adsetIds)` which maps the selected adsets to Facebook/Google Campaign Creator paths with comma-separated `source_adset_ids`.
- Wire `handleBulkCreateCampaign` callback to `MarkdownRenderer`.

---

## Verification Plan

### Automated Tests
- Run backend tests to verify prompt compilation and agent loop:
  ```bash
  pytest tests/dashboard/
  ```
- Run frontend tests:
  ```bash
  npm run test
  ```

### Manual Verification
- Generate a Situation Card and verify:
  - Adset tags are fully enriched with correct status and budget by the backend post-processor.
  - Toggling "Bulk Action Mode" on the UI displays checkboxes.
  - Clicking checkboxes updates selection count on the glassmorphism floating bar.
  - Clicking "Bulk Create" redirects successfully to `/fb/campaign-creator/` preloaded with the selected adset IDs.

---

## Open Questions

None. The proposed solution guarantees 100% deterministic tag formats while maintaining clean, simple frontend-backend coupling.
