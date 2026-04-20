# V2 Agent Campaign Upgrade — FE Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship V2-aligned agent campaign preview pane (3 per-action variants + shared primitives + V2 error message map) on branch `feature/agent-20260420`, aligned with PRD-01/02/03/04.

**Architecture:** 3 separate variant components (Edit/Duplicate/Create) dispatched by `agent_context.page.action`, composed from shared primitives in `src/features/global-chat/preview/shared/`. Hybrid data source: BE emits `agent_interpretation` + `reasoning_bundle` artifact types; FE derives Source→Target mapping and Creative refs. Blocking clarification modal for Duplicate needs-decision. Confirm button ships chat message with `last_preview_id` side-channel.

**Tech Stack:** Next.js 15 (Turbopack) / React 19 / TypeScript strict / Tailwind / shadcn-ui / Cypress (e2e + component) / **vitest (new, added in Task 0 for pure function tests)**.

**Related spec:** `docs/superpowers/specs/2026-04-17-v2-agent-campaign-upgrade-design.md`

**BE dependencies (coordinate with Python agent team):**
- Artifact types `agent_interpretation` + `reasoning_bundle` emitted from `build_campaign_manage_preview` / `build_campaign_preview`.
- SSE event `clarification_request` when preview needs user decision.
- `execution_plan.data.preview_ttl_seconds` field exposed.
- Router parses `message + last_preview_id` to dispatch `create_campaign_manage_queue`.

Variants Create (Task 14) block on BE agent_interpretation. Other variants can ship with BE fallback (warning banner if artifact missing).

---

## Task 0: Add vitest for pure function tests

**Why:** Project has no unit test runner. Pure functions (`error-messages.ts`, `preview-derivers.ts`) benefit most from TDD. Vitest is zero-config with Next.js/TS, fast, and independent of Cypress.

**Files:**
- Modify: `package.json`
- Create: `vitest.config.ts`
- Create: `src/test-setup.ts`

- [ ] **Step 0.1: Install vitest**

Run:
```bash
pnpm add -D vitest @vitest/ui jsdom @vitejs/plugin-react
```

Expected: pnpm-lock.yaml updated, new devDependencies in package.json.

- [ ] **Step 0.2: Create vitest.config.ts**

```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test-setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    exclude: ["cypress/**", "node_modules/**", ".next/**"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

- [ ] **Step 0.3: Create src/test-setup.ts**

Minimal — pure functions don't need DOM matchers:

```ts
// Reserved for future test global setup. Currently empty.
export {};
```

- [ ] **Step 0.4: Add test script to package.json**

Modify `package.json` scripts block:

```json
"scripts": {
  "dev": "env-cmd -f .env.np.local next dev --turbopack",
  "build-qc": "env-cmd -f .env.np.qc next build",
  "build-qc-1.1": "NEXT_PUBLIC_BUILD=1.1 env-cmd -f .env.np.qc next build",
  "build-dev": "env-cmd -f .env.np.dev next build",
  "build-production": "node update-version.js && env-cmd -f .env.np.production next build",
  "build": "env-cmd -f .env.np.local next build",
  "start": "next start",
  "lint": "next lint",
  "tauri": "tauri",
  "test": "vitest run",
  "test:watch": "vitest"
}
```

- [ ] **Step 0.5: Sanity-run vitest**

Run: `pnpm test`
Expected: `No test files found` or similar — 0 tests OK since none written yet.

- [ ] **Step 0.6: Commit**

```bash
git add package.json pnpm-lock.yaml vitest.config.ts src/test-setup.ts
git commit -m "chore: add vitest for pure function unit tests"
```

---

## Task 1: V2 error messages map + resolver (Workstream A)

**Files:**
- Create: `src/lib/agent/error-messages.ts`
- Create: `src/lib/agent/error-messages.test.ts`

- [ ] **Step 1.1: Write failing test — resolveErrorMessage known code**

Create `src/lib/agent/error-messages.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { resolveErrorMessage, V2_ERROR_MESSAGES } from "./error-messages";

describe("resolveErrorMessage", () => {
  it("returns mapped entry for known V2 code", () => {
    const result = resolveErrorMessage("INVALID_CAMPAIGN_NAME_FORMAT");
    expect(result.message).toContain("11 thành phần");
    expect(result.retryable).toBe(true);
  });

  it("returns mapped entry for PRD-01 taxonomy code", () => {
    const result = resolveErrorMessage("single_operation_required");
    expect(result.message).toContain("1 operation");
    expect(result.retryable).toBe(false);
  });

  it("returns fallback for unknown code with fallback string", () => {
    const result = resolveErrorMessage("unknown_code", "raw message");
    expect(result.message).toBe("raw message");
    expect(result.retryable).toBe(false);
  });

  it("returns code as message for unknown code without fallback", () => {
    const result = resolveErrorMessage("unknown_code");
    expect(result.message).toBe("unknown_code");
  });

  it("covers all 23 documented codes", () => {
    const expectedCodes = [
      // PRD-04 V2
      "INVALID_CAMPAIGN_NAME_FORMAT",
      "CAMPAIGN_ACTION_INVALID",
      "ADSET_ACTION_INVALID",
      "AD_ACTION_INVALID",
      "ASSET_NOT_READY",
      // PRD-01 §11 taxonomy
      "single_operation_required",
      "tenant_mismatch",
      "contract_version_mismatch",
      "invalid_page_context",
      "invalid_draft_context",
      "source_refetch_failed",
      "unsafe_drift",
      "objective_change",
      "validation_failed",
      "structural_change",
      "audience_change",
      "creative_change",
      "cross_account_copy",
      "threshold_exceeded",
      "preview_cache_unavailable",
      "preview_already_publishing",
      "preview_expired",
      "log_failed",
      "queue_failed",
      "zps_action_invalid",
      "campaign_name_format_invalid",
      "asset_not_ready",
      "workspace_permission_denied",
    ];
    for (const code of expectedCodes) {
      expect(V2_ERROR_MESSAGES[code], `missing code: ${code}`).toBeDefined();
    }
  });
});
```

- [ ] **Step 1.2: Run test to verify it fails**

Run: `pnpm test src/lib/agent/error-messages.test.ts`
Expected: FAIL — "Failed to resolve import './error-messages'"

- [ ] **Step 1.3: Create error-messages.ts with full taxonomy**

Create `src/lib/agent/error-messages.ts`:

```ts
export type ErrorMessageEntry = {
  message: string;
  hint?: string;
  retryable: boolean;
};

export const V2_ERROR_MESSAGES: Record<string, ErrorMessageEntry> = {
  // PRD-04 §5 Decision A1 — V2 queue boundary codes
  INVALID_CAMPAIGN_NAME_FORMAT: {
    message: "Campaign name phải đủ 11 thành phần ngăn cách bằng '|'.",
    hint: "Gửi lại yêu cầu để agent rebuild preview với name đúng format.",
    retryable: true,
  },
  CAMPAIGN_ACTION_INVALID: {
    message: "Campaign action không hợp lệ.",
    hint: "Preview có zps_action sai — rebuild preview.",
    retryable: true,
  },
  ADSET_ACTION_INVALID: {
    message: "Adset action không hợp lệ.",
    hint: "Preview có zps_action sai ở adset level — rebuild preview.",
    retryable: true,
  },
  AD_ACTION_INVALID: {
    message: "Ad action không hợp lệ.",
    hint: "Preview có zps_action sai ở ad level — rebuild preview.",
    retryable: true,
  },
  ASSET_NOT_READY: {
    message: "Creative asset chưa sẵn sàng (đang encode hoặc lỗi).",
    hint: "Chờ asset status=done rồi rebuild preview.",
    retryable: true,
  },

  // PRD-01 §11 — agent runtime taxonomy
  single_operation_required: {
    message: "V1 chỉ hỗ trợ 1 operation/lượt.",
    hint: "Chỉnh draft để chỉ có 1 thay đổi rồi thử lại.",
    retryable: false,
  },
  tenant_mismatch: {
    message: "Workspace hoặc ad account không khớp với quyền của anh.",
    retryable: false,
  },
  contract_version_mismatch: {
    message: "Contract version không khớp — vui lòng reload trang.",
    retryable: false,
  },
  invalid_page_context: {
    message: "Page context không hợp lệ — vui lòng reload campaign-manage.",
    retryable: false,
  },
  invalid_draft_context: {
    message: "Draft context không hợp lệ — thử reset draft rồi chỉnh lại.",
    retryable: false,
  },
  source_refetch_failed: {
    message: "Không lấy được dữ liệu campaign gốc.",
    hint: "PHP API có thể đang lỗi — thử lại sau ít phút.",
    retryable: true,
  },
  unsafe_drift: {
    message: "Campaign đã thay đổi từ khi anh mở trang.",
    hint: "Reload trang để lấy state mới rồi thử lại.",
    retryable: true,
  },
  objective_change: {
    message: "Không được đổi campaign objective — phải tạo campaign mới.",
    retryable: false,
  },
  validation_failed: {
    message: "Patch không qua validation.",
    hint: "Kiểm tra lại field value (budget, status, ...).",
    retryable: false,
  },
  structural_change: {
    message: "Edit op không được thêm/bớt adset hoặc ad.",
    hint: "Dùng Copy thay vì Edit nếu cần tạo entity mới.",
    retryable: false,
  },
  audience_change: {
    message: "Đổi saved_audience cần targeting flow riêng.",
    retryable: false,
  },
  creative_change: {
    message: "Thay creative cần creative flow riêng.",
    retryable: false,
  },
  cross_account_copy: {
    message: "Target ad account khác source — cần permission cross-account.",
    retryable: false,
  },
  threshold_exceeded: {
    message: "Thay đổi vượt ngưỡng auto-run threshold.",
    hint: "V1 không gate theo threshold — chỉ cảnh báo. Xác nhận để publish nếu OK.",
    retryable: false,
  },
  preview_cache_unavailable: {
    message: "Preview cache (Redis) tạm không khả dụng.",
    hint: "Thử lại sau ít phút.",
    retryable: true,
  },
  preview_already_publishing: {
    message: "Preview đang được publish — vui lòng chờ.",
    retryable: true,
  },
  preview_expired: {
    message: "Preview đã hết hạn (>30 phút).",
    hint: "Rebuild preview rồi thử lại.",
    retryable: true,
  },
  log_failed: {
    message: "Ghi log queue thất bại.",
    hint: "Queue có thể chưa được tạo — kiểm tra dashboard.",
    retryable: true,
  },
  queue_failed: {
    message: "Tạo queue thất bại.",
    hint: "PHP queue endpoint có thể đang lỗi.",
    retryable: true,
  },
  zps_action_invalid: {
    message: "zps_action trong payload không hợp lệ (bug agent).",
    hint: "Rebuild preview; nếu lặp lại, báo team agent.",
    retryable: true,
  },
  campaign_name_format_invalid: {
    message: "Campaign name sai format 11-token.",
    hint: "Rebuild preview với name đúng format.",
    retryable: true,
  },
  asset_not_ready: {
    message: "Creative asset chưa sẵn sàng.",
    hint: "Chờ asset status=done rồi rebuild preview.",
    retryable: true,
  },
  workspace_permission_denied: {
    message: "Workspace không có quyền cho game/app/page này.",
    retryable: false,
  },
};

