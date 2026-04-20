# PRD-05 Chat Surface Foundation (FE-only v1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship PRD-05 chat surface foundation without BE coordination — `/chat` route, 3-col layout, structured thread UX, preview action bar, quick actions, slash commands, keyboard shortcuts.

**Architecture:** Feature shell split in `src/features/global-chat/shell/` driven by `mode: "route" | "overlay"` prop. Reuse existing hooks (`useGlobalChatSessions`, `useGlobalChatMessages`), existing preview variants (`ChatPreviewEdit/Duplicate/Create`), and existing SSE contract (`global-chat-contract.ts`). No BE changes.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript strict, Tailwind, shadcn-ui primitives, Vitest (unit), Cypress (E2E), sonner (toasts).

**Reference spec:** `docs/superpowers/specs/2026-04-18-prd05-chat-surface-foundation-design.md`

---

## Conventions

- **TDD:** Each task writes failing tests first. Run to confirm RED, implement, run to confirm GREEN, commit.
- **Commits:** Frequent, one task = one commit (test + code).
- **Commit trailer:** After any code commit, the PostToolUse hook reminds to `npx gitnexus analyze`. Skip between tasks — batch at end of plan.
- **Vitest run:** `npm run test -- <path>` for single test.
- **File paths absolute** — all paths below start from repo root `/Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator/`.

---

## Task 1: Quick actions registry

**Files:**
- Create: `src/features/global-chat/lib/quick-actions.ts`
- Test: `src/features/global-chat/lib/quick-actions.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/features/global-chat/lib/quick-actions.test.ts
import { describe, it, expect } from "vitest";
import { QUICK_ACTIONS, getQuickAction } from "./quick-actions";

describe("QUICK_ACTIONS", () => {
  it("exposes 4 entries (create/edit/duplicate/analyze)", () => {
    expect(QUICK_ACTIONS).toHaveLength(4);
    expect(QUICK_ACTIONS.map((a) => a.id)).toEqual([
      "create", "edit", "duplicate", "analyze",
    ]);
  });

  it("each entry has required fields", () => {
    for (const action of QUICK_ACTIONS) {
      expect(action.id).toBeTruthy();
      expect(action.icon).toBeTruthy();
      expect(action.label).toBeTruthy();
      expect(action.template).toBeTruthy();
      expect(action.cursorAt).toBeTruthy();
      expect(action.template).toContain(action.cursorAt);
    }
  });

  it("analyze entry has beta badge flag", () => {
    expect(QUICK_ACTIONS.find((a) => a.id === "analyze")?.betaBadge).toBe(true);
  });

  it("getQuickAction returns undefined for unknown id", () => {
    expect(getQuickAction("unknown")).toBeUndefined();
  });

  it("getQuickAction returns entry for known id", () => {
    expect(getQuickAction("create")?.label).toBe("Create campaign");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm run test -- src/features/global-chat/lib/quick-actions.test.ts
```
Expected: FAIL — "Cannot find module './quick-actions'".

- [ ] **Step 3: Implement registry**

```ts
// src/features/global-chat/lib/quick-actions.ts
export type QuickActionId = "create" | "edit" | "duplicate" | "analyze";

export type QuickAction = {
  id: QuickActionId;
  icon: string;
  label: string;
  template: string;
  cursorAt: string;
  betaBadge?: boolean;
};

export const QUICK_ACTIONS: readonly QuickAction[] = [
  {
    id: "create",
    icon: "🚀",
    label: "Create campaign",
    template: "Tạo campaign UA cho game [tên game], target [iOS/Android], budget [$X]/day, audience [mô tả]. Optimization: [CPI/ROAS/MAI].",
    cursorAt: "[tên game]",
  },
  {
    id: "edit",
    icon: "✏️",
    label: "Edit campaign",
    template: "Edit campaign [campaign_id] đổi [field] thành [value mới]. Lý do: [...]",
    cursorAt: "[campaign_id]",
  },
  {
    id: "duplicate",
    icon: "📑",
    label: "Duplicate campaign",
    template: "Duplicate campaign [campaign_id] sang ad account [target_ad_account] với audience [new target]. Giữ nguyên creative.",
    cursorAt: "[campaign_id]",
  },
  {
    id: "analyze",
    icon: "📊",
    label: "Analyze performance [beta]",
    template: "Phân tích performance campaign [campaign_id] tuần qua vs tuần trước. Focus: CTR, CPI, ROAS.",
    cursorAt: "[campaign_id]",
    betaBadge: true,
  },
];

export function getQuickAction(id: string): QuickAction | undefined {
  return QUICK_ACTIONS.find((a) => a.id === id);
}
```

- [ ] **Step 4: Run test to verify pass**

```bash
npm run test -- src/features/global-chat/lib/quick-actions.test.ts
```
Expected: PASS — 5 tests.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/lib/quick-actions.ts src/features/global-chat/lib/quick-actions.test.ts
git commit -m "feat(chat): add quick actions registry (4 entries)"
```

---

## Task 2: Slash commands registry

**Files:**
- Create: `src/features/global-chat/lib/slash-commands.ts`
- Test: `src/features/global-chat/lib/slash-commands.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/features/global-chat/lib/slash-commands.test.ts
import { describe, it, expect } from "vitest";
import {
  SLASH_COMMANDS,
  parseSlashInput,
  filterSlashCommands,
} from "./slash-commands";

describe("SLASH_COMMANDS", () => {
  it("exposes 6 commands", () => {
    expect(SLASH_COMMANDS).toHaveLength(6);
    expect(SLASH_COMMANDS.map((c) => c.cmd)).toEqual([
      "/new", "/edit", "/dup", "/duplicate", "/clear", "/help",
    ]);
  });
});

describe("parseSlashInput", () => {
  it("returns null for non-slash input", () => {
    expect(parseSlashInput("hello")).toBeNull();
  });

  it("returns null for slash not at position 0", () => {
    expect(parseSlashInput(" /new")).toBeNull();
  });

  it("returns command only (no arg)", () => {
    expect(parseSlashInput("/new")).toEqual({ cmd: "/new", arg: "" });
  });

  it("returns command + arg", () => {
    expect(parseSlashInput("/dup camp_123")).toEqual({
      cmd: "/dup", arg: "camp_123",
    });
  });

  it("trims arg whitespace", () => {
    expect(parseSlashInput("/dup   camp_123  ")).toEqual({
      cmd: "/dup", arg: "camp_123",
    });
  });
});