export function resolveErrorMessage(
  code: string,
  fallback?: string,
): ErrorMessageEntry {
  return V2_ERROR_MESSAGES[code] ?? {
    message: fallback ?? code,
    retryable: false,
  };
}
```

- [ ] **Step 1.4: Run test to verify pass**

Run: `pnpm test src/lib/agent/error-messages.test.ts`
Expected: PASS (5/5 tests)

- [ ] **Step 1.5: Commit**

```bash
git add src/lib/agent/error-messages.ts src/lib/agent/error-messages.test.ts
git commit -m "feat(agent): add V2 error messages map + resolver"
```

---

## Task 2: Extend global-chat-contract with 2 new artifact types + clarification + ChatRequest

**Files:**
- Modify: `src/features/global-chat/global-chat-contract.ts`

- [ ] **Step 2.1: Read current contract file to find insertion points**

Run: `cat src/features/global-chat/global-chat-contract.ts | head -50`
Note the structure: type groups for page context, draft, operations, artifacts, merge function.

- [ ] **Step 2.2: Add AgentInterpretationArtifact + ReasoningBundleArtifact types**

Open `src/features/global-chat/global-chat-contract.ts`. Find `export type CampaignManageQueueResultEvent = {...}` and after the block add:

```ts
export type CampaignManageAgentInterpretationEvent = {
  kind: "agent_interpretation";
  preview_id: string;
  data: {
    summary: string;
    parsed_fields: Array<{
      label: string;
      value: string;
      confidence: "certain" | "assumed";
    }>;
    missing_info: Array<{
      field: string;
      default_used?: string;
      question?: string;
    }>;
  };
};

export type CampaignManageReasoningBundleEvent = {
  kind: "reasoning_bundle";
  preview_id: string;
  data: {
    entries: Array<{
      ref: {
        kind: "campaign" | "adset" | "ad" | "field";
        id: string;
        field?: string;
      };
      text: string;
      source_turn_index?: number;
    }>;
  };
};
```

- [ ] **Step 2.3: Extend CampaignManagePreviewEvent union**

Find `export type CampaignManagePreviewEvent =` and update to include the 2 new members:

```ts
export type CampaignManagePreviewEvent =
  | CampaignManageRiskSummaryEvent
  | CampaignManageCampaignDiffEvent
  | CampaignManageExecutionPlanEvent
  | CampaignManageQueueResultEvent
  | CampaignManageAgentInterpretationEvent
  | CampaignManageReasoningBundleEvent;
```

- [ ] **Step 2.4: Extend CampaignManagePreviewPayload with new fields**

Find `export type CampaignManagePreviewPayload = {` and update:

```ts
export type CampaignManagePreviewPayload = {
  type: "campaign_manage";
  previewId: string;
  riskSummary?: CampaignManageRiskSummaryEvent;
  campaignDiff?: CampaignManageCampaignDiffEvent;
  executionPlan?: CampaignManageExecutionPlanEvent;
  queueResult?: CampaignManageQueueResultEvent;
  agentInterpretation?: CampaignManageAgentInterpretationEvent;
  reasoningBundle?: CampaignManageReasoningBundleEvent;
};
```

- [ ] **Step 2.5: Extend mergeCampaignManagePreview to handle 2 new kinds**

Find `export function mergeCampaignManagePreview(...)` and replace with:

```ts
export function mergeCampaignManagePreview(
  current: PreviewPayload | null,
  incoming: CampaignManagePreviewEvent,
): CampaignManagePreviewPayload {
  const base =
    current?.type === "campaign_manage" && current.previewId === incoming.preview_id
      ? current
      : {
          type: "campaign_manage" as const,
          previewId: incoming.preview_id,
        };

  switch (incoming.kind) {
    case "risk_summary":
      return { ...base, riskSummary: incoming };
    case "campaign_diff":
      return { ...base, campaignDiff: incoming };
    case "execution_plan":
      return { ...base, executionPlan: incoming };
    case "queue_result":
      return { ...base, queueResult: incoming };
    case "agent_interpretation":
      return { ...base, agentInterpretation: incoming };
    case "reasoning_bundle":
      return { ...base, reasoningBundle: incoming };
  }
}
```

- [ ] **Step 2.6: Add ClarificationRequest type**

At the end of the file, add:

```ts
export type ClarificationRequest = {
  request_id: string;
  question: string;
  options: Array<{
    id: string;
    label: string;
    default?: boolean;
  }>;
  severity: "critical" | "soft";
};
```

- [ ] **Step 2.7: Verify typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: No errors (or pre-existing unrelated errors only).

- [ ] **Step 2.8: Commit**

```bash
git add src/features/global-chat/global-chat-contract.ts
git commit -m "feat(global-chat): extend contract with agent_interpretation + reasoning_bundle + clarification"
```

---

## Task 3: Preview derivers (pure functions) with TDD

**Files:**
- Create: `src/features/global-chat/preview/shared/preview-derivers.ts`
- Create: `src/features/global-chat/preview/shared/preview-derivers.test.ts`

- [ ] **Step 3.1: Write failing tests for deriveSourceTargetMapping**

Create `src/features/global-chat/preview/shared/preview-derivers.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import {
  deriveSourceTargetMapping,
  deriveCreativeRefs,
} from "./preview-derivers";
import type {
  CampaignManageDiffData,
  CampaignManagePageContext,
} from "@/features/global-chat/global-chat-contract";

const basePage: CampaignManagePageContext = {
  contract_version: "campaign_manage_v1",
  surface: "fb_campaign_manage",
  action: "copy",
  workspace_code: "ws_1",
  ad_account_id: "act_source",
  campaign_code: "cmp_1",
  original_campaign_platform_id: "fb_123",
  revision: 1,
  dirty: true,
};

describe("deriveSourceTargetMapping", () => {
  it("returns null for edit op", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.edit",
      source_campaign_id: "fb_123",
      changed_fields: ["daily_budget"],
      campaign_patch: { daily_budget: 100 },
    };
    expect(deriveSourceTargetMapping(diff, { ...basePage, action: "edit" })).toBeNull();
  });

  it("returns cross-account mapping for copy op with different target", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.copy",
      source_campaign_id: "fb_123",
      changed_fields: ["daily_budget"],
      target_ad_account_id: "act_target",
      campaign_patch: { daily_budget: 100 },
    };
    const result = deriveSourceTargetMapping(diff, basePage);
    expect(result).not.toBeNull();
    expect(result!.sourceAdAccountId).toBe("act_source");
    expect(result!.targetAdAccountId).toBe("act_target");
    expect(result!.isCrossAccount).toBe(true);
    expect(result!.adaptedFields).toContain("daily_budget");
  });

  it("returns same-account mapping when target equals source", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.copy",
      source_campaign_id: "fb_123",
      changed_fields: [],
      target_ad_account_id: "act_source",
    };
    const result = deriveSourceTargetMapping(diff, basePage);
    expect(result!.isCrossAccount).toBe(false);
  });

  it("collects skip blueprints into skippedEntities", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.copy",
      source_campaign_id: "fb_123",
      changed_fields: [],
      target_ad_account_id: "act_target",
      adset_blueprints: [
        { source_adset_id: "as_1", action: "clone" },
        { source_adset_id: "as_2", action: "skip" },
      ],
    };
    const result = deriveSourceTargetMapping(diff, basePage);
    expect(result!.skippedEntities).toEqual(["as_2"]);
  });

  it("returns null when diff is undefined", () => {
    expect(deriveSourceTargetMapping(undefined, basePage)).toBeNull();
  });
});

describe("deriveCreativeRefs", () => {
  it("returns empty array when no creative change", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.edit",
      source_campaign_id: "fb_123",
      changed_fields: ["daily_budget"],
    };
    expect(deriveCreativeRefs(diff, undefined)).toEqual([]);
  });

  it("collects creative_ref from ad_patches", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.edit",
      source_campaign_id: "fb_123",
      changed_fields: ["creative_ref"],
      ad_patches: [
        { source_ad_id: "ad_1", action: "update", fields: { creative_ref: "asset_abc" } },
      ],
    };
    const refs = deriveCreativeRefs(diff, undefined);
    expect(refs.map((r) => r.assetCode)).toContain("asset_abc");
  });

  it("collects creative_ref from ad_blueprints (copy op)", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.copy",
      source_campaign_id: "fb_123",
      changed_fields: [],
      target_ad_account_id: "act_target",
      ad_blueprints: [
        {
          source_ad_id: "ad_1",
          parent_source_adset_id: "as_1",
          action: "clone",
          fields: { creative_ref: "asset_xyz" },
        },
      ],
    };
    const refs = deriveCreativeRefs(diff, undefined);
    expect(refs.map((r) => r.assetCode)).toContain("asset_xyz");
  });

  it("deduplicates same creative_ref appearing twice", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.edit",
      source_campaign_id: "fb_123",
      changed_fields: ["creative_ref"],
      ad_patches: [
        { source_ad_id: "ad_1", action: "update", fields: { creative_ref: "asset_abc" } },
        { source_ad_id: "ad_2", action: "update", fields: { creative_ref: "asset_abc" } },
      ],
    };
    const refs = deriveCreativeRefs(diff, undefined);
    expect(refs).toHaveLength(1);
  });
});
```

- [ ] **Step 3.2: Run tests to verify failure**

Run: `pnpm test src/features/global-chat/preview/shared/preview-derivers.test.ts`
Expected: FAIL — "Failed to resolve import './preview-derivers'"

- [ ] **Step 3.3: Implement preview-derivers.ts**

Create `src/features/global-chat/preview/shared/preview-derivers.ts`:

```ts
import type {
  CampaignManageDiffData,
  CampaignManageExecutionPlanData,
  CampaignManagePageContext,
} from "@/features/global-chat/global-chat-contract";

export type SourceTargetMapping = {
  sourceAdAccountId: string;
  targetAdAccountId: string;
  isCrossAccount: boolean;
  preservedFields: string[];
  adaptedFields: string[];
  skippedEntities: string[];
};

export function deriveSourceTargetMapping(
  diff: CampaignManageDiffData | undefined,
  page: CampaignManagePageContext,
): SourceTargetMapping | null {
  if (!diff || diff.op !== "campaign_bundle.copy") return null;
  const targetAdAccountId = diff.target_ad_account_id ?? page.ad_account_id;
  const sourceAdAccountId = page.ad_account_id;
  const adaptedFields = diff.changed_fields ?? [];

  const skippedEntities = [
    ...(diff.adset_blueprints ?? [])
      .filter((b) => b.action === "skip")
      .map((b) => b.source_adset_id),
    ...(diff.ad_blueprints ?? [])
      .filter((b) => b.action === "skip")
      .map((b) => b.source_ad_id),
  ];

  // Preserved = known structural fields not in changed_fields.
  const knownFields = ["name", "status", "daily_budget", "objective", "targeting", "creative_ref"];
  const preservedFields = knownFields.filter((f) => !adaptedFields.includes(f));

  return {
    sourceAdAccountId,
    targetAdAccountId,
    isCrossAccount: sourceAdAccountId !== targetAdAccountId,
    preservedFields,
    adaptedFields,
    skippedEntities,
  };
}

export function deriveCreativeRefs(
  diff: CampaignManageDiffData | undefined,
  _executionPlan: CampaignManageExecutionPlanData | undefined,
): Array<{ assetCode: string }> {
  if (!diff) return [];
  const refs: string[] = [];

  for (const patch of diff.ad_patches ?? []) {
    const ref = patch.fields?.creative_ref;
    if (typeof ref === "string" && ref) refs.push(ref);
  }
  for (const bp of diff.ad_blueprints ?? []) {
    const ref = bp.fields?.creative_ref;
    if (typeof ref === "string" && ref) refs.push(ref);
  }

  const unique = Array.from(new Set(refs));
  return unique.map((assetCode) => ({ assetCode }));
}
```

- [ ] **Step 3.4: Run tests to verify pass**

Run: `pnpm test src/features/global-chat/preview/shared/preview-derivers.test.ts`
Expected: PASS (8/8 tests)

- [ ] **Step 3.5: Commit**

```bash
git add src/features/global-chat/preview/shared/preview-derivers.ts src/features/global-chat/preview/shared/preview-derivers.test.ts
git commit -m "feat(preview): add pure-function derivers for source→target + creative refs"
```

---

## Task 4: Extend GlobalChatContext with activePreviewId + previewArtifacts + clarification

**Files:**
- Modify: `src/features/global-chat/GlobalChatContext.tsx`

- [ ] **Step 4.1: Read current GlobalChatContext.tsx**

Run: `cat src/features/global-chat/GlobalChatContext.tsx`
Note: currently has `isChatOpen`, `agentContext`, `setAgentContext`.

- [ ] **Step 4.2: Rewrite GlobalChatContext.tsx with new fields**

Overwrite `src/features/global-chat/GlobalChatContext.tsx`:

```tsx
"use client";
import { createContext, useCallback, useContext, useState } from "react";
import type {
  CampaignManagePreviewPayload,
  ClarificationRequest,
  GlobalChatAgentContext,
} from "./global-chat-contract";

interface GlobalChatContextValue {
  isChatOpen: boolean;
  openChat: () => void;
  closeChat: () => void;
  agentContext: GlobalChatAgentContext | null;
  setAgentContext: (value: GlobalChatAgentContext | null) => void;

  // Preview state
  activePreviewId: string | null;
  setActivePreviewId: (id: string | null) => void;
  previewArtifacts: Record<string, CampaignManagePreviewPayload>;
  upsertPreviewArtifact: (id: string, payload: CampaignManagePreviewPayload) => void;
  clearPreviewState: () => void;

  // Clarification state
  clarificationRequest: ClarificationRequest | null;
  setClarificationRequest: (req: ClarificationRequest | null) => void;
}

const GlobalChatContext = createContext<GlobalChatContextValue>({
  isChatOpen: false,
  openChat: () => {},
  closeChat: () => {},
  agentContext: null,
  setAgentContext: () => {},
  activePreviewId: null,
  setActivePreviewId: () => {},
  previewArtifacts: {},
  upsertPreviewArtifact: () => {},
  clearPreviewState: () => {},
  clarificationRequest: null,
  setClarificationRequest: () => {},
});

export function GlobalChatProvider({ children }: { children: React.ReactNode }) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [agentContext, setAgentContext] = useState<GlobalChatAgentContext | null>(null);
  const [activePreviewId, setActivePreviewId] = useState<string | null>(null);
  const [previewArtifacts, setPreviewArtifacts] = useState<Record<string, CampaignManagePreviewPayload>>({});
  const [clarificationRequest, setClarificationRequest] = useState<ClarificationRequest | null>(null);

  const upsertPreviewArtifact = useCallback((id: string, payload: CampaignManagePreviewPayload) => {
    setPreviewArtifacts((prev) => ({ ...prev, [id]: payload }));
  }, []);

  const clearPreviewState = useCallback(() => {
    setActivePreviewId(null);
    setPreviewArtifacts({});
    setClarificationRequest(null);
  }, []);

  return (
    <GlobalChatContext.Provider
      value={{
        isChatOpen,
        openChat: () => setIsChatOpen(true),
        closeChat: () => setIsChatOpen(false),
        agentContext,
        setAgentContext,
        activePreviewId,
        setActivePreviewId,
        previewArtifacts,
        upsertPreviewArtifact,
        clearPreviewState,
        clarificationRequest,
        setClarificationRequest,
      }}
    >
      {children}
    </GlobalChatContext.Provider>
  );
}