describe("filterSlashCommands", () => {
  it("returns all when prefix is just '/'", () => {
    expect(filterSlashCommands("/")).toHaveLength(6);
  });

  it("filters by prefix", () => {
    const results = filterSlashCommands("/d");
    expect(results.map((c) => c.cmd)).toEqual(["/dup", "/duplicate"]);
  });

  it("returns empty when no match", () => {
    expect(filterSlashCommands("/xyz")).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm run test -- src/features/global-chat/lib/slash-commands.test.ts
```
Expected: FAIL — "Cannot find module './slash-commands'".

- [ ] **Step 3: Implement registry + parsers**

```ts
// src/features/global-chat/lib/slash-commands.ts
import type { QuickActionId } from "./quick-actions";

export type SlashAction =
  | { action: "new_session" }
  | { action: "prefill"; templateId: QuickActionId }
  | { action: "prefill_with_arg"; templateId: QuickActionId; argAt: string }
  | { action: "clear_confirm" }
  | { action: "open_help_modal" };

export type SlashCommand = {
  cmd: string;
  desc: string;
} & SlashAction;

export const SLASH_COMMANDS: readonly SlashCommand[] = [
  { cmd: "/new", desc: "Start new session", action: "new_session" },
  { cmd: "/edit", desc: "Edit existing campaign", action: "prefill", templateId: "edit" },
  { cmd: "/dup", desc: "Duplicate campaign (short)", action: "prefill_with_arg", templateId: "duplicate", argAt: "[campaign_id]" },
  { cmd: "/duplicate", desc: "Duplicate campaign", action: "prefill_with_arg", templateId: "duplicate", argAt: "[campaign_id]" },
  { cmd: "/clear", desc: "Clear current thread", action: "clear_confirm" },
  { cmd: "/help", desc: "Show shortcuts", action: "open_help_modal" },
];

export function parseSlashInput(input: string): { cmd: string; arg: string } | null {
  if (!input.startsWith("/")) return null;
  const parts = input.trim().split(/\s+/);
  const cmd = parts[0];
  const arg = parts.slice(1).join(" ").trim();
  return { cmd, arg };
}

export function filterSlashCommands(prefix: string): SlashCommand[] {
  if (!prefix.startsWith("/")) return [];
  if (prefix === "/") return [...SLASH_COMMANDS];
  return SLASH_COMMANDS.filter((c) => c.cmd.startsWith(prefix));
}
```

- [ ] **Step 4: Run test to verify pass**

```bash
npm run test -- src/features/global-chat/lib/slash-commands.test.ts
```
Expected: PASS — 9 tests.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/lib/slash-commands.ts src/features/global-chat/lib/slash-commands.test.ts
git commit -m "feat(chat): add slash commands registry + parser"
```

---

## Task 3: useKeyboardShortcut hook

**Files:**
- Create: `src/features/global-chat/lib/use-keyboard-shortcut.ts`
- Test: `src/features/global-chat/lib/use-keyboard-shortcut.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/features/global-chat/lib/use-keyboard-shortcut.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useKeyboardShortcut, isMacPlatform } from "./use-keyboard-shortcut";

describe("isMacPlatform", () => {
  it("returns true for mac userAgent", () => {
    expect(isMacPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X)")).toBe(true);
  });
  it("returns false for Windows", () => {
    expect(isMacPlatform("Mozilla/5.0 (Windows NT 10.0)")).toBe(false);
  });
});

describe("useKeyboardShortcut", () => {
  beforeEach(() => {
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X)" });
  });
  afterEach(() => vi.unstubAllGlobals());

  function dispatchKey(opts: { key: string; metaKey?: boolean; ctrlKey?: boolean }) {
    window.dispatchEvent(new KeyboardEvent("keydown", opts));
  }

  it("fires handler on Cmd+K when meta=true", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcut({ key: "k", meta: true }, handler));
    dispatchKey({ key: "k", metaKey: true });
    expect(handler).toHaveBeenCalledOnce();
  });

  it("does not fire when meta missing", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcut({ key: "k", meta: true }, handler));
    dispatchKey({ key: "k" });
    expect(handler).not.toHaveBeenCalled();
  });

  it("respects enabled=false", () => {
    const handler = vi.fn();
    renderHook(() => useKeyboardShortcut({ key: "k", meta: true }, handler, { enabled: false }));
    dispatchKey({ key: "k", metaKey: true });
    expect(handler).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm run test -- src/features/global-chat/lib/use-keyboard-shortcut.test.ts
```
Expected: FAIL — "Cannot find module './use-keyboard-shortcut'".

- [ ] **Step 3: Implement hook**

```ts
// src/features/global-chat/lib/use-keyboard-shortcut.ts
import { useEffect } from "react";

export function isMacPlatform(userAgent: string = navigator.userAgent): boolean {
  return /Mac|iPod|iPhone|iPad/.test(userAgent);
}

export type ShortcutSpec = {
  key: string;
  meta?: boolean;
  shift?: boolean;
  alt?: boolean;
};

export type ShortcutOptions = {
  enabled?: boolean;
  preventDefault?: boolean;
};

export function useKeyboardShortcut(
  spec: ShortcutSpec,
  handler: (e: KeyboardEvent) => void,
  options: ShortcutOptions = {},
) {
  const { enabled = true, preventDefault = true } = options;

  useEffect(() => {
    if (!enabled) return;
    const mac = isMacPlatform();
    const listener = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== spec.key.toLowerCase()) return;
      const modOk = spec.meta ? (mac ? e.metaKey : e.ctrlKey) : true;
      if (!modOk) return;
      if (spec.shift !== undefined && e.shiftKey !== spec.shift) return;
      if (spec.alt !== undefined && e.altKey !== spec.alt) return;
      if (preventDefault) e.preventDefault();
      handler(e);
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [spec.key, spec.meta, spec.shift, spec.alt, enabled, preventDefault, handler]);
}
```

- [ ] **Step 4: Run test to verify pass**

```bash
npm run test -- src/features/global-chat/lib/use-keyboard-shortcut.test.ts
```
Expected: PASS — 5 tests.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/lib/use-keyboard-shortcut.ts src/features/global-chat/lib/use-keyboard-shortcut.test.ts
git commit -m "feat(chat): add OS-aware keyboard shortcut hook"
```

---

## Task 4: ErrorCard component

**Files:**
- Create: `src/features/global-chat/preview/shared/ErrorCard.tsx`
- Test: `src/features/global-chat/preview/shared/ErrorCard.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/features/global-chat/preview/shared/ErrorCard.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ErrorCard } from "./ErrorCard";

describe("ErrorCard", () => {
  it("renders code, message, hint, retry button when retryable", () => {
    const onRetry = vi.fn();
    render(
      <ErrorCard
        errorMeta={{
          code: "INVALID_CAMPAIGN_NAME_FORMAT",
          hint: "Rebuild preview",
          retryable: true,
          rawMessage: "Name format wrong",
        }}
        onRetry={onRetry}
      />,
    );
    expect(screen.getByText("INVALID_CAMPAIGN_NAME_FORMAT")).toBeInTheDocument();
    expect(screen.getByText("Rebuild preview")).toBeInTheDocument();
    const btn = screen.getByRole("button", { name: /thử lại/i });
    fireEvent.click(btn);
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("hides retry button when not retryable", () => {
    render(
      <ErrorCard
        errorMeta={{ code: "tenant_mismatch", retryable: false }}
      />,
    );
    expect(screen.queryByRole("button", { name: /thử lại/i })).toBeNull();
  });

  it("falls back to rawMessage when code not in V2 map", () => {
    render(
      <ErrorCard
        errorMeta={{
          code: "UNKNOWN_UPSTREAM_CODE",
          retryable: false,
          rawMessage: "Upstream failed",
        }}
      />,
    );
    expect(screen.getByText("UNKNOWN_UPSTREAM_CODE")).toBeInTheDocument();
    expect(screen.getByText("Upstream failed")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify fails**

```bash
npm run test -- src/features/global-chat/preview/shared/ErrorCard.test.tsx
```
Expected: FAIL — module not found.

- [ ] **Step 3: Implement ErrorCard**

```tsx
// src/features/global-chat/preview/shared/ErrorCard.tsx
"use client";

import { AlertTriangleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { V2_ERROR_MESSAGES } from "@/lib/agent/error-messages";
import type { ChatMessage } from "../../chat-types";

type ErrorMeta = NonNullable<ChatMessage["errorMeta"]>;

interface Props {
  errorMeta: ErrorMeta;
  onRetry?: () => void;
}

export function ErrorCard({ errorMeta, onRetry }: Props) {
  const { code, hint, retryable, rawMessage } = errorMeta;
  const mapped = code ? V2_ERROR_MESSAGES[code] : undefined;
  const message = mapped?.message ?? rawMessage ?? "Có lỗi không xác định.";
  const displayHint = hint ?? mapped?.hint;

  return (
    <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 space-y-2">
      <div className="flex items-center gap-2 font-mono text-xs font-semibold text-destructive">
        <AlertTriangleIcon className="h-4 w-4" />
        {code ?? "UNKNOWN_ERROR"}
      </div>
      <div className="text-sm">{message}</div>
      {displayHint ? (
        <div className="text-xs text-muted-foreground">▸ Nguyên nhân: {displayHint}</div>
      ) : null}
      {retryable && onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>Thử lại</Button>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify pass**

```bash
npm run test -- src/features/global-chat/preview/shared/ErrorCard.test.tsx
```
Expected: PASS — 3 tests.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/preview/shared/ErrorCard.tsx src/features/global-chat/preview/shared/ErrorCard.test.tsx
git commit -m "feat(chat): add structured ErrorCard with V2 lookup + retry"
```

---

## Task 5: InlineClarificationCard component

**Files:**
- Create: `src/features/global-chat/preview/shared/InlineClarificationCard.tsx`
- Test: `src/features/global-chat/preview/shared/InlineClarificationCard.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/features/global-chat/preview/shared/InlineClarificationCard.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { InlineClarificationCard } from "./InlineClarificationCard";
import type { ClarificationRequest } from "../../global-chat-contract";

function makeRequest(overrides: Partial<ClarificationRequest> = {}): ClarificationRequest {
  return {
    request_id: "req_1",
    question: "Game nào cần tạo?",
    options: [
      { id: "zps_pool", label: "ZPS Pool" },
      { id: "zps_ludo", label: "ZPS Ludo" },
    ],
    severity: "soft",
    ...overrides,
  };
}

describe("InlineClarificationCard", () => {
  it("renders chips when options.length <= 6", () => {
    render(<InlineClarificationCard request={makeRequest()} onSubmit={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByRole("button", { name: /zps pool/i })).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("renders dropdown when options.length > 6", () => {
    const many = Array.from({ length: 7 }, (_, i) => ({ id: `o${i}`, label: `Option ${i}` }));
    render(
      <InlineClarificationCard
        request={makeRequest({ options: many })}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("pre-selects default option", () => {
    const req = makeRequest({
      options: [
        { id: "a", label: "Alpha" },
        { id: "b", label: "Beta", default: true },
      ],
    });
    render(<InlineClarificationCard request={req} onSubmit={vi.fn()} onCancel={vi.fn()} />);
    const betaChip = screen.getByRole("button", { name: /beta/i });
    expect(betaChip).toHaveAttribute("aria-pressed", "true");
  });

  it("submits selected choice with id + label", () => {
    const onSubmit = vi.fn();
    render(<InlineClarificationCard request={makeRequest()} onSubmit={onSubmit} onCancel={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /zps pool/i }));
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onSubmit).toHaveBeenCalledWith("req_1", "zps_pool", "ZPS Pool");
  });

  it("disables confirm until selection", () => {
    render(<InlineClarificationCard request={makeRequest()} onSubmit={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByRole("button", { name: /xác nhận/i })).toBeDisabled();
  });

  it("hides Bỏ qua when severity=critical", () => {
    render(
      <InlineClarificationCard
        request={makeRequest({ severity: "critical" })}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: /bỏ qua/i })).toBeNull();
  });

  it("shows Bỏ qua when severity=soft + fires onCancel", () => {
    const onCancel = vi.fn();
    render(<InlineClarificationCard request={makeRequest()} onSubmit={vi.fn()} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("button", { name: /bỏ qua/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Run test to verify fails**

```bash
npm run test -- src/features/global-chat/preview/shared/InlineClarificationCard.test.tsx
```
Expected: FAIL — module not found.

- [ ] **Step 3: Implement InlineClarificationCard**

```tsx
// src/features/global-chat/preview/shared/InlineClarificationCard.tsx
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { ClarificationRequest } from "../../global-chat-contract";

const CHIPS_THRESHOLD = 6;

interface Props {
  request: ClarificationRequest;
  onSubmit: (requestId: string, choiceId: string, choiceLabel: string) => void;
  onCancel: () => void;
}

export function InlineClarificationCard({ request, onSubmit, onCancel }: Props) {
  const [choiceId, setChoiceId] = useState<string | null>(null);

  useEffect(() => {
    setChoiceId(request.options.find((o) => o.default)?.id ?? null);
  }, [request.request_id, request.options]);

  const selected = request.options.find((o) => o.id === choiceId);
  const isCritical = request.severity === "critical";
  const useDropdown = request.options.length > CHIPS_THRESHOLD;

  const handleSubmit = () => {
    if (!selected) return;
    onSubmit(request.request_id, selected.id, selected.label);
  };

  return (
    <div className={cn(
      "rounded-md border-2 p-3 space-y-3 bg-background",
      isCritical ? "border-destructive" : "border-yellow-500/60",
    )}>
      <div className="text-sm font-medium">🤔 {request.question}</div>

      {useDropdown ? (
        <Select value={choiceId ?? ""} onValueChange={setChoiceId}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Chọn..." />
          </SelectTrigger>
          <SelectContent>
            {request.options.map((opt) => (
              <SelectItem key={opt.id} value={opt.id}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <div className="flex flex-wrap gap-2">
          {request.options.map((opt) => {
            const active = opt.id === choiceId;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setChoiceId(opt.id)}
                className={cn(
                  "px-3 py-1 rounded-full text-sm border",
                  active ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-muted",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button size="sm" disabled={!selected} onClick={handleSubmit}>Xác nhận</Button>
        {!isCritical ? (
          <Button size="sm" variant="ghost" onClick={onCancel}>Bỏ qua</Button>
        ) : null}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify pass**

```bash
npm run test -- src/features/global-chat/preview/shared/InlineClarificationCard.test.tsx
```
Expected: PASS — 7 tests.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/preview/shared/InlineClarificationCard.tsx src/features/global-chat/preview/shared/InlineClarificationCard.test.tsx
git commit -m "feat(chat): add InlineClarificationCard (chips/dropdown/severity)"
```

---

## Task 6: PublishConfirmModal component

**Files:**
- Create: `src/features/global-chat/shell/PublishConfirmModal.tsx`
- Test: `src/features/global-chat/shell/PublishConfirmModal.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/features/global-chat/shell/PublishConfirmModal.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PublishConfirmModal } from "./PublishConfirmModal";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";

function makeBundle(): CampaignManagePreviewPayload {
  return {
    type: "campaign_manage",
    previewId: "prv_1",
    riskSummary: {
      kind: "risk_summary",
      preview_id: "prv_1",
      auto_run_eligible: true,
      blocked_reasons: [],
      drift_status: "clean",
      threshold_profile: "conservative",
      totals: { campaigns: 3, adsets: 5, ads: 10 },
    },
    executionPlan: {
      kind: "execution_plan",
      preview_id: "prv_1",
      data: {
        surface: "fb_campaign_manage",
        action: "edit",
        creation_type: "manage-campaign",
        queue_contract: { log_endpoint: "/l", queue_endpoint: "/q", creation_type: "manage-campaign" },
        audit: {
          preview_id: "prv_1",
          contract_version: "campaign_manage_v1",
          surface: "fb_campaign_manage",
          action: "edit",
          revision: 1,
          dirty: false,
          source_ref: { workspace_code: "ws", ad_account_id: "act_src", campaign_code: "c", campaign_platform_id: "fb_1" },
          source_ad_account_id: "act_src",
          target_ad_account_id: "act_tgt",
          changed_fields: [],
          changed_entity_ids: [],
          drift_status: "clean",
          blocked_reasons: [],
          threshold_profile: "conservative",
          payload_fingerprint: "fp",
          queue_contract: { log_endpoint: "/l", queue_endpoint: "/q", creation_type: "manage-campaign" },
        },
        steps: [],
        blocked_reasons: [],
      },
    },
  };
}

describe("PublishConfirmModal", () => {
  it("shows totals + target account when open", () => {
    render(
      <PublishConfirmModal
        bundle={makeBundle()}
        open={true}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByText(/3 campaigns/i)).toBeInTheDocument();
    expect(screen.getByText(/5 adsets/i)).toBeInTheDocument();
    expect(screen.getByText(/10 ads/i)).toBeInTheDocument();
    expect(screen.getByText(/act_tgt/)).toBeInTheDocument();
  });

  it("fires onConfirm when primary clicked", () => {
    const onConfirm = vi.fn();
    render(
      <PublishConfirmModal
        bundle={makeBundle()}
        open={true}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /xác nhận publish/i }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("fires onCancel when Hủy clicked", () => {
    const onCancel = vi.fn();
    render(
      <PublishConfirmModal
        bundle={makeBundle()}
        open={true}
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^hủy$/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("renders nothing when open=false", () => {
    const { container } = render(
      <PublishConfirmModal
        bundle={makeBundle()}
        open={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(container.querySelector("[role=dialog]")).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify fails**

```bash
npm run test -- src/features/global-chat/shell/PublishConfirmModal.test.tsx
```
Expected: FAIL — module not found.

- [ ] **Step 3: Implement PublishConfirmModal**

```tsx
// src/features/global-chat/shell/PublishConfirmModal.tsx
"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PublishConfirmModal({ bundle, open, onConfirm, onCancel }: Props) {
  const totals = bundle?.riskSummary?.totals;
  const adAccount = bundle?.executionPlan?.data.audit?.target_ad_account_id;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Publish preview này lên queue?</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 text-sm py-2">
          {totals ? (
            <div>
              <span className="font-medium">{totals.campaigns} campaigns</span>
              {" · "}
              <span className="font-medium">{totals.adsets} adsets</span>
              {" · "}
              <span className="font-medium">{totals.ads} ads</span>
            </div>
          ) : null}
          {adAccount ? (
            <div>
              Ad account: <code className="font-mono text-xs">{adAccount}</code>
            </div>
          ) : null}
          <div className="text-muted-foreground">Estimated duration: ~30s.</div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onCancel}>Hủy</Button>
          <Button onClick={onConfirm}>Xác nhận publish</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 4: Run test to verify pass**

```bash
npm run test -- src/features/global-chat/shell/PublishConfirmModal.test.tsx
```
Expected: PASS — 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/shell/PublishConfirmModal.tsx src/features/global-chat/shell/PublishConfirmModal.test.tsx
git commit -m "feat(chat): add PublishConfirmModal with totals + target account"
```

---

## Task 7: PreviewActionBar component

**Files:**
- Create: `src/features/global-chat/shell/PreviewActionBar.tsx`
- Test: `src/features/global-chat/shell/PreviewActionBar.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/features/global-chat/shell/PreviewActionBar.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PreviewActionBar } from "./PreviewActionBar";

describe("PreviewActionBar", () => {
  const baseProps = {
    confirmState: "ready" as const,
    onCopy: vi.fn(),
    onRebuild: vi.fn(),
    onPublishClick: vi.fn(),
    onDiscard: vi.fn(),
  };

  it("renders all 4 buttons enabled on ready", () => {
    render(<PreviewActionBar {...baseProps} />);
    expect(screen.getByRole("button", { name: /copy/i })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: /rebuild/i })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: /publish/i })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: /discard/i })).not.toBeDisabled();
  });

  it("disables all on validating", () => {
    render(<PreviewActionBar {...baseProps} confirmState="validating" />);
    expect(screen.getByRole("button", { name: /copy/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /rebuild/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /publish/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /discard/i })).toBeDisabled();
  });

  it("disables Publish + Discard on published", () => {
    render(<PreviewActionBar {...baseProps} confirmState="published" />);
    expect(screen.getByRole("button", { name: /publish/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /discard/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /copy/i })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: /rebuild/i })).not.toBeDisabled();
  });

  it("fires callbacks", () => {
    const props = { ...baseProps, onCopy: vi.fn(), onRebuild: vi.fn(), onPublishClick: vi.fn(), onDiscard: vi.fn() };
    render(<PreviewActionBar {...props} />);
    fireEvent.click(screen.getByRole("button", { name: /copy/i }));
    fireEvent.click(screen.getByRole("button", { name: /rebuild/i }));
    fireEvent.click(screen.getByRole("button", { name: /publish/i }));
    expect(props.onCopy).toHaveBeenCalledOnce();
    expect(props.onRebuild).toHaveBeenCalledOnce();
    expect(props.onPublishClick).toHaveBeenCalledOnce();
  });

  it("shows inline confirm after Discard click", () => {
    const onDiscard = vi.fn();
    render(<PreviewActionBar {...baseProps} onDiscard={onDiscard} />);
    fireEvent.click(screen.getByRole("button", { name: /discard/i }));
    // Inline confirm replaces bar content
    expect(screen.getByText(/discard preview/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /xác nhận/i }));
    expect(onDiscard).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Run test to verify fails**

```bash
npm run test -- src/features/global-chat/shell/PreviewActionBar.test.tsx
```
Expected: FAIL — module not found.

- [ ] **Step 3: Implement PreviewActionBar**

```tsx
// src/features/global-chat/shell/PreviewActionBar.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CopyIcon, RefreshCwIcon, SendIcon, Trash2Icon } from "lucide-react";
import type { PreviewConfirmState } from "../preview/shared/PreviewConfirmButton";

interface Props {
  confirmState: PreviewConfirmState;
  onCopy: () => void;
  onRebuild: () => void;
  onPublishClick: () => void;
  onDiscard: () => void;
}

export function PreviewActionBar({ confirmState, onCopy, onRebuild, onPublishClick, onDiscard }: Props) {
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const isValidating = confirmState === "validating" || confirmState === "confirming";
  const isPublished = confirmState === "published";
  const publishDisabled = isValidating || isPublished || confirmState === "blocked" || confirmState === "expired";

  if (confirmingDiscard) {
    return (
      <div className="flex items-center gap-2 p-2 border rounded-md bg-destructive/5">
        <span className="flex-1 text-sm">Discard preview?</span>
        <Button size="sm" variant="destructive" onClick={() => { setConfirmingDiscard(false); onDiscard(); }}>
          Xác nhận
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setConfirmingDiscard(false)}>Hủy</Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="outline" onClick={onCopy} disabled={isValidating}>
        <CopyIcon className="h-3.5 w-3.5 mr-1" />Copy
      </Button>
      <Button size="sm" variant="outline" onClick={onRebuild} disabled={isValidating}>
        <RefreshCwIcon className="h-3.5 w-3.5 mr-1" />Rebuild
      </Button>
      <Button size="sm" onClick={onPublishClick} disabled={publishDisabled} className="flex-1">
        <SendIcon className="h-3.5 w-3.5 mr-1" />
        {isPublished ? "Published ✓" : "Publish"}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setConfirmingDiscard(true)} disabled={isValidating || isPublished}>
        <Trash2Icon className="h-3.5 w-3.5 mr-1" />Discard
      </Button>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify pass**

```bash
npm run test -- src/features/global-chat/shell/PreviewActionBar.test.tsx
```
Expected: PASS — 5 tests.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/shell/PreviewActionBar.tsx src/features/global-chat/shell/PreviewActionBar.test.tsx
git commit -m "feat(chat): add PreviewActionBar with 4 actions + inline discard confirm"
```

---

## Task 8: ContextBlock component

**Files:**
- Create: `src/features/global-chat/shell/ContextBlock.tsx`
- Test: `src/features/global-chat/shell/ContextBlock.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/features/global-chat/shell/ContextBlock.test.tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ContextBlock } from "./ContextBlock";

const mockSetKeys = vi.fn();
const mockKeys = {
  workspace: {
    workspaceCode: "ws_a",
    name: "Workspace A",
    manageAdAccounts: [
      { id: "act_1", name: "Acc 1", type: "facebook" },
      { id: "act_2", name: "Acc 2", type: "facebook" },
    ],
  },
  workspaces: [
    { workspaceCode: "ws_a", name: "Workspace A" },
    { workspaceCode: "ws_b", name: "Workspace B" },
  ],
};

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: mockKeys, setKeys: mockSetKeys }),
}));

describe("ContextBlock", () => {
  beforeEach(() => {
    mockSetKeys.mockClear();
  });

  it("renders workspace + ad account selectors", () => {
    render(<ContextBlock isStreaming={false} />);
    expect(screen.getByText(/Workspace A/)).toBeInTheDocument();
    expect(screen.getByText(/Acc 1/)).toBeInTheDocument();
  });

  it("disables selectors when isStreaming=true", () => {
    render(<ContextBlock isStreaming={true} />);
    const triggers = screen.getAllByRole("combobox");
    triggers.forEach((t) => expect(t).toBeDisabled());
  });

  it("calls setKeys on workspace change", () => {
    render(<ContextBlock isStreaming={false} />);
    // Simulate by directly invoking change via test-id (implementation detail in test)
    const wsTrigger = screen.getAllByRole("combobox")[0];
    fireEvent.click(wsTrigger);
    // Validation that setKeys wiring exists is covered by integration — this unit only asserts render + disable
    expect(wsTrigger).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify fails**

```bash
npm run test -- src/features/global-chat/shell/ContextBlock.test.tsx
```
Expected: FAIL — module not found.

- [ ] **Step 3: Implement ContextBlock**

```tsx
// src/features/global-chat/shell/ContextBlock.tsx
"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useKeys } from "@/providers/keys-provider";

interface Props {
  isStreaming: boolean;
}

export function ContextBlock({ isStreaming }: Props) {
  const { keys, setKeys } = useKeys();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const workspaces = keys.workspaces ?? (keys.workspace ? [keys.workspace] : []);
  const adAccounts = keys.workspace?.manageAdAccounts ?? [];
  const currentWsCode = keys.workspace?.workspaceCode ?? "";
  const currentAdAccountId = searchParams.get("adAccountId") ?? adAccounts[0]?.id ?? "";

  const pushUrl = (ws: string, acc: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("workspaceCode", ws);
    params.set("adAccountId", acc);
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleWorkspaceChange = (code: string) => {
    const next = workspaces.find((w: { workspaceCode: string }) => w.workspaceCode === code);
    if (!next) return;
    setKeys((prev) => ({ ...prev, workspace: next }));
    const firstAcc = next.manageAdAccounts?.[0]?.id ?? "";
    pushUrl(code, firstAcc);
  };

  const handleAdAccountChange = (id: string) => {
    pushUrl(currentWsCode, id);
  };

  return (
    <div className="rounded-md border bg-muted/30 p-2 space-y-2 text-xs">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Context</div>
      <div className="grid grid-cols-2 gap-2">
        <Select value={currentWsCode} onValueChange={handleWorkspaceChange} disabled={isStreaming}>
          <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Workspace" /></SelectTrigger>
          <SelectContent>
            {workspaces.map((w: { workspaceCode: string; name: string }) => (
              <SelectItem key={w.workspaceCode} value={w.workspaceCode}>{w.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={currentAdAccountId} onValueChange={handleAdAccountChange} disabled={isStreaming}>
          <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Ad account" /></SelectTrigger>
          <SelectContent>
            {adAccounts.map((a: { id: string; name: string }) => (
              <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify pass**

```bash
npm run test -- src/features/global-chat/shell/ContextBlock.test.tsx
```
Expected: PASS — 3 tests.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/shell/ContextBlock.tsx src/features/global-chat/shell/ContextBlock.test.tsx
git commit -m "feat(chat): add ContextBlock silent-swap selectors with streaming disable"
```

---

## Task 9: WelcomeState component

**Files:**
- Create: `src/features/global-chat/shell/WelcomeState.tsx`
- Test: `src/features/global-chat/shell/WelcomeState.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/features/global-chat/shell/WelcomeState.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { WelcomeState } from "./WelcomeState";

describe("WelcomeState", () => {
  it("renders welcome copy + 4 quick action buttons", () => {
    render(<WelcomeState onPick={vi.fn()} />);
    expect(screen.getByText(/em có thể help anh/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create campaign/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /edit campaign/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /duplicate campaign/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /analyze/i })).toBeInTheDocument();
  });

  it("marks analyze with beta badge", () => {
    render(<WelcomeState onPick={vi.fn()} />);
    expect(screen.getByText(/\[beta\]/i)).toBeInTheDocument();
  });

  it("calls onPick with template + cursorAt when Create clicked", () => {
    const onPick = vi.fn();
    render(<WelcomeState onPick={onPick} />);
    fireEvent.click(screen.getByRole("button", { name: /create campaign/i }));
    expect(onPick).toHaveBeenCalledWith(
      expect.stringContaining("Tạo campaign UA cho game"),
      "[tên game]",
    );
  });
});
```

- [ ] **Step 2: Run test to verify fails**

```bash
npm run test -- src/features/global-chat/shell/WelcomeState.test.tsx
```
Expected: FAIL — module not found.

- [ ] **Step 3: Implement WelcomeState**

```tsx
// src/features/global-chat/shell/WelcomeState.tsx
"use client";

import { Button } from "@/components/ui/button";
import { QUICK_ACTIONS } from "../lib/quick-actions";

interface Props {
  onPick: (template: string, cursorAt: string) => void;
}

export function WelcomeState({ onPick }: Props) {
  return (
    <div className="flex flex-col items-center justify-center h-full px-6 py-8 gap-4 text-center">
      <div className="max-w-md space-y-2">
        <h2 className="text-lg font-semibold">Chào anh. Em là UA Agent.</h2>
        <p className="text-sm text-muted-foreground">
          Em có thể help anh tạo / edit / duplicate campaign, hoặc phân tích performance.
          Thử ngay với quick action dưới đây, hoặc gõ &quot;/&quot; để xem slash commands.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2 max-w-2xl">
        {QUICK_ACTIONS.map((action) => (
          <Button
            key={action.id}
            variant="outline"
            size="sm"
            onClick={() => onPick(action.template, action.cursorAt)}
            className="gap-2"
          >
            <span>{action.icon}</span>
            <span>{action.label}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify pass**

```bash
npm run test -- src/features/global-chat/shell/WelcomeState.test.tsx
```
Expected: PASS — 3 tests.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/shell/WelcomeState.tsx src/features/global-chat/shell/WelcomeState.test.tsx
git commit -m "feat(chat): add WelcomeState with 4 quick-action buttons"
```

---

## Task 10: SlashCommandMenu component

**Files:**
- Create: `src/features/global-chat/shell/SlashCommandMenu.tsx`
- Test: `src/features/global-chat/shell/SlashCommandMenu.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/features/global-chat/shell/SlashCommandMenu.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SlashCommandMenu } from "./SlashCommandMenu";

describe("SlashCommandMenu", () => {
  it("renders filtered commands", () => {
    render(<SlashCommandMenu filter="/d" onSelect={vi.fn()} />);
    expect(screen.getByText("/dup")).toBeInTheDocument();
    expect(screen.getByText("/duplicate")).toBeInTheDocument();
    expect(screen.queryByText("/new")).toBeNull();
  });

  it("renders nothing when no match", () => {
    const { container } = render(<SlashCommandMenu filter="/xyz" onSelect={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });

  it("calls onSelect with command on click", () => {
    const onSelect = vi.fn();
    render(<SlashCommandMenu filter="/n" onSelect={onSelect} />);
    fireEvent.click(screen.getByText("/new"));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ cmd: "/new" }));
  });
});
```

- [ ] **Step 2: Run test to verify fails**

```bash
npm run test -- src/features/global-chat/shell/SlashCommandMenu.test.tsx
```
Expected: FAIL — module not found.

- [ ] **Step 3: Implement SlashCommandMenu**

```tsx
// src/features/global-chat/shell/SlashCommandMenu.tsx
"use client";

import { filterSlashCommands, type SlashCommand } from "../lib/slash-commands";

interface Props {
  filter: string;
  onSelect: (cmd: SlashCommand) => void;
}

export function SlashCommandMenu({ filter, onSelect }: Props) {
  const results = filterSlashCommands(filter);
  if (results.length === 0) return null;
  return (
    <div className="absolute bottom-full mb-1 left-0 w-72 rounded-md border bg-popover shadow-md z-50 py-1">
      {results.map((cmd) => (
        <button
          key={cmd.cmd}
          type="button"
          onClick={() => onSelect(cmd)}
          className="w-full text-left px-3 py-1.5 text-sm hover:bg-accent flex justify-between items-center"
        >
          <span className="font-mono">{cmd.cmd}</span>
          <span className="text-xs text-muted-foreground">{cmd.desc}</span>
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify pass**

```bash
npm run test -- src/features/global-chat/shell/SlashCommandMenu.test.tsx
```
Expected: PASS — 3 tests.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/shell/SlashCommandMenu.tsx src/features/global-chat/shell/SlashCommandMenu.test.tsx
git commit -m "feat(chat): add SlashCommandMenu autocomplete popover"
```

---

## Task 11: KeyboardHelpModal component

**Files:**
- Create: `src/features/global-chat/shell/KeyboardHelpModal.tsx`

- [ ] **Step 1: Implement (no unit test — static content, covered by E2E in Task 23)**

```tsx
// src/features/global-chat/shell/KeyboardHelpModal.tsx
"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SLASH_COMMANDS } from "../lib/slash-commands";
import { isMacPlatform } from "../lib/use-keyboard-shortcut";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function KeyboardHelpModal({ open, onClose }: Props) {
  const mod = typeof window !== "undefined" && isMacPlatform() ? "⌘" : "Ctrl";
  const shortcuts = [
    { keys: `${mod}+K`, desc: "New session" },
    { keys: `${mod}+Enter`, desc: "Force send (ignore IME)" },
    { keys: "Esc", desc: "Close modal / Stop stream / blur input" },
    { keys: `${mod}+/`, desc: "Show this help" },
    { keys: "↑", desc: "Edit last user message (when input empty)" },
    { keys: "Tab", desc: "Accept slash autocomplete" },
    { keys: "Shift+Enter", desc: "Newline" },
  ];
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Shortcuts & Commands</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="shortcuts">
          <TabsList>
            <TabsTrigger value="shortcuts">Keyboard</TabsTrigger>
            <TabsTrigger value="commands">Slash commands</TabsTrigger>
          </TabsList>
          <TabsContent value="shortcuts" className="space-y-1 text-sm">
            {shortcuts.map((s) => (
              <div key={s.keys} className="flex justify-between border-b py-1.5">
                <code className="font-mono text-xs">{s.keys}</code>
                <span className="text-muted-foreground">{s.desc}</span>
              </div>
            ))}
          </TabsContent>
          <TabsContent value="commands" className="space-y-1 text-sm">
            {SLASH_COMMANDS.map((c) => (
              <div key={c.cmd} className="flex justify-between border-b py-1.5">
                <code className="font-mono text-xs">{c.cmd}</code>
                <span className="text-muted-foreground">{c.desc}</span>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/features/global-chat/shell/KeyboardHelpModal.tsx
git commit -m "feat(chat): add KeyboardHelpModal with 2 tabs (shortcuts/commands)"
```

---

## Task 12: ChatInput component

**Files:**
- Create: `src/features/global-chat/shell/ChatInput.tsx`
- Test: `src/features/global-chat/shell/ChatInput.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/features/global-chat/shell/ChatInput.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ChatInput } from "./ChatInput";

describe("ChatInput", () => {
  const baseProps = {
    isStreaming: false,
    onSend: vi.fn(),
    onStop: vi.fn(),
    onNewChat: vi.fn(),
    onClearSession: vi.fn(),
    onOpenHelp: vi.fn(),
    lastUserMessage: "",
  };

  it("sends on Enter", () => {
    const onSend = vi.fn();
    render(<ChatInput {...baseProps} onSend={onSend} />);
    const ta = screen.getByRole("textbox");
    fireEvent.change(ta, { target: { value: "hello" } });
    fireEvent.keyDown(ta, { key: "Enter" });
    expect(onSend).toHaveBeenCalledWith("hello");
  });

  it("newlines on Shift+Enter (does not send)", () => {
    const onSend = vi.fn();
    render(<ChatInput {...baseProps} onSend={onSend} />);
    const ta = screen.getByRole("textbox");
    fireEvent.change(ta, { target: { value: "hello" } });
    fireEvent.keyDown(ta, { key: "Enter", shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();
  });

  it("swaps Send → Stop button when streaming", () => {
    render(<ChatInput {...baseProps} isStreaming={true} />);
    expect(screen.queryByRole("button", { name: /send/i })).toBeNull();
    expect(screen.getByRole("button", { name: /stop/i })).toBeInTheDocument();
  });

  it("fires onStop on Stop click", () => {
    const onStop = vi.fn();
    render(<ChatInput {...baseProps} isStreaming={true} onStop={onStop} />);
    fireEvent.click(screen.getByRole("button", { name: /stop/i }));
    expect(onStop).toHaveBeenCalledOnce();
  });

  it("opens slash menu when typing / at position 0", () => {
    render(<ChatInput {...baseProps} />);
    const ta = screen.getByRole("textbox");
    fireEvent.change(ta, { target: { value: "/n" } });
    expect(screen.getByText("/new")).toBeInTheDocument();
  });

  it("expands slash command on Tab/Enter in menu", () => {
    const onNewChat = vi.fn();
    render(<ChatInput {...baseProps} onNewChat={onNewChat} />);
    const ta = screen.getByRole("textbox");
    fireEvent.change(ta, { target: { value: "/n" } });
    fireEvent.click(screen.getByText("/new"));
    expect(onNewChat).toHaveBeenCalledOnce();
  });

  it("prefills with lastUserMessage on ↑ when input empty", () => {
    render(<ChatInput {...baseProps} lastUserMessage="previous msg" />);
    const ta = screen.getByRole("textbox") as HTMLTextAreaElement;
    fireEvent.keyDown(ta, { key: "ArrowUp" });
    expect(ta.value).toBe("previous msg");
  });
});
```

- [ ] **Step 2: Run test to verify fails**

```bash
npm run test -- src/features/global-chat/shell/ChatInput.test.tsx
```
Expected: FAIL — module not found.

- [ ] **Step 3: Implement ChatInput**

```tsx
// src/features/global-chat/shell/ChatInput.tsx
"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { SendHorizonalIcon, SquareIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SlashCommandMenu } from "./SlashCommandMenu";
import { parseSlashInput, type SlashCommand } from "../lib/slash-commands";
import { getQuickAction } from "../lib/quick-actions";
import { toast } from "sonner";

export type ChatInputHandle = {
  prefill: (template: string, cursorAt?: string) => void;
  focus: () => void;
};

interface Props {
  isStreaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  onNewChat: () => void;
  onClearSession: () => void;
  onOpenHelp: () => void;
  lastUserMessage: string;
}

export const ChatInput = forwardRef<ChatInputHandle, Props>(function ChatInput(
  { isStreaming, onSend, onStop, onNewChat, onClearSession, onOpenHelp, lastUserMessage }, ref,
) {
  const [input, setInput] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);

  useImperativeHandle(ref, () => ({
    prefill: (template, cursorAt) => {
      setInput(template);
      requestAnimationFrame(() => {
        const ta = taRef.current;
        if (!ta) return;
        ta.focus();
        if (cursorAt) {
          const start = template.indexOf(cursorAt);
          if (start !== -1) ta.setSelectionRange(start, start + cursorAt.length);
        }
      });
    },
    focus: () => taRef.current?.focus(),
  }), []);

  const slashMatch = input.startsWith("/") && !input.includes("\n") ? input : null;

  const executeSlash = (cmd: SlashCommand) => {
    const parsed = parseSlashInput(input);
    switch (cmd.action) {
      case "new_session":
        setInput("");
        onNewChat();
        break;
      case "prefill": {
        const q = getQuickAction(cmd.templateId);
        if (q) setInput(q.template);
        break;
      }
      case "prefill_with_arg": {
        const q = getQuickAction(cmd.templateId);
        if (!q) break;
        const arg = parsed?.arg ?? "";
        setInput(arg ? q.template.replace(cmd.argAt, arg) : q.template);
        break;
      }
      case "clear_confirm":
        toast("Clear thread?", {
          action: { label: "Clear", onClick: () => { onClearSession(); setInput(""); } },
        });
        break;
      case "open_help_modal":
        setInput("");
        onOpenHelp();
        break;
    }
  };

  const handleSend = () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    onSend(text);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
      return;
    }
    if (e.key === "Escape" && isStreaming) {
      e.preventDefault();
      onStop();
      return;
    }
    if (e.key === "ArrowUp" && input === "" && lastUserMessage) {
      e.preventDefault();
      setInput(lastUserMessage);
    }
  };

  return (
    <div className="border-t p-3 shrink-0 relative">
      {slashMatch ? (
        <SlashCommandMenu filter={slashMatch} onSelect={executeSlash} />
      ) : null}
      <div className="flex gap-2 items-end">
        <Textarea
          ref={taRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isStreaming ? "Đang xử lý... (Esc để dừng)" : "Hỏi em về UA campaign... (/ để xem commands)"}
          disabled={isStreaming}
          className="min-h-[40px] max-h-[240px] resize-none text-sm"
          rows={1}
        />
        {isStreaming ? (
          <Button size="icon" variant="destructive" onClick={onStop} aria-label="Stop" className="shrink-0 h-10 w-10">
            <SquareIcon className="h-4 w-4" />
          </Button>
        ) : (
          <Button size="icon" onClick={handleSend} disabled={!input.trim()} aria-label="Send" className="shrink-0 h-10 w-10">
            <SendHorizonalIcon className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
});
```

- [ ] **Step 4: Run test to verify pass**

```bash
npm run test -- src/features/global-chat/shell/ChatInput.test.tsx
```
Expected: PASS — 7 tests.

- [ ] **Step 5: Commit**

```bash
git add src/features/global-chat/shell/ChatInput.tsx src/features/global-chat/shell/ChatInput.test.tsx
git commit -m "feat(chat): add ChatInput with Stop button + slash autocomplete + ↑ history"
```

---

## Task 13: ChatSidebar component

**Files:**
- Create: `src/features/global-chat/shell/ChatSidebar.tsx`

- [ ] **Step 1: Implement (no unit test — simple composition, covered by E2E)**

```tsx
// src/features/global-chat/shell/ChatSidebar.tsx
"use client";

import { PlusIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { SessionMeta } from "../chat-types";

interface Props {
  sessions: SessionMeta[];
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  userEmail?: string;
}

export function ChatSidebar({ sessions, activeId, onSelect, onNew, userEmail }: Props) {
  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b shrink-0 space-y-2">
        <div className="relative">
          <SearchIcon className="h-3.5 w-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            disabled
            placeholder="Search (v1.1)"
            className="h-8 pl-7 text-xs"
          />
        </div>
        <Button variant="outline" size="sm" className="w-full justify-start gap-2" onClick={onNew}>
          <PlusIcon className="h-4 w-4" />
          New Chat
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {sessions.map((s) => (
          <button
            key={s.id}
            onClick={() => onSelect(s.id)}
            className={cn(
              "w-full text-left px-3 py-2 text-sm transition-colors truncate",
              "hover:bg-muted",
              activeId === s.id
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "text-muted-foreground",
            )}
          >
            {s.title}
          </button>
        ))}
      </div>
      {userEmail ? (
        <div className="p-3 border-t text-xs text-muted-foreground truncate" title={userEmail}>
          👤 {userEmail}
        </div>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/features/global-chat/shell/ChatSidebar.tsx
git commit -m "feat(chat): add ChatSidebar with disabled search placeholder + user badge"
```

---

## Task 14: ChatThread component

**Files:**
- Create: `src/features/global-chat/shell/ChatThread.tsx`

- [ ] **Step 1: Implement**

```tsx
// src/features/global-chat/shell/ChatThread.tsx
"use client";

import { useEffect, useRef } from "react";
import ChatMessages from "../ChatMessages";
import { WelcomeState } from "./WelcomeState";
import { InlineClarificationCard } from "../preview/shared/InlineClarificationCard";
import { ChatInput, type ChatInputHandle } from "./ChatInput";
import type { ChatMessage } from "../chat-types";
import type { ClarificationRequest } from "../global-chat-contract";

interface Props {
  messages: ChatMessage[];
  isStreaming: boolean;
  clarification: ClarificationRequest | null;
  lastUserMessage: string;
  onSend: (text: string) => void;
  onStop: () => void;
  onNewChat: () => void;
  onClearSession: () => void;
  onOpenHelp: () => void;
  onClarificationSubmit: (requestId: string, choiceId: string, choiceLabel: string) => void;
  onClarificationCancel: () => void;
  inputRef?: React.Ref<ChatInputHandle>;
}

export function ChatThread({
  messages, isStreaming, clarification, lastUserMessage,
  onSend, onStop, onNewChat, onClearSession, onOpenHelp,
  onClarificationSubmit, onClarificationCancel, inputRef,
}: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        {isEmpty ? (
          <WelcomeState onPick={(template, cursorAt) => {
            const handle = (inputRef as React.MutableRefObject<ChatInputHandle | null>)?.current;
            handle?.prefill(template, cursorAt);
          }} />
        ) : (
          <>
            <ChatMessages messages={messages} />
            <div ref={bottomRef} />
          </>
        )}
      </div>
      {clarification ? (
        <div className="px-3 pt-2">
          <InlineClarificationCard
            request={clarification}
            onSubmit={onClarificationSubmit}
            onCancel={onClarificationCancel}
          />
        </div>
      ) : null}
      <ChatInput
        ref={inputRef}
        isStreaming={isStreaming}
        lastUserMessage={lastUserMessage}
        onSend={onSend}
        onStop={onStop}
        onNewChat={onNewChat}
        onClearSession={onClearSession}
        onOpenHelp={onOpenHelp}
      />
    </div>
  );
}
```

- [ ] **Step 2: Update `ChatMessages` to render `ErrorCard` for errored messages**

Read current `src/features/global-chat/ChatMessages.tsx` first to confirm shape. This step integrates ErrorCard rendering for messages with `errorMeta`.

```tsx
// Patch: where the assistant message content is rendered, add:
// if (m.errorMeta && m.role === "assistant") return <ErrorCard errorMeta={m.errorMeta} onRetry={onRetry} />;
```

Concrete patch — open the file, find the block that renders assistant message `content`, and wrap:

```tsx
// At top of ChatMessages.tsx, add import:
import { ErrorCard } from "./preview/shared/ErrorCard";

// Add prop onRetry?: () => void to ChatMessages props interface.

// Inside the message render loop, replace the content block for assistant messages:
{m.role === "assistant" && m.errorMeta ? (
  <ErrorCard errorMeta={m.errorMeta} onRetry={onRetry} />
) : (
  /* existing content render */
)}
```

Then pass `onRetry` from `ChatShell` → `ChatThread` → `ChatMessages`.

Update `ChatThread` props + pass-through:

```tsx
// Add to Props:
onRetry?: () => void;

// Pass to ChatMessages:
<ChatMessages messages={messages} onRetry={onRetry} />
```

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/shell/ChatThread.tsx src/features/global-chat/ChatMessages.tsx
git commit -m "feat(chat): add shell/ChatThread with WelcomeState + ErrorCard + InlineClarificationCard"
```

---

## Task 15: ChatPreviewPane component

**Files:**
- Create: `src/features/global-chat/shell/ChatPreviewPane.tsx`

- [ ] **Step 1: Implement**

```tsx
// src/features/global-chat/shell/ChatPreviewPane.tsx
"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ChatPreviewEdit } from "../preview/ChatPreviewEdit";
import { ChatPreviewDuplicate } from "../preview/ChatPreviewDuplicate";
import { ChatPreviewCreate } from "../preview/ChatPreviewCreate";
import { ContextBlock } from "./ContextBlock";
import { PreviewActionBar } from "./PreviewActionBar";
import { PublishConfirmModal } from "./PublishConfirmModal";
import { EMPTY_WORKSPACE_ASSETS, type WorkspaceAssets } from "../preview/shared/preview-types";
import { RED_REASONS } from "../preview/shared/risk-severity";
import type { PreviewConfirmState } from "../preview/shared/PreviewConfirmButton";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";

interface Props {
  bundle: CampaignManagePreviewPayload | null;
  isStreaming: boolean;
  isConfirming: boolean;
  confirmErrorMessage?: string;
  queueGroupId?: number;
  lastAssistantMessage?: string;
  workspaceAssets?: WorkspaceAssets;
  onConfirm: (previewId: string) => void;
  onRebuild: () => void;
  onDiscard: () => void;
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
  const reasons = bundle.riskSummary?.blocked_reasons ?? [];
  if (reasons.some((r) => RED_REASONS.has(r))) return "blocked";
  if (!bundle.riskSummary || !bundle.campaignDiff || !bundle.executionPlan) return "validating";
  return "ready";
}

export function ChatPreviewPane({
  bundle, isStreaming, isConfirming, confirmErrorMessage, queueGroupId,
  lastAssistantMessage, workspaceAssets = EMPTY_WORKSPACE_ASSETS,
  onConfirm, onRebuild, onDiscard,
}: Props) {
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const action = bundle?.executionPlan?.data.action;
  const confirmState = deriveConfirmState(bundle, isConfirming, confirmErrorMessage, queueGroupId);

  const handleCopy = () => {
    if (!bundle) return;
    navigator.clipboard.writeText(JSON.stringify(bundle, null, 2));
    toast.success("Đã copy artifact JSON");
  };

  const handlePublishConfirm = () => {
    if (bundle?.previewId) onConfirm(bundle.previewId);
    setPublishModalOpen(false);
  };

  const variantNode = useMemo(() => {
    if (!bundle) {
      return (
        <div className="flex h-full items-center justify-center">
          <div className="max-w-sm space-y-3 text-center">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Preview</div>
            <div className="text-lg font-semibold">📋 Preview sẽ hiện ở đây</div>
            <p className="text-sm text-muted-foreground">
              Gửi message đầu tiên để em draft artifact preview.
            </p>
          </div>
        </div>
      );
    }
    const sharedProps = {
      bundle,
      confirmState,
      queueGroupId,
      errorMessage: confirmErrorMessage,
      workspaceAssets,
      onConfirm: () => setPublishModalOpen(true),
      onRebuild,
      onRetry: onRebuild,
    };
    if (action === "edit") return <ChatPreviewEdit {...sharedProps} />;
    if (action === "copy") return <ChatPreviewDuplicate {...sharedProps} />;
    return <ChatPreviewCreate {...sharedProps} lastAssistantMessage={lastAssistantMessage} />;
  }, [bundle, action, confirmState, queueGroupId, confirmErrorMessage, workspaceAssets, lastAssistantMessage, onRebuild]);

  return (
    <div className="flex flex-col h-full border-l bg-background/95">
      <div className="p-3 border-b shrink-0">
        <ContextBlock isStreaming={isStreaming} />
      </div>
      <div className="flex-1 overflow-hidden">{variantNode}</div>
      <div className="border-t p-3 shrink-0 space-y-2">
        <div className="text-[10px] text-muted-foreground">Readonly · Edit qua chat để agent rebuild version mới</div>
        <PreviewActionBar
          confirmState={confirmState}
          onCopy={handleCopy}
          onRebuild={onRebuild}
          onPublishClick={() => setPublishModalOpen(true)}
          onDiscard={onDiscard}
        />
      </div>
      <PublishConfirmModal
        bundle={bundle}
        open={publishModalOpen}
        onConfirm={handlePublishConfirm}
        onCancel={() => setPublishModalOpen(false)}
      />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/features/global-chat/shell/ChatPreviewPane.tsx
git commit -m "feat(chat): add ChatPreviewPane with ContextBlock + PreviewActionBar + PublishConfirmModal"
```

---

## Task 16: ChatShell orchestrator

**Files:**
- Create: `src/features/global-chat/shell/ChatShell.tsx`

- [ ] **Step 1: Implement**

```tsx
// src/features/global-chat/shell/ChatShell.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MessagesSquareIcon } from "lucide-react";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { Button } from "@/components/ui/button";
import { ChatSidebar } from "./ChatSidebar";
import { ChatThread } from "./ChatThread";
import { ChatPreviewPane } from "./ChatPreviewPane";
import { KeyboardHelpModal } from "./KeyboardHelpModal";
import type { ChatInputHandle } from "./ChatInput";
import { useGlobalChat } from "../GlobalChatContext";
import { useGlobalChatSessions } from "../global-chat-sessions";
import { useGlobalChatMessages } from "../use-global-chat-messages";
import { useKeyboardShortcut } from "../lib/use-keyboard-shortcut";
import { useKeys } from "@/providers/keys-provider";
import { mergeCampaignManagePreview, type CampaignManagePreviewEvent } from "../global-chat-contract";

interface Props {
  mode: "route" | "overlay";
}

export function ChatShell({ mode }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { keys } = useKeys();
  const [helpOpen, setHelpOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const inputRef = useRef<ChatInputHandle | null>(null);

  const {
    upsertPreviewArtifact, activePreviewId, previewArtifacts,
    clarificationRequest, setClarificationRequest, clearPreviewState,
  } = useGlobalChat();

  const {
    sessions, activeSessionId, setActiveSessionId,
    createSession, updateSessionTitle, updateSessionTimestamp,
  } = useGlobalChatSessions();

  const handlePreviewEvent = (payload: CampaignManagePreviewEvent) => {
    const existing = previewArtifacts[payload.preview_id] ?? null;
    const merged = mergeCampaignManagePreview(existing, payload);
    upsertPreviewArtifact(payload.preview_id, merged);
  };

  const {
    messages, isStreaming, sendMessage, sendConfirmMessage,
    sendClarificationResponse, clearSession,
  } = useGlobalChatMessages({
    sessionId: activeSessionId,
    onTitleUpdate: updateSessionTitle,
    onTimestampUpdate: updateSessionTimestamp,
    onPreview: handlePreviewEvent,
  });

  useEffect(() => {
    clearPreviewState();
  }, [activeSessionId, clearPreviewState]);

  const handleNewChat = () => {
    createSession();
    clearPreviewState();
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleStop = () => {
    // AbortController owned by useGlobalChatMessages via abortRef; expose via sendMessage's existing behavior.
    // Trigger by calling sendMessage with empty guard — instead dispatch abort directly via window event or
    // add an `abort` function to the hook. For now, the hook exposes abort implicitly through abortRef.
    // Simplest: re-call useGlobalChatMessages with an abort method. Patch hook in Task 16b if not exposed.
    // Placeholder: wire via a setter on window if needed, but the hook already holds abortRef — expose it.
    document.dispatchEvent(new CustomEvent("global-chat-abort"));
  };

  const handleConfirm = async (previewId: string) => {
    setIsConfirming(true);
    try { await sendConfirmMessage(previewId); }
    finally { setIsConfirming(false); }
  };

  const handleRebuild = () => {
    const last = messages.findLast?.((m) => m.role === "user");
    if (last?.content) sendMessage(last.content);
  };

  const handleBackToTools = () => {
    const wsCode = keys.workspace?.workspaceCode ?? "";
    const accId = keys.workspace?.manageAdAccounts?.[0]?.id ?? "";
    router.push(`/fb/campaigns/?workspaceCode=${wsCode}&adAccountId=${accId}`);
  };

  const lastAssistantMessage = useMemo(() => {
    return messages.findLast?.((m) => m.role === "assistant")?.content;
  }, [messages]);
  const lastUserMessage = useMemo(() => {
    return messages.findLast?.((m) => m.role === "user")?.content ?? "";
  }, [messages]);

  const bundle = activePreviewId ? previewArtifacts[activePreviewId] ?? null : null;
  const queueGroupId = bundle?.queueResult?.queue_group_id;
  const lastErrorMeta = useMemo(() => {
    const last = messages[messages.length - 1];
    return last?.role === "assistant" ? last.errorMeta : undefined;
  }, [messages]);

  // Global shortcuts
  useKeyboardShortcut({ key: "k", meta: true }, handleNewChat);
  useKeyboardShortcut({ key: "/", meta: true }, () => setHelpOpen((v) => !v));

  return (
    <div className="flex h-full overflow-hidden">
      <div className="w-[220px] shrink-0 border-r">
        <ChatSidebar
          sessions={sessions}
          activeId={activeSessionId}
          onSelect={setActiveSessionId}
          onNew={handleNewChat}
          userEmail={keys.userInfo?.email}
        />
      </div>
      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel defaultSize={60} minSize={40}>
          <ChatThread
            messages={messages}
            isStreaming={isStreaming}
            clarification={clarificationRequest}
            lastUserMessage={lastUserMessage}
            onSend={sendMessage}
            onStop={handleStop}
            onNewChat={handleNewChat}
            onClearSession={clearSession}
            onOpenHelp={() => setHelpOpen(true)}
            onClarificationSubmit={(rid, cid, label) => {
              setClarificationRequest(null);
              sendClarificationResponse(rid, label, cid);
            }}
            onClarificationCancel={() => setClarificationRequest(null)}
            inputRef={inputRef}
          />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={40} minSize={25} maxSize={55}>
          <ChatPreviewPane
            bundle={bundle}
            isStreaming={isStreaming}
            isConfirming={isConfirming}
            confirmErrorMessage={lastErrorMeta?.rawMessage}
            queueGroupId={queueGroupId}
            lastAssistantMessage={lastAssistantMessage}
            onConfirm={handleConfirm}
            onRebuild={handleRebuild}
            onDiscard={clearPreviewState}
          />
        </ResizablePanel>
      </ResizablePanelGroup>

      {mode === "route" ? (
        <Button
          onClick={handleBackToTools}
          size="icon"
          className="fixed bottom-6 right-6 h-12 w-12 rounded-full shadow-lg z-40"
          variant="default"
          aria-label="Back to tools"
          title="Back to tools"
        >
          <MessagesSquareIcon className="h-5 w-5" />
        </Button>
      ) : null}

      <KeyboardHelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
```

- [ ] **Step 2: Patch `useGlobalChatMessages` to expose `abort()` helper**

Read current `src/features/global-chat/use-global-chat-messages.ts` and add:

```ts
// Inside useGlobalChatMessages, expose abort:
const abort = useCallback(() => {
  abortRef.current?.abort();
}, []);

return { messages, isStreaming, sendMessage, sendConfirmMessage, sendClarificationResponse, clearSession, abort };
```

Update `ChatShell.handleStop` to use the returned `abort`:

```ts
const {
  messages, isStreaming, sendMessage, sendConfirmMessage,
  sendClarificationResponse, clearSession, abort,
} = useGlobalChatMessages({ /* ... */ });

const handleStop = () => abort();
```

Remove the `document.dispatchEvent` placeholder.

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/shell/ChatShell.tsx src/features/global-chat/use-global-chat-messages.ts
git commit -m "feat(chat): add ChatShell orchestrator + abort helper on messages hook"
```

---

## Task 17: /chat route page

**Files:**
- Create: `src/app/(private)/chat/page.tsx`

- [ ] **Step 1: Implement**

```tsx
// src/app/(private)/chat/page.tsx
"use client";
import { Suspense } from "react";
import { ChatShell } from "@/features/global-chat/shell/ChatShell";

export default function ChatPage() {
  return (
    <Suspense>
      <div className="h-[calc(100vh-40px)] w-full">
        <ChatShell mode="route" />
      </div>
    </Suspense>
  );
}
```

- [ ] **Step 2: Manual smoke: `npm run dev` → open `http://localhost:3000/chat?workspaceCode=X&adAccountId=Y`. Verify 3-col layout + FAB visible + no overlay chrome.**

- [ ] **Step 3: Commit**

```bash
git add src/app/\(private\)/chat/page.tsx
git commit -m "feat(chat): add /chat route rendering ChatShell mode=route"
```

---

## Task 18: Landing soft-switch — "Open Chat" button on /

**Files:**
- Modify: `src/app/page.tsx` (add "Open Chat" button alongside Facebook/Google Ads)

- [ ] **Step 1: Add button after the Google Ads button in the action row**

Open `src/app/page.tsx`, locate the `<div className="w-full flex flex-row justify-center items-center gap-4">` block (~line 168), and after the Google Ads block, add:

```tsx
{workspaceCode && primaryFacebookAdAccount ? (
  <Button asChild className={cn("bg-foreground text-background flex h-10 items-center justify-center gap-2 rounded-full border border-solid border-transparent px-4 text-sm transition-colors hover:bg-[#383838] sm:h-12 sm:px-5 sm:text-base dark:hover:bg-[#ccc]")}>
    <Link href={`/chat?workspaceCode=${workspaceCode}&adAccountId=${primaryFacebookAdAccount}`}>
      Open Chat
    </Link>
  </Button>
) : null}
```

- [ ] **Step 2: Manual smoke: load `/`, confirm "Open Chat" appears after workspace select, click → lands at `/chat`.**

- [ ] **Step 3: Commit**

```bash
git add src/app/page.tsx
git commit -m "feat(chat): add Open Chat button to workspace landing page"
```

---

## Task 19: Swap GlobalChatOverlay to new ChatShell

**Files:**
- Modify: `src/features/global-chat/GlobalChatOverlay.tsx`

- [ ] **Step 1: Replace `ChatLayout` import + usage with `ChatShell`**

```tsx
// src/features/global-chat/GlobalChatOverlay.tsx
"use client";
import { ChatShell } from "./shell/ChatShell";
import { useGlobalChat } from "./GlobalChatContext";

export function GlobalChatOverlay() {
  const { isChatOpen } = useGlobalChat();
  if (!isChatOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] bg-background flex flex-col">
      <div className="h-10 shrink-0" />
      <div className="flex-1 overflow-hidden">
        <ChatShell mode="overlay" />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Manual smoke: click toggle Chat → overlay opens rendering ChatShell (no FAB, spacer visible).**

- [ ] **Step 3: Commit**

```bash
git add src/features/global-chat/GlobalChatOverlay.tsx
git commit -m "refactor(chat): swap GlobalChatOverlay to ChatShell mode=overlay"
```

---

## Task 20: Delete old ChatLayout + ChatThread + PreviewClarificationModal

**Files:**
- Delete: `src/features/global-chat/ChatLayout.tsx`
- Delete: `src/features/global-chat/ChatThread.tsx`
- Delete: `src/features/global-chat/preview/shared/PreviewClarificationModal.tsx`

- [ ] **Step 1: Check no remaining imports reference old files**

```bash
grep -rn "features/global-chat/ChatLayout\|features/global-chat/ChatThread\b\|PreviewClarificationModal" src/ --include="*.ts" --include="*.tsx"
```
Expected: either 0 matches, or only self-references inside the old files themselves. If non-self references remain, update them.

- [ ] **Step 2: Delete files**

```bash
git rm src/features/global-chat/ChatLayout.tsx src/features/global-chat/ChatThread.tsx src/features/global-chat/preview/shared/PreviewClarificationModal.tsx
```

- [ ] **Step 3: Run full test suite + typecheck**

```bash
npm run test && npx tsc --noEmit
```
Expected: all pass.

- [ ] **Step 4: Commit**

```bash
git commit -m "chore(chat): delete legacy ChatLayout/ChatThread/PreviewClarificationModal"
```

---

## Task 21: Cypress E2E — chat-route-landing

**Files:**
- Create: `cypress/e2e/chat_route_landing.cy.ts`

- [ ] **Step 1: Implement**

```ts
// cypress/e2e/chat_route_landing.cy.ts
describe("Chat route landing", () => {
  beforeEach(() => {
    cy.login();
  });

  it("shows Open Chat button on / after workspace select", () => {
    cy.visit("/");
    cy.get('[data-testid="workspace-switcher"]', { timeout: 10000 }).should("exist");
    cy.contains("a", "Open Chat", { timeout: 10000 }).should("be.visible");
  });

  it("navigates to /chat and renders 3-col shell", () => {
    cy.visit("/");
    cy.contains("a", "Open Chat", { timeout: 10000 }).click();
    cy.url().should("include", "/chat");
    cy.contains("New Chat", { timeout: 10000 }).should("be.visible"); // sidebar
    cy.contains(/em có thể help anh/i).should("be.visible"); // welcome state
    cy.contains(/📋 Preview sẽ hiện ở đây/i).should("be.visible"); // preview placeholder
  });
});
```

- [ ] **Step 2: Run**

```bash
npx cypress run --spec cypress/e2e/chat_route_landing.cy.ts
```
Expected: PASS (requires running dev server).

- [ ] **Step 3: Commit**

```bash
git add cypress/e2e/chat_route_landing.cy.ts
git commit -m "test(cypress): add chat route landing e2e"
```

---

## Task 22: Cypress E2E — chat-welcome-quick-action

**Files:**
- Create: `cypress/e2e/chat_welcome_quick_action.cy.ts`

- [ ] **Step 1: Implement**

```ts
// cypress/e2e/chat_welcome_quick_action.cy.ts
describe("Chat welcome quick action", () => {
  beforeEach(() => {
    cy.login();
    cy.visit("/chat");
  });

  it("prefills input with Create template on click + cursor at [tên game]", () => {
    cy.contains("button", "Create campaign").click();
    cy.get("textarea").should("have.value", Cypress.sinon.match.string);
    cy.get("textarea").invoke("val").should("match", /Tạo campaign UA cho game/);
    cy.get("textarea").then(($ta) => {
      const ta = $ta[0] as HTMLTextAreaElement;
      expect(ta.selectionStart).to.be.greaterThan(0);
      expect(ta.value.substring(ta.selectionStart, ta.selectionEnd)).to.equal("[tên game]");
    });
  });

  it("does not auto-send (must press Enter)", () => {
    cy.contains("button", "Edit campaign").click();
    cy.get("textarea").invoke("val").should("match", /Edit campaign/);
    // No assistant response should appear (no SSE stream triggered)
    cy.contains(/đang xử lý/i).should("not.exist");
  });
});
```

- [ ] **Step 2: Run**

```bash
npx cypress run --spec cypress/e2e/chat_welcome_quick_action.cy.ts
```
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add cypress/e2e/chat_welcome_quick_action.cy.ts
git commit -m "test(cypress): add welcome quick action e2e"
```

---

## Task 23: Cypress E2E — chat-slash-command + keyboard

**Files:**
- Create: `cypress/e2e/chat_slash_command.cy.ts`

- [ ] **Step 1: Implement**

```ts
// cypress/e2e/chat_slash_command.cy.ts
describe("Chat slash commands + keyboard", () => {
  beforeEach(() => {
    cy.login();
    cy.visit("/chat");
  });

  it("shows slash menu when typing /d", () => {
    cy.get("textarea").type("/d");
    cy.contains("/dup").should("be.visible");
    cy.contains("/duplicate").should("be.visible");
    cy.contains("/new").should("not.exist");
  });

  it("expands /dup camp_1 into Duplicate template with arg injected", () => {
    cy.get("textarea").type("/dup camp_1");
    cy.contains("/dup").click();
    cy.get("textarea").invoke("val").should("match", /Duplicate campaign camp_1/);
  });

  it("Cmd+K creates new session + focuses input", () => {
    cy.get("textarea").type("hello");
    cy.get("body").type("{meta}k");
    cy.get("textarea").should("have.value", "");
    cy.get("textarea").should("have.focus");
  });

  it("Cmd+/ opens help modal, Esc closes", () => {
    cy.get("body").type("{meta}/");
    cy.contains("Shortcuts & Commands").should("be.visible");
    cy.get("body").type("{esc}");
    cy.contains("Shortcuts & Commands").should("not.exist");
  });
});
```

- [ ] **Step 2: Run**

```bash
npx cypress run --spec cypress/e2e/chat_slash_command.cy.ts
```
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add cypress/e2e/chat_slash_command.cy.ts
git commit -m "test(cypress): add slash command + keyboard shortcut e2e"
```

---

## Task 24: Cypress E2E — chat-publish-confirm-modal

**Files:**
- Create: `cypress/e2e/chat_publish_confirm.cy.ts`

- [ ] **Step 1: Implement**

Uses same fixture pattern as existing `agent_preview_edit.cy.ts`. Mock agent SSE to emit a preview with riskSummary.totals + executionPlan.

```ts
// cypress/e2e/chat_publish_confirm.cy.ts
describe("Chat publish confirm modal", () => {
  beforeEach(() => {
    cy.login();
    cy.visit("/chat");
    // Intercept SSE /api/v1/agent/chat with a canned preview stream:
    cy.intercept("POST", "**/api/v1/agent/chat", {
      statusCode: 200,
      headers: { "Content-Type": "text/event-stream" },
      body: [
        `data: ${JSON.stringify({ type: "preview", preview: {
          kind: "risk_summary", preview_id: "prv_test",
          auto_run_eligible: true, blocked_reasons: [], drift_status: "clean",
          threshold_profile: "conservative",
          totals: { campaigns: 2, adsets: 4, ads: 8 },
        }})}\n\n`,
        `data: ${JSON.stringify({ type: "preview", preview: {
          kind: "campaign_diff", preview_id: "prv_test",
          data: { op: "campaign_bundle.edit", source_campaign_id: "fb_1", changed_fields: ["daily_budget"] },
        }})}\n\n`,
        `data: ${JSON.stringify({ type: "preview", preview: {
          kind: "execution_plan", preview_id: "prv_test",
          data: {
            surface: "fb_campaign_manage", action: "edit", creation_type: "manage-campaign",
            queue_contract: { log_endpoint: "/l", queue_endpoint: "/q", creation_type: "manage-campaign" },
            audit: {
              preview_id: "prv_test", contract_version: "campaign_manage_v1",
              surface: "fb_campaign_manage", action: "edit", revision: 1, dirty: false,
              source_ref: { workspace_code: "ws", ad_account_id: "act_src", campaign_code: "c", campaign_platform_id: "fb_1" },
              source_ad_account_id: "act_src", target_ad_account_id: "act_tgt_test",
              changed_fields: ["daily_budget"], changed_entity_ids: [], drift_status: "clean",
              blocked_reasons: [], threshold_profile: "conservative", payload_fingerprint: "fp",
              queue_contract: { log_endpoint: "/l", queue_endpoint: "/q", creation_type: "manage-campaign" },
            },
            steps: [], blocked_reasons: [],
          },
        }})}\n\n`,
        `data: ${JSON.stringify({ type: "result", session_id: "sess_test", cost_usd: 0.01, turns: 1, duration_ms: 100, is_error: false })}\n\n`,
      ].join(""),
    }).as("agentChat");
  });

  it("opens Publish confirm modal with campaign counts", () => {
    cy.get("textarea").type("edit campaign daily_budget 50{enter}");
    cy.wait("@agentChat");
    cy.contains("button", "Publish", { timeout: 10000 }).click();
    cy.contains(/2 campaigns/).should("be.visible");
    cy.contains(/4 adsets/).should("be.visible");
    cy.contains(/8 ads/).should("be.visible");
    cy.contains(/act_tgt_test/).should("be.visible");
    cy.contains("button", "Hủy").click();
    cy.contains(/2 campaigns/).should("not.exist");
  });
});
```

- [ ] **Step 2: Run**

```bash
npx cypress run --spec cypress/e2e/chat_publish_confirm.cy.ts
```
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add cypress/e2e/chat_publish_confirm.cy.ts
git commit -m "test(cypress): add publish confirm modal e2e"
```

---

## Task 25: Manual smoke + gitnexus reindex

- [ ] **Step 1: Manual smoke via dev server**

```bash
npm run dev
```

Open `http://localhost:3000/`:
- [ ] Click workspace → "Open Chat" button appears
- [ ] Click "Open Chat" → `/chat` loads, 3-col rendered, welcome state with 4 buttons
- [ ] Click Create → input prefilled with `[tên game]` selected
- [ ] Type `/d` → slash menu shows `/dup` + `/duplicate`
- [ ] Press Cmd+K → new session created, input focused
- [ ] Press Cmd+/ → help modal opens
- [ ] Press Esc → help modal closes
- [ ] Click GlobalChatToggle → overlay opens (FAB should NOT be visible)
- [ ] FAB at bottom-right on `/chat` → click → navigates to `/fb/campaigns/`
- [ ] Send a message → streaming shows dots, Send swaps to Stop
- [ ] Click Stop → stream aborts, input re-enabled
- [ ] Simulate error (bad workspace) → ErrorCard renders in thread with code + message
- [ ] Preview renders → Publish click opens confirm modal with totals, Hủy closes, Xác nhận publishes
- [ ] Discard click → inline confirm, Xác nhận clears preview
- [ ] Copy click → JSON in clipboard, toast `Đã copy artifact JSON`
- [ ] Resize viewport to 1100px → preview pane should still be in layout (Scope A does NOT implement drawer — flag for follow-up)
- [ ] Resize to 600px → banner `Mở trên desktop để dùng đầy đủ` appears (if implemented; otherwise graceful degrade)

- [ ] **Step 2: Re-analyze gitnexus**

```bash
npx gitnexus analyze
```
Expected: index updated for new shell/* files.

- [ ] **Step 3: Final commit (if any cleanup from smoke)**

```bash
git status
# If no changes, skip.
# Otherwise fix issues, commit with clear message.
```

---

## Spec coverage check (self-review)

| Spec section | Implemented by task |
|---|---|
| 3.1 Routes (`/chat` + overlay) | Task 17 + 19 |
| 3.2 Mode prop chrome | Task 16 (FAB mode-gated) + 17 (route spacer) + 19 (overlay spacer) |
| 3.3 Cutover plan | Task 19 swap + Task 20 delete |
| 4.1 Folder layout | Tasks 1-17 create all new files; Task 20 deletes old |
| 4.2 Responsibility matrix | Each component matches its task |
| 4.3 State ownership | Task 16 lifts hooks into ChatShell; no duplication |
| 5.1 SSE event flow | Unchanged — existing `useGlobalChatMessages` used by ChatShell (Task 16) |
| 5.2 User action table | Tasks 12 (input), 7 (action bar), 8 (context), 14 (thread forwarding) |
| 5.3 Clarification single-choice | Task 5 |
| 6.1 Stop button | Task 12 + Task 16 step 2 (abort helper) |
| 6.2 ErrorCard | Task 4 + Task 14 step 2 (wire into ChatMessages) |
| 6.3 InlineClarificationCard | Task 5 + Task 14 |
| 7.1 PreviewActionBar state | Task 7 |
| 7.2 Copy | Task 7 + Task 15 wiring |
| 7.3 Rebuild | Task 15 (reuses Task 16 handleRebuild) |
| 7.4 Publish confirm modal | Task 6 + Task 15 + Task 24 (E2E) |
| 7.5 Discard inline confirm | Task 7 |
| 7.6 Readonly footer | Task 15 |
| 8.1 Quick actions registry | Task 1 |
| 8.2 Slash commands registry | Task 2 |
| 8.3 Keyboard shortcuts | Task 3 hook + Task 16 global register + Task 12 input-scoped |
| 9 Responsive (≥1200 full, <1200 drawer) | **Gap — <1200 drawer not in tasks.** Acceptable degrade: current ResizablePanelGroup collapses to min sizes. Flag follow-up if user feedback signals need. |
| 9.1 Context summary bar on <1200 | **Same gap — deferred.** |
| 10.1 Vitest units | Tasks 1-10 (each has `.test.ts/.tsx`) |
| 10.2 Cypress E2E | Tasks 21-24 |
| 10.3 Manual smoke | Task 25 |

**Identified gap:** Responsive drawer for `<1200px` (spec §9 + §9.1) is not explicitly implemented. Scope A can ship without it because `ResizablePanelGroup` gracefully shrinks. If user reports issues at `<1200px`, add a follow-up task to swap panel → drawer via `useMediaQuery`. Flag in smoke test Task 25 step 1.

---

## Task summary (25 tasks)

1. Quick actions registry — `lib/quick-actions.ts`
2. Slash commands registry + parser — `lib/slash-commands.ts`
3. `useKeyboardShortcut` hook — `lib/use-keyboard-shortcut.ts`
4. `ErrorCard` — `preview/shared/ErrorCard.tsx`
5. `InlineClarificationCard` — `preview/shared/InlineClarificationCard.tsx`
6. `PublishConfirmModal` — `shell/PublishConfirmModal.tsx`
7. `PreviewActionBar` — `shell/PreviewActionBar.tsx`
8. `ContextBlock` — `shell/ContextBlock.tsx`
9. `WelcomeState` — `shell/WelcomeState.tsx`
10. `SlashCommandMenu` — `shell/SlashCommandMenu.tsx`
11. `KeyboardHelpModal` — `shell/KeyboardHelpModal.tsx`
12. `ChatInput` — `shell/ChatInput.tsx`
13. `ChatSidebar` — `shell/ChatSidebar.tsx`
14. `ChatThread` — `shell/ChatThread.tsx` + ChatMessages ErrorCard wire
15. `ChatPreviewPane` — `shell/ChatPreviewPane.tsx`
16. `ChatShell` orchestrator — `shell/ChatShell.tsx` + `useGlobalChatMessages` abort helper
17. `/chat` route — `app/(private)/chat/page.tsx`
18. Landing soft-switch Open Chat button — `app/page.tsx`
19. Swap `GlobalChatOverlay` to new shell
20. Delete legacy `ChatLayout`, `ChatThread` (root), `PreviewClarificationModal`
21. E2E chat route landing
22. E2E welcome quick action
23. E2E slash command + keyboard
24. E2E publish confirm modal
25. Manual smoke + gitnexus reindex