export function useGlobalChat() {
  return useContext(GlobalChatContext);
}
```

- [ ] **Step 4.3: Typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: No new errors (may see unused context values in other files until Task 5).

- [ ] **Step 4.4: Commit**

```bash
git add src/features/global-chat/GlobalChatContext.tsx
git commit -m "feat(global-chat): extend context with activePreviewId + previewArtifacts + clarification state"
```

---

## Task 5: Extend useGlobalChatMessages hook (preview_id tracking + 2 new artifacts + clarification + confirm/clarification senders + errorMeta)

**Files:**
- Modify: `src/features/global-chat/use-global-chat-messages.ts`
- Modify: `src/features/global-chat/chat-types.ts` (add errorMeta to ChatMessage)

- [ ] **Step 5.1: Add errorMeta field to ChatMessage**

Read `src/features/global-chat/chat-types.ts` and find `ChatMessage` type. Add optional `errorMeta` field:

```ts
export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  toolCalls?: ToolCall[];
  thinkingBlocks?: string[];
  subAgents?: SubAgent[];
  isStreaming?: boolean;
  resultMeta?: ResultMeta;
  errorMeta?: {
    code?: string;
    hint?: string;
    retryable: boolean;
    rawMessage?: string;
  };
};
```

(Adapt to actual existing shape — keep all existing fields unchanged.)

- [ ] **Step 5.2: Wire error resolver + clarification + confirm/clarification senders into useGlobalChatMessages**

Open `src/features/global-chat/use-global-chat-messages.ts`. Make these changes:

**Top of file imports:**
```ts
import { resolveErrorMessage } from "@/lib/agent/error-messages";
import { useGlobalChat } from "./GlobalChatContext";
import type { ClarificationRequest, CampaignManagePreviewEvent } from "./global-chat-contract";
// Keep existing imports
```

**Inside hook body, after existing `agentContext` destructure, add preview + clarification context consumers:**

```ts
const {
  setActivePreviewId,
  upsertPreviewArtifact,
  setClarificationRequest,
} = useGlobalChat();
```

**Request body — add `last_preview_id` passthrough:**

Find the body JSON.stringify call. Add:

```ts
body: JSON.stringify({
  message: text,
  messages: outgoing,
  game: null,
  ad_account_id: adAccountId,
  workspace_code: workspaceCode,
  workspace_context: workspaceContext,
  ...(agentContext?.pageContext
    ? {
        agent_context: {
          domain: "campaign_manage" as const,
          version: "v1" as const,
          page: agentContext.pageContext,
          ...(agentContext.pageContext.dirty && agentContext.draftContext
            ? { draft: agentContext.draftContext }
            : {}),
        },
      }
    : {}),
  ...(lastPreviewId ? { last_preview_id: lastPreviewId } : {}),
  ...(clarificationResponse ? { clarification_response: clarificationResponse } : {}),
  ...(agentSessionRef.current ? { session_id: agentSessionRef.current } : {}),
}),
```

Add function signature update for `sendMessage` to accept optional `options`:

```ts
const sendMessage = useCallback(async (
  text: string,
  options?: {
    lastPreviewId?: string;
    clarificationResponse?: { request_id: string; choice: string };
  },
) => {
  const lastPreviewId = options?.lastPreviewId;
  const clarificationResponse = options?.clarificationResponse;
  // ...existing impl
```

Add helper senders at the end of the hook (before `return`):

```ts
const sendConfirmMessage = useCallback(
  (previewId: string) => sendMessage("Xác nhận publish preview", { lastPreviewId: previewId }),
  [sendMessage],
);

const sendClarificationResponse = useCallback(
  (requestId: string, choiceLabel: string, choiceId: string) =>
    sendMessage(choiceLabel, { clarificationResponse: { request_id: requestId, choice: choiceId } }),
  [sendMessage],
);
```

Extend the `return` statement:

```ts
return { messages, isStreaming, sendMessage, sendConfirmMessage, sendClarificationResponse, clearSession };
```

**SSE `preview` event handling — upsert into context:**

Find the block:

```ts
if (event.type === "preview" && event.preview?.kind) {
  onPreview?.(event.preview as CampaignManagePreviewEvent);
  continue;
}
```

Replace with:

```ts
if (event.type === "preview" && event.preview?.kind) {
  const previewEvent = event.preview as CampaignManagePreviewEvent;
  setActivePreviewId(previewEvent.preview_id);
  onPreview?.(previewEvent);
  continue;
}
```

(Note: `onPreview` callback in ChatLayout will now consume ALL 6 kinds, not just the 4 it knew; ensured in Task 15.)

**SSE `clarification_request` event handling:**

In the same event parsing block (right after the `if (event.type === "preview")`), add:

```ts
if (event.type === "clarification_request" && event.request) {
  setClarificationRequest(event.request as ClarificationRequest);
  continue;
}
```

**SSE `error` event — wire resolveErrorMessage:**

Find `case "error":` in the switch and replace with:

```ts
case "error": {
  const code = event.code as string | undefined;
  const rawMessage = event.message as string | undefined;
  const resolved = code
    ? resolveErrorMessage(code, rawMessage)
    : { message: rawMessage ?? "An error occurred.", retryable: false };
  return [...rest, {
    ...last,
    content: resolved.message,
    errorMeta: { code, hint: resolved.hint, retryable: resolved.retryable, rawMessage },
    isStreaming: false,
  }];
}
```

**Dep array update:** ensure `useCallback` dep array for `sendMessage` includes `setActivePreviewId`, `setClarificationRequest`. The existing deps `[isStreaming, messages, sessionId, onTitleUpdate, onTimestampUpdate, adAccountId, agentContext, onPreview, workspaceCode, workspaceContext]` should extend:

```ts
[isStreaming, messages, sessionId, onTitleUpdate, onTimestampUpdate, adAccountId, agentContext, onPreview, workspaceCode, workspaceContext, setActivePreviewId, setClarificationRequest]
```

- [ ] **Step 5.3: Typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: ChatLayout.tsx will show error because it doesn't destructure new return values yet — that's expected, fixed in Task 15. Other files clean.

If ChatLayout errors are the only new ones, proceed. Otherwise fix typing issues before commit.

- [ ] **Step 5.4: Commit**

```bash
git add src/features/global-chat/use-global-chat-messages.ts src/features/global-chat/chat-types.ts
git commit -m "feat(global-chat): preview_id tracking + clarification SSE + confirm/clarification senders + error resolver"
```

---

## Task 6: PreviewRiskHeatmap component

**Files:**
- Create: `src/features/global-chat/preview/shared/PreviewRiskHeatmap.tsx`

- [ ] **Step 6.1: Create component**

Create `src/features/global-chat/preview/shared/PreviewRiskHeatmap.tsx`:

```tsx
"use client";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { resolveErrorMessage } from "@/lib/agent/error-messages";
import type {
  CampaignManageRiskSummaryEvent,
  CampaignManageExecutionPlanEvent,
} from "@/features/global-chat/global-chat-contract";

const RED_REASONS = new Set([
  "objective_change",
  "validation_failed",
  "structural_change",
  "audience_change",
  "cross_account_copy",
  "tenant_mismatch",
  "asset_not_ready",
  "unsafe_drift",
  "single_operation_required",
]);
const YELLOW_REASONS = new Set([
  "threshold_exceeded",
  "creative_change",
]);

type Severity = "red" | "yellow" | "green" | "gray";

function severityFor(reason: string): Severity {
  if (RED_REASONS.has(reason)) return "red";
  if (YELLOW_REASONS.has(reason)) return "yellow";
  return "gray";
}

const SEVERITY_EMOJI: Record<Severity, string> = {
  red: "🔴",
  yellow: "🟡",
  green: "🟢",
  gray: "⚪",
};

interface Props {
  riskSummary?: CampaignManageRiskSummaryEvent | null;
  executionPlan?: CampaignManageExecutionPlanEvent | null;
}

export function PreviewRiskHeatmap({ riskSummary, executionPlan }: Props) {
  if (!riskSummary) {
    return (
      <section className="rounded-lg border bg-background/70 p-4 space-y-2">
        <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">Risk Assessment</div>
        <div className="text-sm text-muted-foreground flex items-center gap-2">
          <span>⚪</span>
          <span>Risk assessment pending…</span>
        </div>
      </section>
    );
  }

  const totals = riskSummary.data.totals;
  const reasons = riskSummary.data.blocked_reasons ?? [];
  const allGreen = reasons.length === 0;

  return (
    <section className="rounded-lg border bg-background/70 p-4 space-y-3">
      <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">Risk Assessment</div>

      <div className="grid grid-cols-3 gap-3">
        <TotalsCard label="Campaigns" value={totals.campaigns} />
        <TotalsCard label="Adsets" value={totals.adsets} />
        <TotalsCard label="Ads" value={totals.ads} />
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <Badge variant="outline">Drift {formatLabel(riskSummary.data.drift_status)}</Badge>
        <Badge variant="outline">Threshold {formatLabel(riskSummary.data.threshold_profile)}</Badge>
      </div>

      <Separator />

      {allGreen ? (
        <div className="flex items-center gap-2 text-sm">
          <span>{SEVERITY_EMOJI.green}</span>
          <span className="text-muted-foreground">Validation pass — no blockers.</span>
        </div>
      ) : (
        <ul className="space-y-2 text-sm">
          {reasons.map((reason) => {
            const sev = severityFor(reason);
            const resolved = resolveErrorMessage(reason);
            return (
              <li key={reason} className="flex items-start gap-2">
                <span className="shrink-0">{SEVERITY_EMOJI[sev]}</span>
                <div>
                  <div className="font-medium">{resolved.message}</div>
                  {resolved.hint ? <div className="text-xs text-muted-foreground">{resolved.hint}</div> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {executionPlan?.data.blocked_reasons?.length ? (
        <div className="text-xs text-muted-foreground">
          Execution plan also flagged {executionPlan.data.blocked_reasons.length} block reason(s).
        </div>
      ) : null}
    </section>
  );
}

function TotalsCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
    </div>
  );
}

function formatLabel(value: string) {
  return value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
```

- [ ] **Step 6.2: Typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: clean.

- [ ] **Step 6.3: Commit**

```bash
git add src/features/global-chat/preview/shared/PreviewRiskHeatmap.tsx
git commit -m "feat(preview): add PreviewRiskHeatmap shared component"
```

---

## Task 7: PreviewAuditFooter component with TTL countdown

**Files:**
- Create: `src/features/global-chat/preview/shared/PreviewAuditFooter.tsx`

- [ ] **Step 7.1: Create component**

```tsx
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCwIcon } from "lucide-react";

interface Props {
  previewId: string;
  ttlSeconds?: number;
  fingerprint?: string;
  sourceTurnIndex?: number;
  createdAtMs?: number;
  onRebuild?: () => void;
  onCopyTraceId?: () => void;
  onViewJson?: () => void;
}

const DEFAULT_TTL_SECONDS = 1800;

export function PreviewAuditFooter({
  previewId,
  ttlSeconds = DEFAULT_TTL_SECONDS,
  fingerprint,
  sourceTurnIndex,
  createdAtMs,
  onRebuild,
  onCopyTraceId,
  onViewJson,
}: Props) {
  const [remaining, setRemaining] = useState(ttlSeconds);

  useEffect(() => {
    setRemaining(ttlSeconds);
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      const next = Math.max(0, ttlSeconds - elapsed);
      setRemaining(next);
      if (next === 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [ttlSeconds, previewId]);

  const expired = remaining === 0;
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const createdLabel = createdAtMs ? new Date(createdAtMs).toLocaleTimeString() : "—";

  return (
    <footer className="border-t pt-3 mt-3 space-y-2 text-xs text-muted-foreground">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>Preview ID: <code className="font-mono">{previewId}</code></span>
        <span>|</span>
        <span>Created: {createdLabel}</span>
        <span>|</span>
        <span className={expired ? "text-destructive font-semibold" : ""}>
          TTL: {expired ? "EXPIRED" : `${minutes}m ${seconds.toString().padStart(2, "0")}s`}
        </span>
      </div>

      {(fingerprint || sourceTurnIndex !== undefined) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {fingerprint ? (
            <span>Fingerprint: <code className="font-mono">{fingerprint.slice(0, 16)}…</code></span>
          ) : null}
          {fingerprint && sourceTurnIndex !== undefined ? <span>|</span> : null}
          {sourceTurnIndex !== undefined ? <span>Source turn: msg #{sourceTurnIndex}</span> : null}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {onViewJson ? (
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onViewJson}>
            View full payload JSON
          </Button>
        ) : null}
        {onCopyTraceId ? (
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={onCopyTraceId}>
            Copy trace ID
          </Button>
        ) : null}
        {expired && onRebuild ? (
          <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={onRebuild}>
            <RefreshCwIcon className="h-3 w-3 mr-1" />
            Rebuild
          </Button>
        ) : null}
      </div>
    </footer>
  );
}
```

- [ ] **Step 7.2: Typecheck + commit**

```bash
pnpm exec tsc --noEmit
git add src/features/global-chat/preview/shared/PreviewAuditFooter.tsx
git commit -m "feat(preview): add PreviewAuditFooter with TTL countdown"
```

---

## Task 8: PreviewConfirmButton state machine component

**Files:**
- Create: `src/features/global-chat/preview/shared/PreviewConfirmButton.tsx`

- [ ] **Step 8.1: Create component**

```tsx
"use client";

import { Button } from "@/components/ui/button";
import { CheckIcon, LoaderIcon, AlertTriangleIcon, XCircleIcon } from "lucide-react";

export type PreviewConfirmState =
  | "validating"
  | "ready"
  | "confirming"
  | "published"
  | "failed"
  | "blocked"
  | "expired";

interface Props {
  state: PreviewConfirmState;
  queueGroupId?: number;
  errorMessage?: string;
  onConfirm: () => void;
  onRetry?: () => void;
}

export function PreviewConfirmButton({
  state,
  queueGroupId,
  errorMessage,
  onConfirm,
  onRetry,
}: Props) {
  switch (state) {
    case "validating":
      return (
        <Button disabled className="w-full">
          <LoaderIcon className="h-4 w-4 mr-2 animate-spin" />
          Validating…
        </Button>
      );
    case "ready":
      return (
        <Button onClick={onConfirm} className="w-full bg-primary">
          <CheckIcon className="h-4 w-4 mr-2" />
          Confirm & Publish
        </Button>
      );
    case "confirming":
      return (
        <Button disabled className="w-full">
          <LoaderIcon className="h-4 w-4 mr-2 animate-spin" />
          Confirming…
        </Button>
      );
    case "published":
      return (
        <div className="rounded-md border border-green-500/50 bg-green-500/10 p-3 text-sm">
          <div className="flex items-center gap-2 font-medium">
            <CheckIcon className="h-4 w-4 text-green-600" />
            Published
          </div>
          {queueGroupId ? (
            <div className="mt-1 text-xs text-muted-foreground">
              Queue group <code className="font-mono">#{queueGroupId}</code> (pending approval)
            </div>
          ) : null}
        </div>
      );
    case "failed":
      return (
        <div className="space-y-2">
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm">
            <div className="flex items-center gap-2 font-medium text-destructive">
              <AlertTriangleIcon className="h-4 w-4" />
              Publish failed
            </div>
            {errorMessage ? (
              <div className="mt-1 text-xs text-muted-foreground">{errorMessage}</div>
            ) : null}
          </div>
          {onRetry ? (
            <Button variant="outline" onClick={onRetry} className="w-full">
              Retry
            </Button>
          ) : null}
        </div>
      );
    case "blocked":
      return (
        <Button disabled variant="destructive" className="w-full">
          <XCircleIcon className="h-4 w-4 mr-2" />
          Resolve blocks to publish
        </Button>
      );
    case "expired":
      return (
        <Button disabled variant="secondary" className="w-full">
          Preview expired — rebuild required
        </Button>
      );
  }
}
```

- [ ] **Step 8.2: Typecheck + commit**

```bash
pnpm exec tsc --noEmit
git add src/features/global-chat/preview/shared/PreviewConfirmButton.tsx
git commit -m "feat(preview): add PreviewConfirmButton state machine"
```

---

## Task 9: PreviewReasoning inline badge component

**Files:**
- Create: `src/features/global-chat/preview/shared/PreviewReasoning.tsx`

- [ ] **Step 9.1: Create component**

```tsx
"use client";

import { useState } from "react";
import { InfoIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CampaignManageReasoningBundleEvent } from "@/features/global-chat/global-chat-contract";

type ReasoningRef = {
  kind: "campaign" | "adset" | "ad" | "field";
  id: string;
  field?: string;
};

interface Props {
  entries?: CampaignManageReasoningBundleEvent["data"]["entries"];
  forRef: ReasoningRef;
}

function matchRef(
  entry: CampaignManageReasoningBundleEvent["data"]["entries"][number],
  forRef: ReasoningRef,
): boolean {
  if (entry.ref.kind !== forRef.kind) return false;
  if (entry.ref.id !== forRef.id) return false;
  if (forRef.field && entry.ref.field !== forRef.field) return false;
  return true;
}

export function PreviewReasoning({ entries, forRef }: Props) {
  const [expanded, setExpanded] = useState(false);
  const match = entries?.find((e) => matchRef(e, forRef));
  if (!match) return null;

  return (
    <div className="inline-flex flex-col gap-1 text-xs text-muted-foreground">
      <Button
        variant="ghost"
        size="sm"
        className="h-5 px-1.5 text-xs self-start"
        onClick={() => setExpanded((v) => !v)}
      >
        <InfoIcon className="h-3 w-3 mr-1" />
        Why?
      </Button>
      {expanded ? (
        <div className="rounded-md border bg-muted/40 p-2 max-w-md">
          <div>{match.text}</div>
          {match.source_turn_index !== undefined ? (
            <div className="mt-1 text-[10px]">→ msg #{match.source_turn_index}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 9.2: Typecheck + commit**

```bash
pnpm exec tsc --noEmit
git add src/features/global-chat/preview/shared/PreviewReasoning.tsx
git commit -m "feat(preview): add PreviewReasoning inline badge"
```

---

## Task 10: PreviewClarificationModal (blocking)

**Files:**
- Create: `src/features/global-chat/preview/shared/PreviewClarificationModal.tsx`

- [ ] **Step 10.1: Create component**

```tsx
"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AlertCircleIcon } from "lucide-react";
import type { ClarificationRequest } from "@/features/global-chat/global-chat-contract";

interface Props {
  request: ClarificationRequest | null;
  onSubmit: (requestId: string, choiceId: string, choiceLabel: string) => void;
}

export function PreviewClarificationModal({ request, onSubmit }: Props) {
  const [choice, setChoice] = useState<string | null>(null);

  useEffect(() => {
    if (!request) {
      setChoice(null);
      return;
    }
    const defaultChoice = request.options.find((o) => o.default)?.id ?? null;
    setChoice(defaultChoice);
  }, [request]);

  if (!request) return null;

  const selected = request.options.find((o) => o.id === choice);

  return (
    <Dialog
      open={true}
      onOpenChange={(open) => {
        // Block close attempts — force choice.
        if (!open) {
          // no-op; cannot dismiss
        }
      }}
    >
      <DialogContent
        className="sm:max-w-md"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircleIcon className={`h-4 w-4 ${request.severity === "critical" ? "text-destructive" : "text-yellow-600"}`} />
            Agent cần anh quyết
          </DialogTitle>
          <DialogDescription>{request.question}</DialogDescription>
        </DialogHeader>

        <RadioGroup value={choice ?? ""} onValueChange={setChoice}>
          {request.options.map((opt) => (
            <div key={opt.id} className="flex items-center space-x-2">
              <RadioGroupItem value={opt.id} id={opt.id} />
              <Label htmlFor={opt.id} className="cursor-pointer">
                {opt.label}
                {opt.default ? <span className="ml-2 text-xs text-muted-foreground">(gợi ý)</span> : null}
              </Label>
            </div>
          ))}
        </RadioGroup>

        <div className="flex justify-end">
          <Button
            disabled={!selected}
            onClick={() => {
              if (selected) onSubmit(request.request_id, selected.id, selected.label);
            }}
          >
            Gửi
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 10.2: Verify shadcn dependencies exist**

Run: `ls src/components/ui/dialog.tsx src/components/ui/radio-group.tsx src/components/ui/label.tsx`

If `radio-group.tsx` or `label.tsx` missing, install via shadcn CLI:
```bash
pnpm dlx shadcn@latest add radio-group label
```

- [ ] **Step 10.3: Typecheck + commit**

```bash
pnpm exec tsc --noEmit
git add src/features/global-chat/preview/shared/PreviewClarificationModal.tsx src/components/ui/radio-group.tsx src/components/ui/label.tsx
git commit -m "feat(preview): add blocking PreviewClarificationModal"
```

---

## Task 11: PreviewCreativePreview component

**Files:**
- Create: `src/features/global-chat/preview/shared/PreviewCreativePreview.tsx`

- [ ] **Step 11.1: Create component**

```tsx
"use client";

import { Badge } from "@/components/ui/badge";

type AssetEntry = {
  assetCode: string;
  assetName?: string;
  status?: string;
  thumbnailUrl?: string;
};

interface Props {
  assetRefs: Array<{ assetCode: string }>;
  workspaceAssets: Array<{ code: string; name: string; type: string }>;
  blockedReasons?: string[];
}

const READY_STATUS = "done";

function statusBadge(status: string | undefined) {
  if (status === READY_STATUS) return { icon: "🟢", label: "Ready" };
  if (status === "processing") return { icon: "🟡", label: "Processing" };
  if (status === "failed") return { icon: "🔴", label: "Failed" };
  if (status === "pending") return { icon: "🟡", label: "Pending" };
  return { icon: "⚪", label: "Unknown" };
}

export function PreviewCreativePreview({ assetRefs, workspaceAssets, blockedReasons = [] }: Props) {
  const lookupMap = new Map(workspaceAssets.map((a) => [a.code, a]));
  const entries: AssetEntry[] = assetRefs.map((ref) => {
    const asset = lookupMap.get(ref.assetCode);
    return {
      assetCode: ref.assetCode,
      assetName: asset?.name,
      // status + thumbnail not in workspace asset type — BE may enrich later.
    };
  });

  if (entries.length === 0) return null;

  const hasCreativeBlock = blockedReasons.includes("creative_change") || blockedReasons.includes("asset_not_ready");

  return (
    <section className="rounded-lg border bg-background/70 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">Creative Preview</div>
        {hasCreativeBlock ? (
          <Badge variant="destructive">Policy review required</Badge>
        ) : (
          <Badge variant="outline">{entries.length} creative{entries.length > 1 ? "s" : ""}</Badge>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {entries.map((entry) => {
          const badge = statusBadge(entry.status);
          return (
            <div key={entry.assetCode} className="rounded-md border p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs break-all">{entry.assetCode}</span>
                <span className="text-xs whitespace-nowrap">{badge.icon} {badge.label}</span>
              </div>
              {entry.assetName ? (
                <div className="text-sm font-medium truncate">{entry.assetName}</div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
```

- [ ] **Step 11.2: Typecheck + commit**

```bash
pnpm exec tsc --noEmit
git add src/features/global-chat/preview/shared/PreviewCreativePreview.tsx
git commit -m "feat(preview): add PreviewCreativePreview shared component"
```

---

## Task 12: ChatPreviewEdit variant

**Files:**
- Create: `src/features/global-chat/preview/ChatPreviewEdit.tsx`

- [ ] **Step 12.1: Create variant**

```tsx
"use client";

import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewConfirmButton, type PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { PreviewReasoning } from "./shared/PreviewReasoning";
import { PreviewCreativePreview } from "./shared/PreviewCreativePreview";
import { deriveCreativeRefs } from "./shared/preview-derivers";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type {
  CampaignManagePreviewPayload,
  CampaignManageReasoningBundleEvent,
  WorkspaceContext,
} from "@/features/global-chat/global-chat-contract";

const CREATIVE_FIELDS = new Set(["creative_ref", "text_payload"]);

type ReasoningEntries = CampaignManageReasoningBundleEvent["data"]["entries"];

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  confirmState: PreviewConfirmState;
  queueGroupId?: number;
  errorMessage?: string;
  workspaceAssets: WorkspaceContext["assets"];
  onConfirm: () => void;
  onRetry?: () => void;
  onRebuild?: () => void;
}

export function ChatPreviewEdit({
  bundle,
  confirmState,
  queueGroupId,
  errorMessage,
  workspaceAssets,
  onConfirm,
  onRetry,
  onRebuild,
}: Props) {
  if (!bundle) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Waiting for preview artifacts…
      </div>
    );
  }

  const diff = bundle.campaignDiff?.data;
  const risk = bundle.riskSummary;
  const execution = bundle.executionPlan;
  const reasoning = bundle.reasoningBundle;
  const changedFields = diff?.changed_fields ?? [];
  const needsCreative = changedFields.some((f) => CREATIVE_FIELDS.has(f)) ||
    (risk?.data.blocked_reasons ?? []).includes("creative_change");
  const creativeRefs = needsCreative ? deriveCreativeRefs(diff, execution?.data) : [];

  return (
    <div className="flex flex-col h-full overflow-auto p-4 space-y-4">
      <section className="rounded-lg border bg-background/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">🎯 What Changed</div>
          <Badge variant="outline">Edit</Badge>
        </div>

        {diff ? (
          <div className="space-y-3 text-sm">
            <div>
              <div className="text-xs text-muted-foreground mb-1">Campaign {diff.source_campaign_id}</div>
              <ChangedFieldList
                patch={diff.campaign_patch}
                refKind="campaign"
                refId={diff.source_campaign_id}
                reasoningEntries={reasoning?.data.entries}
              />
            </div>

            {(diff.adset_patches ?? []).map((ap) => (
              <div key={ap.source_adset_id} className="pl-4 border-l-2 border-muted">
                <div className="text-xs text-muted-foreground mb-1">Adset {ap.source_adset_id} — {ap.action}</div>
                <ChangedFieldList
                  patch={ap.fields ?? undefined}
                  refKind="adset"
                  refId={ap.source_adset_id}
                  reasoningEntries={reasoning?.data.entries}
                />
              </div>
            ))}

            {(diff.ad_patches ?? []).map((ap) => (
              <div key={ap.source_ad_id} className="pl-8 border-l-2 border-muted">
                <div className="text-xs text-muted-foreground mb-1">Ad {ap.source_ad_id} — {ap.action}</div>
                <ChangedFieldList
                  patch={ap.fields ?? undefined}
                  refKind="ad"
                  refId={ap.source_ad_id}
                  reasoningEntries={reasoning?.data.entries}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">No diff yet.</div>
        )}
      </section>

      {needsCreative ? (
        <PreviewCreativePreview
          assetRefs={creativeRefs}
          workspaceAssets={workspaceAssets}
          blockedReasons={risk?.data.blocked_reasons}
        />
      ) : null}

      <PreviewRiskHeatmap riskSummary={risk} executionPlan={execution} />

      <Separator />

      <PreviewConfirmButton
        state={confirmState}
        queueGroupId={queueGroupId}
        errorMessage={errorMessage}
        onConfirm={onConfirm}
        onRetry={onRetry}
      />

      <PreviewAuditFooter
        previewId={bundle.previewId}
        ttlSeconds={execution?.data.audit ? 1800 : undefined}
        fingerprint={execution?.data.audit?.payload_fingerprint}
        onRebuild={onRebuild}
      />
    </div>
  );
}

function ChangedFieldList({
  patch,
  refKind,
  refId,
  reasoningEntries,
}: {
  patch: Record<string, unknown> | undefined;
  refKind: "campaign" | "adset" | "ad";
  refId: string;
  reasoningEntries?: ReasoningEntries;
}) {
  const entries = Object.entries(patch ?? {});
  if (entries.length === 0) return <div className="text-xs text-muted-foreground">No field-level change.</div>;
  return (
    <ul className="space-y-1">
      {entries.map(([field, value]) => (
        <li key={field} className="flex items-center gap-2 text-sm">
          <span className="font-medium">{field}:</span>
          <span className="font-mono text-xs">{typeof value === "object" ? JSON.stringify(value) : String(value)}</span>
          <PreviewReasoning
            entries={reasoningEntries}
            forRef={{ kind: "field", id: refId, field }}
          />
        </li>
      ))}
    </ul>
  );
}
```

- [ ] **Step 12.2: Typecheck + commit**

```bash
pnpm exec tsc --noEmit
git add src/features/global-chat/preview/ChatPreviewEdit.tsx
git commit -m "feat(preview): add ChatPreviewEdit variant"
```

---

## Task 13: ChatPreviewDuplicate variant

**Files:**
- Create: `src/features/global-chat/preview/ChatPreviewDuplicate.tsx`

- [ ] **Step 13.1: Create variant**

```tsx
"use client";

import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewConfirmButton, type PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { PreviewReasoning } from "./shared/PreviewReasoning";
import { PreviewCreativePreview } from "./shared/PreviewCreativePreview";
import { deriveSourceTargetMapping, deriveCreativeRefs } from "./shared/preview-derivers";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type {
  CampaignManagePageContext,
  CampaignManagePreviewPayload,
  WorkspaceContext,
} from "@/features/global-chat/global-chat-contract";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  page: CampaignManagePageContext;
  confirmState: PreviewConfirmState;
  queueGroupId?: number;
  errorMessage?: string;
  workspaceAssets: WorkspaceContext["assets"];
  onConfirm: () => void;
  onRetry?: () => void;
  onRebuild?: () => void;
}

export function ChatPreviewDuplicate({
  bundle,
  page,
  confirmState,
  queueGroupId,
  errorMessage,
  workspaceAssets,
  onConfirm,
  onRetry,
  onRebuild,
}: Props) {
  if (!bundle) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Waiting for preview artifacts…
      </div>
    );
  }

  const diff = bundle.campaignDiff?.data;
  const mapping = deriveSourceTargetMapping(diff, page);
  const creativeRefs = deriveCreativeRefs(diff, bundle.executionPlan?.data);
  const reasoning = bundle.reasoningBundle;

  return (
    <div className="flex flex-col h-full overflow-auto p-4 space-y-4">
      <section className="rounded-lg border bg-background/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">🔄 Source → Target Mapping</div>
          <Badge variant="outline">Duplicate</Badge>
        </div>

        {mapping ? (
          <>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="outline">Source {mapping.sourceAdAccountId}</Badge>
              <span className="text-muted-foreground">→</span>
              <Badge variant="outline">Target {mapping.targetAdAccountId}</Badge>
              {mapping.isCrossAccount ? <Badge variant="destructive">Cross-account</Badge> : null}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-md border p-3 space-y-2">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">✓ Preserved</div>
                <ul className="text-sm space-y-1">
                  {mapping.preservedFields.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </div>
              <div className="rounded-md border p-3 space-y-2">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">↔ Adapted</div>
                <ul className="text-sm space-y-1">
                  {mapping.adaptedFields.length === 0 ? (
                    <li className="text-muted-foreground">None</li>
                  ) : (
                    mapping.adaptedFields.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <span>{f}</span>
                        <PreviewReasoning
                          entries={reasoning?.data.entries}
                          forRef={{ kind: "field", id: diff?.source_campaign_id ?? "", field: f }}
                        />
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>

            {mapping.skippedEntities.length > 0 ? (
              <div className="text-xs text-muted-foreground">
                Skipped entities: {mapping.skippedEntities.join(", ")}
              </div>
            ) : null}
          </>
        ) : (
          <div className="text-sm text-muted-foreground">Diff not yet available.</div>
        )}
      </section>

      <PreviewCreativePreview
        assetRefs={creativeRefs}
        workspaceAssets={workspaceAssets}
        blockedReasons={bundle.riskSummary?.data.blocked_reasons}
      />

      <PreviewRiskHeatmap riskSummary={bundle.riskSummary} executionPlan={bundle.executionPlan} />

      <Separator />

      <PreviewConfirmButton
        state={confirmState}
        queueGroupId={queueGroupId}
        errorMessage={errorMessage}
        onConfirm={onConfirm}
        onRetry={onRetry}
      />

      <PreviewAuditFooter
        previewId={bundle.previewId}
        ttlSeconds={1800}
        fingerprint={bundle.executionPlan?.data.audit?.payload_fingerprint}
        onRebuild={onRebuild}
      />
    </div>
  );
}
```

- [ ] **Step 13.2: Typecheck + commit**

```bash
pnpm exec tsc --noEmit
git add src/features/global-chat/preview/ChatPreviewDuplicate.tsx
git commit -m "feat(preview): add ChatPreviewDuplicate variant"
```

---

## Task 14: ChatPreviewCreate variant

**Files:**
- Create: `src/features/global-chat/preview/ChatPreviewCreate.tsx`

**Note:** Depends on BE emitting `agent_interpretation`. Task includes a fallback that reads `lastAssistantMessage` from props if artifact absent.

- [ ] **Step 14.1: Create variant**

```tsx
"use client";

import { PreviewRiskHeatmap } from "./shared/PreviewRiskHeatmap";
import { PreviewAuditFooter } from "./shared/PreviewAuditFooter";
import { PreviewConfirmButton, type PreviewConfirmState } from "./shared/PreviewConfirmButton";
import { PreviewCreativePreview } from "./shared/PreviewCreativePreview";
import { deriveCreativeRefs } from "./shared/preview-derivers";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type {
  CampaignManagePreviewPayload,
  WorkspaceContext,
} from "@/features/global-chat/global-chat-contract";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  confirmState: PreviewConfirmState;
  queueGroupId?: number;
  errorMessage?: string;
  workspaceAssets: WorkspaceContext["assets"];
  lastAssistantMessage?: string;
  onConfirm: () => void;
  onRetry?: () => void;
  onRebuild?: () => void;
}

export function ChatPreviewCreate({
  bundle,
  confirmState,
  queueGroupId,
  errorMessage,
  workspaceAssets,
  lastAssistantMessage,
  onConfirm,
  onRetry,
  onRebuild,
}: Props) {
  if (!bundle) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        Waiting for preview artifacts…
      </div>
    );
  }

  const interpretation = bundle.agentInterpretation?.data;
  const diff = bundle.campaignDiff?.data;
  const creativeRefs = deriveCreativeRefs(diff, bundle.executionPlan?.data);

  return (
    <div className="flex flex-col h-full overflow-auto p-4 space-y-4">
      <section className="rounded-lg border bg-background/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs text-muted-foreground uppercase tracking-[0.18em]">📝 Agent Interpretation</div>
          <Badge variant="outline">Create</Badge>
        </div>

        {interpretation ? (
          <>
            <p className="text-sm">{interpretation.summary}</p>

            {interpretation.parsed_fields.length > 0 ? (
              <ul className="space-y-1 text-sm">
                {interpretation.parsed_fields.map((f) => (
                  <li key={f.label} className="flex items-center gap-2">
                    <span className="font-medium">{f.label}:</span>
                    <span>{f.value}</span>
                    {f.confidence === "assumed" ? (
                      <Badge variant="secondary" className="text-xs">Assumed</Badge>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}

            {interpretation.missing_info.length > 0 ? (
              <div className="rounded-md border border-yellow-500/50 bg-yellow-500/10 p-3 space-y-1 text-sm">
                <div className="font-medium">⚠ Thiếu info</div>
                <ul className="text-xs space-y-0.5">
                  {interpretation.missing_info.map((mi, idx) => (
                    <li key={idx}>
                      {mi.field}
                      {mi.default_used ? <span className="text-muted-foreground"> (default: {mi.default_used})</span> : null}
                      {mi.question ? <span className="text-muted-foreground"> — {mi.question}</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        ) : (
          <div className="rounded-md border border-yellow-500/30 bg-yellow-500/5 p-3 space-y-1 text-sm">
            <div className="text-xs font-medium text-yellow-700">⚠ Agent interpretation chưa arrive — fallback dùng text message</div>
            <p className="whitespace-pre-wrap">{lastAssistantMessage ?? "No message available."}</p>
          </div>
        )}
      </section>

      <PreviewCreativePreview
        assetRefs={creativeRefs}
        workspaceAssets={workspaceAssets}
        blockedReasons={bundle.riskSummary?.data.blocked_reasons}
      />

      <PreviewRiskHeatmap riskSummary={bundle.riskSummary} executionPlan={bundle.executionPlan} />

      <Separator />

      <PreviewConfirmButton
        state={confirmState}
        queueGroupId={queueGroupId}
        errorMessage={errorMessage}
        onConfirm={onConfirm}
        onRetry={onRetry}
      />

      <PreviewAuditFooter
        previewId={bundle.previewId}
        ttlSeconds={1800}
        fingerprint={bundle.executionPlan?.data.audit?.payload_fingerprint}
        onRebuild={onRebuild}
      />
    </div>
  );
}
```

- [ ] **Step 14.2: Typecheck + commit**

```bash
pnpm exec tsc --noEmit
git add src/features/global-chat/preview/ChatPreviewCreate.tsx
git commit -m "feat(preview): add ChatPreviewCreate variant with BE fallback"
```

---

## Task 15: Refactor ChatPreview as variant dispatcher + wire confirm

**Files:**
- Modify: `src/features/global-chat/ChatPreview.tsx`

- [ ] **Step 15.1: Read current ChatPreview.tsx to understand props**

Run: `head -30 src/features/global-chat/ChatPreview.tsx`
Note signature: `ChatPreview({ content, onClose })`.

- [ ] **Step 15.2: Rewrite ChatPreview.tsx**

Overwrite `src/features/global-chat/ChatPreview.tsx`:

```tsx
"use client";

import { useMemo } from "react";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGlobalChat } from "./GlobalChatContext";
import { ChatPreviewEdit } from "./preview/ChatPreviewEdit";
import { ChatPreviewDuplicate } from "./preview/ChatPreviewDuplicate";
import { ChatPreviewCreate } from "./preview/ChatPreviewCreate";
import { type PreviewConfirmState } from "./preview/shared/PreviewConfirmButton";
import type {
  CampaignManagePreviewPayload,
  PreviewPayload,
  WorkspaceContext,
} from "./global-chat-contract";

const RED_REASONS = new Set([
  "objective_change",
  "validation_failed",
  "structural_change",
  "audience_change",
  "cross_account_copy",
  "tenant_mismatch",
  "asset_not_ready",
  "unsafe_drift",
  "single_operation_required",
]);

interface ChatPreviewProps {
  content: PreviewPayload | null;  // legacy signature, kept for backward compat with ChatLayout wire
  onClose: () => void;
  workspaceAssets?: WorkspaceContext["assets"];
  isConfirming?: boolean;
  confirmErrorMessage?: string;
  queueGroupId?: number;
  lastAssistantMessage?: string;
  onConfirm?: (previewId: string) => void;
  onRebuild?: () => void;
  onRetry?: () => void;
}

function deriveConfirmState(
  bundle: CampaignManagePreviewPayload | null,
  isConfirming: boolean,
  errorMessage: string | undefined,
  queueGroupId: number | undefined,
): PreviewConfirmState {
  if (queueGroupId !== undefined) return "published";
  if (errorMessage) return "failed";
  if (isConfirming) return "confirming";
  if (!bundle) return "validating";
  const reasons = bundle.riskSummary?.data.blocked_reasons ?? [];
  if (reasons.some((r) => RED_REASONS.has(r))) return "blocked";
  if (!bundle.riskSummary || !bundle.campaignDiff || !bundle.executionPlan) return "validating";
  return "ready";
}

export function ChatPreview({
  content,
  onClose,
  workspaceAssets = [],
  isConfirming = false,
  confirmErrorMessage,
  queueGroupId,
  lastAssistantMessage,
  onConfirm,
  onRebuild,
  onRetry,
}: ChatPreviewProps) {
  const { agentContext, activePreviewId, previewArtifacts } = useGlobalChat();

  const bundle: CampaignManagePreviewPayload | null = useMemo(() => {
    if (activePreviewId && previewArtifacts[activePreviewId]) return previewArtifacts[activePreviewId];
    if (content && content.type === "campaign_manage") return content;
    return null;
  }, [activePreviewId, previewArtifacts, content]);

  const action = agentContext?.pageContext?.action;
  const confirmState = deriveConfirmState(bundle, isConfirming, confirmErrorMessage, queueGroupId);

  const handleConfirm = () => {
    if (bundle?.previewId && onConfirm) onConfirm(bundle.previewId);
  };

  const isLegacy = content && content.type !== "campaign_manage";

  return (
    <div className="flex flex-col h-full border-l border-primary/30 bg-background/95">
      <div className="flex items-center justify-between px-4 py-2.5 border-b shrink-0">
        <span className="text-xs font-semibold text-primary uppercase tracking-wide">Preview</span>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
          <XIcon className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex-1 overflow-hidden">
        {!bundle && !isLegacy ? (
          <EmptyPreviewWorkspace />
        ) : isLegacy ? (
          <LegacyPreview content={content!} />
        ) : action === "edit" ? (
          <ChatPreviewEdit
            bundle={bundle}
            confirmState={confirmState}
            queueGroupId={queueGroupId}
            errorMessage={confirmErrorMessage}
            workspaceAssets={workspaceAssets}
            onConfirm={handleConfirm}
            onRetry={onRetry}
            onRebuild={onRebuild}
          />
        ) : action === "copy" ? (
          agentContext?.pageContext ? (
            <ChatPreviewDuplicate
              bundle={bundle}
              page={agentContext.pageContext}
              confirmState={confirmState}
              queueGroupId={queueGroupId}
              errorMessage={confirmErrorMessage}
              workspaceAssets={workspaceAssets}
              onConfirm={handleConfirm}
              onRetry={onRetry}
              onRebuild={onRebuild}
            />
          ) : null
        ) : (
          <ChatPreviewCreate
            bundle={bundle}
            confirmState={confirmState}
            queueGroupId={queueGroupId}
            errorMessage={confirmErrorMessage}
            workspaceAssets={workspaceAssets}
            lastAssistantMessage={lastAssistantMessage}
            onConfirm={handleConfirm}
            onRetry={onRetry}
            onRebuild={onRebuild}
          />
        )}
      </div>
    </div>
  );
}

function EmptyPreviewWorkspace() {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="max-w-sm space-y-3 text-center">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Preview Workspace</div>
        <div className="text-lg font-semibold">Agent sẽ hiển thị preview tại đây</div>
        <p className="text-sm text-muted-foreground">
          Diff, risk summary, execution plan và queue result sẽ xuất hiện trong khung này khi agent có artifact để review.
        </p>
      </div>
    </div>
  );
}

function LegacyPreview({ content }: { content: PreviewPayload }) {
  if (content.type === "html" && typeof content.data === "string") {
    return (
      <div className="flex flex-col h-full p-4">
        <div className="text-xs text-muted-foreground uppercase tracking-wide">Type: html</div>
        <div className="mt-3 flex-1 overflow-hidden border rounded">
          <iframe
            title="chat-html-preview"
            srcDoc={content.data as string}
            sandbox=""
            className="w-full h-full"
            style={{ border: "none" }}
          />
        </div>
      </div>
    );
  }
  return (
    <div className="p-4 space-y-3">
      <div className="text-xs text-muted-foreground uppercase tracking-wide">Type: {content.type}</div>
      <pre className="bg-muted rounded-md p-3 text-xs overflow-auto whitespace-pre-wrap break-all">
        {JSON.stringify(content.data, null, 2)}
      </pre>
    </div>
  );
}
```

- [ ] **Step 15.3: Typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: ChatLayout will show errors because it doesn't pass new props yet — fixed in Task 16.

- [ ] **Step 15.4: Commit**

```bash
git add src/features/global-chat/ChatPreview.tsx
git commit -m "refactor(global-chat): ChatPreview dispatches per-action variants + legacy preview fallback"
```

---

## Task 16: Wire ChatLayout — clarification modal + confirm/rebuild handlers + new ChatPreview props

**Files:**
- Modify: `src/features/global-chat/ChatLayout.tsx`

- [ ] **Step 16.1: Read current ChatLayout.tsx**

Run: `cat src/features/global-chat/ChatLayout.tsx`

- [ ] **Step 16.2: Rewrite ChatLayout.tsx**

Overwrite `src/features/global-chat/ChatLayout.tsx`:

```tsx
"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { ChatHistory } from "./ChatHistory";
import { ChatThread } from "./ChatThread";
import { ChatPreview } from "./ChatPreview";
import { PreviewClarificationModal } from "./preview/shared/PreviewClarificationModal";
import { useGlobalChatSessions } from "@/features/global-chat/global-chat-sessions";
import { useGlobalChatMessages } from "@/features/global-chat/use-global-chat-messages";
import {
  mergeCampaignManagePreview,
  type CampaignManagePreviewEvent,
  type PreviewPayload,
} from "./global-chat-contract";
import { useGlobalChat } from "./GlobalChatContext";
import { useSearchParams } from "next/navigation";
import { useKeys } from "@/providers/keys-provider";

export type { PreviewPayload } from "./global-chat-contract";

function extractHtml(content: string): string | null {
  const codeBlock = content.match(/```html\s*([\s\S]*?)```/i);
  if (codeBlock) return codeBlock[1].trim();
  const htmlTag = content.match(/<html[\s\S]*<\/html>/i);
  if (htmlTag) return htmlTag[0].trim();
  const doctype = content.match(/<!DOCTYPE\s+html[\s\S]*/i);
  if (doctype) return doctype[0].trim();
  return null;
}

export function ChatLayout() {
  const [previewOpen, setPreviewOpen] = useState(true);
  const [previewContent, setPreviewContent] = useState<PreviewPayload | null>(null);
  const {
    agentContext,
    upsertPreviewArtifact,
    activePreviewId,
    previewArtifacts,
    clarificationRequest,
    setClarificationRequest,
    clearPreviewState,
  } = useGlobalChat();

  const {
    sessions,
    activeSessionId,
    setActiveSessionId,
    createSession,
    updateSessionTitle,
    updateSessionTimestamp,
  } = useGlobalChatSessions();

  const handlePreviewEvent = (payload: CampaignManagePreviewEvent) => {
    const merged = mergeCampaignManagePreview(
      previewArtifacts[payload.preview_id] ?? null,
      payload,
    );
    upsertPreviewArtifact(payload.preview_id, merged);
    setPreviewContent(merged);
    setPreviewOpen(true);
  };

  const {
    messages,
    isStreaming,
    sendMessage,
    sendConfirmMessage,
    sendClarificationResponse,
  } = useGlobalChatMessages({
    sessionId: activeSessionId,
    onTitleUpdate: updateSessionTitle,
    onTimestampUpdate: updateSessionTimestamp,
    agentContext,
    onPreview: handlePreviewEvent,
  });

  const { keys } = useKeys();
  const searchParams = useSearchParams();
  const adAccountId = searchParams.get("adAccountId") ?? keys.workspace?.manageAdAccounts?.[0]?.id ?? "";

  const workspaceAssets = useMemo(() => {
    // Re-derive from workspaceContext via use-global-chat-messages if exposed; fallback empty.
    return [] as Array<{ code: string; name: string; type: string }>;
  }, [adAccountId]);

  useEffect(() => {
    setPreviewOpen(true);
    setPreviewContent(null);
    clearPreviewState();
  }, [activeSessionId, clearPreviewState]);

  const handleNewChat = () => {
    createSession();
    setPreviewOpen(true);
    setPreviewContent(null);
    clearPreviewState();
  };

  // Auto-open HTML preview when assistant finishes with raw HTML
  const prevStreamingRef = useRef(false);
  useEffect(() => {
    const wasStreaming = prevStreamingRef.current;
    prevStreamingRef.current = isStreaming;
    if (wasStreaming && !isStreaming) {
      const last = messages[messages.length - 1];
      if (last?.role === "assistant" && last.content) {
        const html = extractHtml(last.content);
        if (html) {
          setPreviewContent({ type: "html", data: html });
          setPreviewOpen(true);
        }
      }
    }
  }, [isStreaming, messages]);

  const [isConfirming, setIsConfirming] = useState(false);
  const handleConfirm = async (previewId: string) => {
    setIsConfirming(true);
    try {
      await sendConfirmMessage(previewId);
    } finally {
      setIsConfirming(false);
    }
  };

  const handleRebuild = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (lastUser?.content) sendMessage(lastUser.content);
  };

  const lastAssistantMessage = useMemo(() => {
    return [...messages].reverse().find((m) => m.role === "assistant")?.content;
  }, [messages]);

  const queueGroupId = activePreviewId
    ? previewArtifacts[activePreviewId]?.queueResult?.queue_group_id
    : undefined;

  const lastErrorMeta = useMemo(() => {
    const last = messages[messages.length - 1];
    return last?.role === "assistant" ? last.errorMeta : undefined;
  }, [messages]);

  return (
    <div className="flex h-full overflow-hidden">
      <div className="w-[220px] shrink-0 border-r">
        <ChatHistory
          sessions={sessions}
          activeId={activeSessionId}
          onSelect={setActiveSessionId}
          onNew={handleNewChat}
        />
      </div>
      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel defaultSize={100} minSize={40}>
          <ChatThread messages={messages} isStreaming={isStreaming} onSend={sendMessage} />
        </ResizablePanel>
        {previewOpen && (
          <>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={30} minSize={15} maxSize={50}>
              <ChatPreview
                content={previewContent}
                onClose={() => {
                  setPreviewOpen(false);
                  setPreviewContent(null);
                }}
                workspaceAssets={workspaceAssets}
                isConfirming={isConfirming}
                confirmErrorMessage={lastErrorMeta?.message ?? lastErrorMeta?.rawMessage}
                queueGroupId={queueGroupId}
                lastAssistantMessage={lastAssistantMessage}
                onConfirm={handleConfirm}
                onRebuild={handleRebuild}
                onRetry={handleRebuild}
              />
            </ResizablePanel>
          </>
        )}
      </ResizablePanelGroup>

      <PreviewClarificationModal
        request={clarificationRequest}
        onSubmit={(requestId, choiceId, choiceLabel) => {
          setClarificationRequest(null);
          sendClarificationResponse(requestId, choiceLabel, choiceId);
        }}
      />
    </div>
  );
}
```

- [ ] **Step 16.3: Typecheck full project**

Run: `pnpm exec tsc --noEmit`
Expected: clean (all call sites now consistent).

If errors in `errorMeta?.message` — ChatMessage's errorMeta uses resolved `message` field, should exist. Adjust reference: `lastErrorMeta?.rawMessage` or `messages[-1].content` as fallback.

- [ ] **Step 16.4: Dev server smoke**

Run: `pnpm dev` (if not running) → open browser to http://localhost:3000 → login → navigate to campaign-manage → open chat → verify preview pane renders empty workspace with no console errors.

- [ ] **Step 16.5: Commit**

```bash
git add src/features/global-chat/ChatLayout.tsx
git commit -m "feat(global-chat): wire ChatLayout with variants, clarification modal, confirm/rebuild"
```

---

## Task 17: Cypress e2e — happy Edit flow

**Files:**
- Create: `cypress/e2e/agent_preview_edit.cy.ts`

- [ ] **Step 17.1: Read existing Cypress e2e for login pattern**

Run: `cat cypress/e2e/login.cy.ts cypress/e2e/list_campaigns.cy.ts`
Note the login helper + selectors used.

- [ ] **Step 17.2: Create agent_preview_edit.cy.ts**

```ts
/// <reference types="cypress" />

describe("Agent preview — Edit happy path", () => {
  beforeEach(() => {
    cy.login();
    cy.visit(`/fb/campaigns/?workspaceCode=${Cypress.env("WORKSPACE_CODE")}&adAccountId=${Cypress.env("AD_ACCOUNT_ID")}`);
  });

  it("shows preview pane with 3 zones after agent emits edit preview", () => {
    // Stub POST /api/v1/agent/chat to emit SSE with edit artifacts
    cy.intercept("POST", "**/api/v1/agent/chat", (req) => {
      req.reply({
        statusCode: 200,
        headers: { "content-type": "text/event-stream" },
        body: buildEditSseStream(),
      });
    }).as("agentChat");

    cy.get("[data-testid=open-global-chat]").click();
    cy.get("[data-testid=chat-input]").type("tăng budget 50% adset X{enter}");
    cy.wait("@agentChat");

    // Verify 3 zones render
    cy.contains("What Changed").should("be.visible");
    cy.contains("Risk Assessment").should("be.visible");
    cy.contains("daily_budget").should("be.visible");

    // Verify confirm button state
    cy.contains("Confirm & Publish").should("be.enabled");
  });
});

function buildEditSseStream(): string {
  const events = [
    { type: "preview", preview: { kind: "risk_summary", preview_id: "prv_test", data: { totals: { campaigns: 1, adsets: 1, ads: 0 }, blocked_reasons: [], threshold_profile: "conservative", drift_status: "clean" } } },
    { type: "preview", preview: { kind: "campaign_diff", preview_id: "prv_test", data: { op: "campaign_bundle.edit", source_campaign_id: "fb_1", changed_fields: ["daily_budget"], campaign_patch: {}, adset_patches: [{ source_adset_id: "as_1", action: "update", fields: { daily_budget: 75 } }] } } },
    { type: "preview", preview: { kind: "execution_plan", preview_id: "prv_test", data: { surface: "fb_campaign_manage", action: "edit", creation_type: "", queue_contract: { log_endpoint: "/v1/queue/facebook/log/", queue_endpoint: "/v2/queue/facebook/", api_version: "v2" }, audit: { payload_fingerprint: "abc" }, steps: ["refetch_source", "apply_semantic_patch", "await_follow_up"], blocked_reasons: [] } } },
    { type: "result", session_id: "sess_test" },
  ];
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
}
```

- [ ] **Step 17.3: Run Cypress e2e**

Run: `pnpm exec cypress run --spec cypress/e2e/agent_preview_edit.cy.ts`

If login helper missing or selectors different, adjust using actual selectors from existing `list_campaigns.cy.ts`.

Expected: PASS.

- [ ] **Step 17.4: Commit**

```bash
git add cypress/e2e/agent_preview_edit.cy.ts
git commit -m "test(cypress): add e2e happy path for Edit preview"
```

---

## Task 18: Cypress e2e — Duplicate with clarification + error path

**Files:**
- Create: `cypress/e2e/agent_preview_duplicate.cy.ts`
- Create: `cypress/e2e/agent_preview_error.cy.ts`

- [ ] **Step 18.1: Create duplicate+clarification e2e**

`cypress/e2e/agent_preview_duplicate.cy.ts`:

```ts
/// <reference types="cypress" />

describe("Agent preview — Duplicate with clarification", () => {
  beforeEach(() => {
    cy.login();
    cy.visit(`/fb/campaigns/?workspaceCode=${Cypress.env("WORKSPACE_CODE")}&adAccountId=${Cypress.env("AD_ACCOUNT_ID")}`);
  });

  it("blocks on clarification modal until user picks", () => {
    cy.intercept("POST", "**/api/v1/agent/chat", (req) => {
      const body = req.body as any;
      if (body.clarification_response) {
        req.reply({
          statusCode: 200,
          headers: { "content-type": "text/event-stream" },
          body: buildDuplicateArtifactStream(),
        });
      } else {
        req.reply({
          statusCode: 200,
          headers: { "content-type": "text/event-stream" },
          body: buildClarificationStream(),
        });
      }
    }).as("agentChat");

    cy.get("[data-testid=open-global-chat]").click();
    cy.get("[data-testid=chat-input]").type("copy campaign X to UK ad account{enter}");
    cy.wait("@agentChat");

    // Modal appears
    cy.contains("Agent cần anh quyết").should("be.visible");
    cy.contains("UK không có").should("be.visible");

    // Pick option and submit
    cy.get("label").contains("giữ US page").click();
    cy.contains("Gửi").click();

    cy.wait("@agentChat");

    // Artifacts now arrive
    cy.contains("Source → Target Mapping").should("be.visible");
    cy.contains("Cross-account").should("be.visible");
  });
});

function buildClarificationStream(): string {
  const events = [
    { type: "clarification_request", request: { request_id: "req_1", question: "UK không có page equivalent US. Pick:", options: [{ id: "keep_us", label: "giữ US page", default: true }, { id: "skip", label: "skip page" }], severity: "critical" } },
  ];
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
}

function buildDuplicateArtifactStream(): string {
  const events = [
    { type: "preview", preview: { kind: "risk_summary", preview_id: "prv_dup", data: { totals: { campaigns: 1, adsets: 2, ads: 4 }, blocked_reasons: ["cross_account_copy"], threshold_profile: "conservative", drift_status: "clean" } } },
    { type: "preview", preview: { kind: "campaign_diff", preview_id: "prv_dup", data: { op: "campaign_bundle.copy", source_campaign_id: "fb_1", changed_fields: ["currency"], target_ad_account_id: "act_uk" } } },
    { type: "preview", preview: { kind: "execution_plan", preview_id: "prv_dup", data: { surface: "fb_campaign_manage", action: "copy", creation_type: "manage-campaign", queue_contract: { log_endpoint: "/v1/queue/facebook/log/", queue_endpoint: "/v2/queue/facebook/", api_version: "v2" }, audit: { payload_fingerprint: "def" }, steps: [], blocked_reasons: [] } } },
    { type: "result", session_id: "sess_test" },
  ];
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
}
```

- [ ] **Step 18.2: Create error-path e2e**

`cypress/e2e/agent_preview_error.cy.ts`:

```ts
/// <reference types="cypress" />

describe("Agent preview — V2 error message", () => {
  beforeEach(() => {
    cy.login();
    cy.visit(`/fb/campaigns/?workspaceCode=${Cypress.env("WORKSPACE_CODE")}&adAccountId=${Cypress.env("AD_ACCOUNT_ID")}`);
  });

  it("renders Vietnamese message for INVALID_CAMPAIGN_NAME_FORMAT", () => {
    cy.intercept("POST", "**/api/v1/agent/chat", {
      statusCode: 200,
      headers: { "content-type": "text/event-stream" },
      body: `data: ${JSON.stringify({ type: "error", code: "INVALID_CAMPAIGN_NAME_FORMAT", message: "raw" })}\n\n`,
    }).as("agentChat");

    cy.get("[data-testid=open-global-chat]").click();
    cy.get("[data-testid=chat-input]").type("publish preview{enter}");
    cy.wait("@agentChat");

    cy.contains("11 thành phần").should("be.visible");
  });
});
```

- [ ] **Step 18.3: Run both e2e**

Run: `pnpm exec cypress run --spec "cypress/e2e/agent_preview_*.cy.ts"`

Expected: all pass. Adjust selectors if login helper or test IDs differ.

- [ ] **Step 18.4: Commit**

```bash
git add cypress/e2e/agent_preview_duplicate.cy.ts cypress/e2e/agent_preview_error.cy.ts
git commit -m "test(cypress): add e2e for Duplicate+clarification and error path"
```

---

## Task 19: Manual smoke + final verify

- [ ] **Step 19.1: Dev server full smoke**

Run: `pnpm dev`
Open browser to http://localhost:3000.

**Verify:**
1. Login works — no console errors.
2. Navigate to `/fb/campaigns?...` — open global chat.
3. Send message "hello" — verify chat bubble renders.
4. Verify preview pane renders empty workspace.
5. Click on a campaign row → Edit (if route exists) → verify `agent_context` sets in provider (check React DevTools).
6. Open chat while on edit page → verify agent_context in request body (Network tab).
7. Send "tăng budget" type message → verify 3-zone preview renders (assuming BE is emitting).

- [ ] **Step 19.2: Run all tests**

```bash
pnpm test
pnpm exec cypress run
```

Expected: vitest passes all unit tests; cypress e2e green.

- [ ] **Step 19.3: Typecheck + lint**

```bash
pnpm exec tsc --noEmit
pnpm lint
```

Expected: no errors.

- [ ] **Step 19.4: Final commit + push**

If any lint/typecheck fixes needed, commit those. Then:

```bash
git log --oneline HEAD~20..HEAD
git push origin feature/agent-20260420
```

Expected: all 19 task commits + earlier commits pushed. Branch ready for PR.

- [ ] **Step 19.5: Open PR**

```bash
gh pr create --title "feat: V2 agent campaign upgrade — FE scope" --body "$(cat <<'EOF'
## Summary

Ships 4 FE workstreams aligned with PRD-01/02/03/04:
- Workstream A — V2_ERROR_MESSAGES map (23 codes, resolver wired to SSE error handler + risk heatmap).
- Workstream B — Shared preview primitives (risk heatmap, audit footer with TTL, confirm state machine, reasoning badge, clarification modal, creative preview, derivers).
- Workstream C — Edit + Duplicate per-action variants.
- Workstream D — Create variant with BE fallback.

Extends `global-chat-contract.ts` with 2 new artifact types (agent_interpretation, reasoning_bundle) and clarification request type. Adds `last_preview_id` side-channel to ChatRequest for confirm flow.

## Test plan

- [ ] vitest unit tests pass (`pnpm test`)
- [ ] Cypress e2e pass (`pnpm exec cypress run`)
- [ ] Manual smoke: login → open chat → edit preview → confirm flow
- [ ] BE coordination: verify `agent_interpretation`, `reasoning_bundle`, `clarification_request` emitted from staging
- [ ] Verify no regression in legacy HTML preview (assistant message with `<html>`)
EOF
)"
```

---

## Open items blocking full ship

- BE emit `agent_interpretation` artifact — blocks Create variant (Task 14) fallback accepted but UX degraded.
- BE emit `reasoning_bundle` artifact — blocks reasoning badges in all 3 variants; fallback hides badge (graceful).
- BE emit `clarification_request` SSE event — blocks Duplicate clarification flow (Task 13).
- BE expose `execution_plan.data.preview_ttl_seconds` — currently hardcoded 1800s fallback.
- BE router parse `message + last_preview_id` → dispatch `create_campaign_manage_queue` — blocks confirm flow (Task 16).

If any block, fallback behavior is graceful (artifact absent → show placeholder/empty state) except `last_preview_id` routing which must work for confirm to function.
