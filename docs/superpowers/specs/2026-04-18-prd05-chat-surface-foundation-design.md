# PRD-05 Chat Surface Foundation (FE-only v1) — Design Spec

**Date:** 2026-04-18
**Scope:** FE-only foundation from PRD-05 (SEC-02/03/05/06/07/08/12). No BE contract changes.
**Source PRD:** `/Users/lap60705/zps_ws/projects/zps-ua-platforms-v1.1/PRDs/v2-agent/PRD-05-chat-ui-ux.md`
**Status:** Draft — pending review
**Owner:** FE (niennd)

---

## 1. Summary

Upgrade global chat surface to match PRD-05 daily-driver intent without waiting for BE work. Adds dedicated `/chat` route, 3-column layout with always-visible context block + preview pane, structured thread UX (Stop, ErrorCard, inline clarification), preview action bar (Copy/Rebuild/Publish/Discard), welcome state with 4 quick actions, slash commands, and keyboard shortcuts. All features ship without BE contract extensions.

### Sub-projects deferred to future scopes

| Feature | Reason deferred | Future scope |
|---|---|---|
| SEC-04 BE-backed session lifecycle (chat_session/chat_message tables, 90d archive cron) | Needs BE schema + endpoints | Scope B |
| SEC-05 pair validation endpoint (`GET /workspaces/{code}/ad-accounts/{id}`) | Needs new BE endpoint | Scope B |
| SEC-07 version dropdown + multi-version artifact | Needs BE artifact lineage (`parent_version_id`, `is_latest`) | Scope B |
| SEC-09 search history | Needs BE `GET /sessions?query=` | Scope B |
| SEC-10 multi-tab SSE broadcast + publish idempotency | Needs BE `idempotency_keys` table + SSE pub/sub | Scope B |
| SEC-11 F2 server timeout + F7 state mismatch | Needs BE timer + version echo | Scope B |
| SEC-13 3 core analytics events | Needs BigQuery pipeline + dataform | Scope C |
| SEC-14 9 new SSE events | Needs agent runtime + BE queue worker | Scope B |
| SEC-15 all new BE resources | Covered by Scope B |

---

## 2. Decisions locked during brainstorming

| Q | Question | Choice | Rationale |
|---|---|---|---|
| Q1 | PRD-05 scope decomposition | **A** — FE-only foundation v1 | Ship independently, 0 BE blocker |
| Q2 | Chat entry point | **B** — Dedicated `/chat` route + soft landing switch (keep `/` workspace picker, add "Open Chat" button) | Match PRD daily-driver intent without breaking tool-mode muscle memory |
| Q3 | Layout structure | **A** — 3-col always-visible (PRD default) | Context block always-visible avoids hidden-state bugs |
| Q4 | Context block behavior | **A** — Silent swap (update keys + URL, no agent message, disable during stream) | FE-only, no new SSE event needed |
| Q5 | Preview pane upgrade | **A** — Drop version dropdown, add Copy/Discard, upgrade Publish to confirm modal, readonly footer | No fake versioning — defer to Scope B when BE ready |
| Q6 | Thread UX | **A** — Ship Stop button + structured ErrorCard + inline clarification form | All 3 FE-doable, ship cohesive UX |
| Q7 | Quick actions | **C** — 3 supported + Analyze stub (4 buttons Create/Edit/Duplicate/Analyze) | Match current agent capability + generate PRD-06 priority signal |
| Q8 | Slash commands + keyboard | **A** — Full PRD spec (6 commands + 7 shortcuts) | Cheap to ship, high UX leverage |
| Arch | Component organization | **Approach 1** — Feature shell split | Refactor cost worth for maintainability |

---

## 3. Architecture & Routing

### 3.1 Routes

- **New:** `src/app/(private)/chat/page.tsx` — client component render `<ChatShell mode="route" />`.
- **Existing:** `GlobalChatOverlay.tsx` render `<ChatShell mode="overlay" />` — keep current toggle UX.
- **Landing soft-switch:** `/` (workspace switcher) adds `"Open Chat"` button alongside Facebook/Google Ads buttons. Click → `router.push("/chat?workspaceCode=...&adAccountId=...")`. No auto-redirect.
- **Back-to-tools FAB:** rendered only when `mode="route"`. Fixed bottom-right. Click → `router.push("/fb/campaigns/?workspaceCode=...")`.

### 3.2 Mode prop differences

| Concern | `mode="overlay"` | `mode="route"` |
|---|---|---|
| Outer container | Inherits `GlobalChatOverlay` fixed inset-0 z-100 | Full bleed inside `(private)` layout |
| Close affordance | `closeChat()` hides overlay | No explicit close — `router.back()` or FAB |
| Top spacer | `h-10` (clear toggle bar) | None |
| FAB back-to-tools | Hidden | Visible |

Mode branching totals ~15 LOC. Does not justify duplicate components.

### 3.3 Cutover plan

1. Build `shell/*` new files alongside existing `ChatLayout.tsx`.
2. Switch `GlobalChatOverlay` import to `<ChatShell mode="overlay" />`.
3. Create `/chat/page.tsx` using `<ChatShell mode="route" />`.
4. Smoke test both modes manually.
5. Delete `ChatLayout.tsx`, `PreviewClarificationModal.tsx`, and old root-level `ChatThread.tsx` in same PR (final commit). **Keep `ChatPreview.tsx`** — it is the variant dispatcher consumed by the new `ChatPreviewPane`.

---

## 4. Component tree & responsibilities

### 4.1 Folder layout

```
src/features/global-chat/
  shell/
    ChatShell.tsx              — layout orchestrator, hooks lift, mode chrome
    ChatSidebar.tsx            — sessions list + New chat + user badge
    ChatThread.tsx             — messages area, ChatMessages + WelcomeState + ErrorCard + InlineClarificationCard slots + ChatInput
    ChatInput.tsx              — textarea, Send/Stop toggle, slash autocomplete host, keyboard shortcuts local
    ChatPreviewPane.tsx        — ContextBlock + ChatPreview body + PreviewActionBar
    ContextBlock.tsx           — workspace + ad_account dropdowns (silent swap)
    WelcomeState.tsx           — welcome copy + 4 quick-action buttons
    SlashCommandMenu.tsx       — autocomplete dropdown anchored to ChatInput
    KeyboardHelpModal.tsx      — Cmd+/ reference modal (tabs: shortcuts / slash commands)
    PreviewActionBar.tsx       — 4 actions Copy/Rebuild/Publish/Discard
    PublishConfirmModal.tsx    — shadcn Dialog confirmation before publish
  preview/
    shared/
      ErrorCard.tsx            — structured error (new)
      InlineClarificationCard.tsx — replaces modal (new)
      (existing unchanged) PreviewRiskHeatmap, PreviewAuditFooter, PreviewConfirmButton,
                            PreviewReasoning, PreviewCreativePreview,
                            preview-derivers, preview-types, risk-severity
    ChatPreviewEdit/Duplicate/Create.tsx (existing, unchanged)
    ChatPreview.tsx (existing, variant dispatch — stays; used by ChatPreviewPane)
  lib/
    quick-actions.ts           — template registry (4 entries)
    slash-commands.ts          — command taxonomy (6 entries)
    use-keyboard-shortcut.ts   — OS-aware global hook
  (existing) GlobalChatContext, global-chat-sessions, use-global-chat-messages, global-chat-contract

src/app/(private)/chat/page.tsx — renders <ChatShell mode="route" />

Deleted after cutover smoke:
  ChatLayout.tsx
  ChatThread.tsx (old root)
  PreviewClarificationModal.tsx
```

### 4.2 Responsibility matrix

| Component | Owns | Props in |
|---|---|---|
| `ChatShell` | layout grid, keyboard shortcuts register, mode-gated chrome | `mode: "route" \| "overlay"` |
| `ChatSidebar` | sessions list, New Chat trigger, user badge; search input rendered disabled | `sessions, activeId, onSelect, onNew` |
| `ChatThread` | messages render + scroll + input slot + ErrorCard + InlineClarificationCard | `messages, isStreaming, onSend, onStop, clarification, onClarificationSubmit, onClarificationCancel, onRetry` |
| `ChatInput` | textarea + Send/Stop toggle + slash menu host + shortcuts local | `value, onChange, onSend, onStop, isStreaming, disabled` |
| `ChatPreviewPane` | ContextBlock + preview body + action bar bottom | `bundle, previewId, confirmState, onConfirm, onRebuild, onDiscard, onCopy, queueGroupId, errorMessage, workspaceAssets, lastAssistantMessage` |
| `ContextBlock` | workspace + ad_account dropdowns, silent swap, disable during stream | `isStreaming` |
| `WelcomeState` | welcome copy + 4 quick action buttons | `onPick: (template: string, cursorAt: string) => void` |
| `SlashCommandMenu` | autocomplete dropdown | `filter, onSelect` |
| `KeyboardHelpModal` | 2-tab modal (shortcuts / slash commands) | `open, onClose` |
| `PreviewActionBar` | 4 action buttons | `confirmState, onCopy, onRebuild, onPublishClick, onDiscard` |
| `PublishConfirmModal` | shadcn Dialog | `bundle, open, onConfirm, onCancel` |
| `ErrorCard` | structured error display | `errorMeta, onRetry?` |
| `InlineClarificationCard` | inline question form (chips or dropdown) | `request, onSubmit, onCancel` |

### 4.3 State ownership

- **Sessions, activeId, titles:** `useGlobalChatSessions` (existing) — owned by `ChatShell`.
- **Messages, streaming flag, send/stop, clarification:** `useGlobalChatMessages` (existing, extend) — owned by `ChatShell`.
- **Preview artifacts, activePreviewId, clarificationRequest:** `GlobalChatContext` (existing).
- **Context (workspace + ad_account):** `useKeys` provider (existing) — `ContextBlock` reads + writes directly.
- **ChatInput local state (input text, slash menu open, cursor):** `ChatInput` internal only.

---

## 5. Data flow

### 5.1 SSE events → state → render

```
Agent SSE (/api/v1/agent/chat)
    │
    ▼
useGlobalChatMessages (reader loop)
    │
    ├── text | stream_delta        → setMessages (append chunk)          → ChatMessages
    ├── thinking                   → setMessages (thinkingBlocks.push)   → ChatMessages
    ├── tool_use | tool_result     → setMessages (toolCalls)             → ChatMessages
    ├── task_*                     → setMessages (subAgents)             → ChatMessages
    ├── preview                    → GlobalChatContext.upsertPreviewArtifact + setActivePreviewId
    │                                                                    → ChatPreviewPane
    ├── clarification_request      → GlobalChatContext.setClarificationRequest
    │                                                                    → ChatThread renders InlineClarificationCard
    ├── error                      → setMessages (errorMeta + resolved msg)
    │                                                                    → ChatMessages renders ErrorCard for that msg
    └── result                     → setMessages (isStreaming=false + resultMeta)
```

No new SSE event in Scope A. Existing contract sufficient.

### 5.2 User actions

| User action | Handler | Effect |
|---|---|---|
| Enter / Cmd+Enter | `ChatInput.onSend` → `useGlobalChatMessages.sendMessage(text)` | POST /api/v1/agent/chat with workspace_context, session_id, last_preview_id? |
| Click quick action | `WelcomeState.onPick` → `ChatInput` prefill + focus + select cursorAt placeholder | No auto-send |
| Type `/`, pick slash cmd | `ChatInput` + `SlashCommandMenu` → replace line with expanded template | No auto-send |
| Stop / Esc | `ChatInput.onStop` → `abortRef.current?.abort()` | Close SSE client-side, finalize last msg |
| Workspace / ad_account selector | `ContextBlock` → `setKeys` + URL push | Silent swap. Disabled while streaming |
| Rebuild | `PreviewActionBar.onRebuild` → `ChatShell.handleRebuild` (existing resend last user msg) | |
| Publish → confirm | `PreviewActionBar` → open `PublishConfirmModal` → confirm → `sendConfirmMessage(previewId)` (existing) | |
| Copy | `PreviewActionBar.onCopy` → `navigator.clipboard.writeText(JSON.stringify(bundle))` + toast | |
| Discard | `PreviewActionBar` → inline confirm → `GlobalChatContext.clearPreviewState()` + toast | Client-only |
| Submit clarification | `InlineClarificationCard.onSubmit` → `sendClarificationResponse(requestId, label, id)` (existing) | |
| Cancel clarification | `InlineClarificationCard.onCancel` → `setClarificationRequest(null)` | No BE call |

### 5.3 Clarification form contract (Scope A)

Existing BE contract remains single-question:

```ts
type ClarificationRequest = {
  request_id: string;
  question: string;
  options: Array<{ id: string; label: string; default?: boolean }>;
  severity: "critical" | "soft";
};
```

Scope A **keeps single-choice** but renders inline per PRD rules:

- `options.length ≤ 6` → chips horizontal
- `options.length > 6` → dropdown
- `severity: "critical"` → red border + no Cancel button
- `severity: "soft"` → yellow border + has Cancel button
- Option with `default: true` preselected on mount

Multi-field form (fields[] with text/number/date/multiselect) **deferred to Scope B** when BE extends contract.

---

## 6. Thread UX details

### 6.1 Stop button

- Renders replacing Send button when `isStreaming`. Icon `Square` red-500.
- Click → `onStop()` → `abortRef.current?.abort()` (existing).
- `Esc` when input focused + streaming → same as Stop.
- No BE abort endpoint. Finalize last assistant message with accumulated content.

### 6.2 ErrorCard

Rendered in place of `last.content` when `last.role === "assistant" && last.errorMeta`.

```
┌─────────────────────────────────────────────┐
│ ⚠  {errorMeta.code}                         │
├─────────────────────────────────────────────┤
│ {errorMeta.message or V2_ERROR_MESSAGES[code].message}
│                                             │
│ ▸ Nguyên nhân: {errorMeta.hint}             │  (conditional)
│                                             │
│ [Thử lại]                                   │  (if errorMeta.retryable)
└─────────────────────────────────────────────┘
```

Props `{ errorMeta, onRetry? }`. Retry fires `onRetry` = resend last user message.
Fallback for code not in `V2_ERROR_MESSAGES`: render code as title + `errorMeta.rawMessage ?? "Có lỗi, liên hệ support"` + `[Copy lỗi]` JSON.

### 6.3 InlineClarificationCard

Rendered by `ChatThread` above `ChatInput` when `clarificationRequest != null`.

```
┌────────────────────────────────────────────────┐
│ 🤔 {request.question}                          │
├────────────────────────────────────────────────┤
│ [opt1] [opt2] [opt3]                           │  chips if ≤6
│      OR                                        │
│ Chọn... ▾                                      │  dropdown if >6
│                                                │
│ [Xác nhận]  [Bỏ qua]                           │  (disabled until selected; no Bỏ qua if critical)
└────────────────────────────────────────────────┘
```

---

## 7. Preview pane upgrade

### 7.1 PreviewActionBar

Bar renders 4 buttons: Copy / Rebuild / Publish / Discard. State driven from existing `confirmState` (7 states):

| confirmState | Copy | Rebuild | Publish | Discard |
|---|---|---|---|---|
| validating | disabled | disabled | "Validating..." disabled | disabled |
| ready | enabled | enabled | **primary enabled** | enabled |
| confirming | disabled | disabled | spinner | disabled |
| published | enabled | enabled | "Published ✓" disabled | disabled |
| failed | enabled | enabled | "Retry" variant | enabled |
| blocked | enabled | enabled | disabled + tooltip lists reasons | enabled |
| expired | enabled | "Rebuild" primary variant | disabled | enabled |

### 7.2 Copy

`onCopy` → `navigator.clipboard.writeText(JSON.stringify(bundle, null, 2))` → sonner toast `"Đã copy artifact JSON"` 2s. Always enabled except `validating`.

### 7.3 Rebuild

Existing behavior — resend last user message. No confirm gate.

### 7.4 Publish

Click → open `PublishConfirmModal`:

```
Publish preview này lên queue?
──────────────────────────────
{totals.campaigns} campaigns · {totals.adsets} adsets · {totals.ads} ads
Ad account: {audit.target_ad_account_id}
Estimated duration: ~30s.

[Hủy]   [Xác nhận publish]
```

Xác nhận → close modal + `sendConfirmMessage(bundle.previewId)` (existing). Reads `bundle.riskSummary.totals` + `bundle.executionPlan.data.audit.target_ad_account_id`.

### 7.5 Discard

Click → inline confirm replacing action bar for 3s: `"Discard preview? [Xác nhận] [Hủy]"`. Xác nhận → `clearPreviewState()` + toast. Client-only.

### 7.6 Readonly footer

Static text below preview body, above action bar: `"Readonly · Edit qua chat để agent rebuild version mới"`. Muted-foreground.

---

## 8. Quick actions, slash commands, keyboard

### 8.1 Quick actions registry (`lib/quick-actions.ts`)

```ts
export const QUICK_ACTIONS = [
  { id: "create", icon: "🚀", label: "Create campaign",
    template: "Tạo campaign UA cho game [tên game], target [iOS/Android], budget [$X]/day, audience [mô tả]. Optimization: [CPI/ROAS/MAI].",
    cursorAt: "[tên game]" },
  { id: "edit", icon: "✏️", label: "Edit campaign",
    template: "Edit campaign [campaign_id] đổi [field] thành [value mới]. Lý do: [...]",
    cursorAt: "[campaign_id]" },
  { id: "duplicate", icon: "📑", label: "Duplicate campaign",
    template: "Duplicate campaign [campaign_id] sang ad account [target_ad_account] với audience [new target]. Giữ nguyên creative.",
    cursorAt: "[campaign_id]" },
  { id: "analyze", icon: "📊", label: "Analyze performance [beta]",
    template: "Phân tích performance campaign [campaign_id] tuần qua vs tuần trước. Focus: CTR, CPI, ROAS.",
    cursorAt: "[campaign_id]", betaBadge: true },
] as const;
```

### 8.2 Slash commands registry (`lib/slash-commands.ts`)

```ts
export const SLASH_COMMANDS = [
  { cmd: "/new",       desc: "Start new session",          action: "new_session" },
  { cmd: "/edit",      desc: "Edit existing campaign",     action: "prefill", templateId: "edit" },
  { cmd: "/dup",       desc: "Duplicate campaign (short)", action: "prefill_with_arg", templateId: "duplicate", argAt: "[campaign_id]" },
  { cmd: "/duplicate", desc: "Duplicate campaign",         action: "prefill_with_arg", templateId: "duplicate", argAt: "[campaign_id]" },
  { cmd: "/clear",     desc: "Clear current thread",       action: "clear_confirm" },
  { cmd: "/help",      desc: "Show shortcuts",             action: "open_help_modal" },
] as const;
```

Actions resolution in `ChatInput`:
- `prefill` → replace line with `QUICK_ACTIONS[templateId].template`
- `prefill_with_arg` → parse arg after command, inject into `argAt` placeholder
- `new_session` → `createSession()` + focus input
- `clear_confirm` → confirm toast → `clearSession()`
- `open_help_modal` → `setHelpModalOpen(true)`

### 8.3 Keyboard shortcuts

OS-aware modifier detect via `navigator.platform` (Cmd on mac, Ctrl otherwise).

| Shortcut | Scope | Action |
|---|---|---|
| Cmd/Ctrl + K | Global (ChatShell) | `createSession()` + focus input |
| Cmd/Ctrl + Enter | Input focused | Force send (ignore IME) |
| Esc | Context-aware | Priority: close modal > close autocomplete > stop stream > blur input |
| Cmd/Ctrl + / | Global | Toggle `KeyboardHelpModal` |
| ↑ | Input empty + cursor at start | Prefill with last user message content |
| Tab | SlashCommandMenu open | Accept highlighted command |
| Shift + Enter | Input focused | Newline (default textarea) |

Hook API:

```ts
useKeyboardShortcut({ key: "k", meta: true }, handler, { enabled });
```

Register in `ChatShell` for globals. Register in `ChatInput` for input-scoped.

---

## 9. Responsive

Simplified 2-breakpoint (full 4-breakpoint deferred to v1.1):

| Breakpoint | Sidebar | Thread | Preview |
|---|---|---|---|
| `≥ 1200px` | 220px fixed | fluid | 320-420px resizable (ResizablePanelGroup) |
| `< 1200px` | 220px fixed | fluid | Drawer right — toggle top-right thread, slide 380px overlay |

`< 768px` out-of-scope → banner `"Mở trên desktop để dùng đầy đủ"`.

### 9.1 ContextBlock on `<1200px`

When preview pane is a drawer (closed by default), `ContextBlock` is NOT visible outside the drawer. To keep user aware of current workspace/ad_account context, `ChatThread` header shows a **readonly context summary** (`ZPS Launcher · AdAcc-123`) as a thin bar. Clicking the summary opens the preview drawer focused on `ContextBlock`. Full editing only available inside the drawer.

---

## 10. Testing strategy

### 10.1 Vitest unit (new)

- `lib/quick-actions.test.ts` — registry integrity
- `lib/slash-commands.test.ts` — action enum completeness
- `lib/use-keyboard-shortcut.test.ts` — OS-aware modifier
- `shell/WelcomeState.test.tsx` — render 4 buttons, onPick fires correctly
- `shell/SlashCommandMenu.test.tsx` — prefix filter, keyboard nav, arg parse
- `shell/ContextBlock.test.tsx` — selector change triggers setKeys + URL push
- `preview/shared/ErrorCard.test.tsx` — V2 code lookup, fallback, retry conditional
- `preview/shared/InlineClarificationCard.test.tsx` — chips/dropdown threshold, default preselect, severity styling

### 10.2 Cypress E2E (extend existing)

Keep `agent-preview-edit-happy.cy.ts`, `agent-preview-duplicate-clarification.cy.ts`. Add:

- `chat-route-landing.cy.ts` — `/` shows "Open Chat" → `/chat` 3-col render
- `chat-welcome-quick-action.cy.ts` — welcome state, Create click prefill, send
- `chat-slash-command.cy.ts` — `/dup camp_1` → menu → Tab → template expand with arg
- `chat-keyboard-cmd-k.cy.ts` — Cmd+K new session
- `chat-stop-button.cy.ts` — stream active → Stop click → input re-enables
- `chat-publish-confirm-modal.cy.ts` — Publish click opens modal with campaign count

### 10.3 Manual smoke checklist

- [ ] `/chat` renders with mode=route (no overlay chrome, FAB visible)
- [ ] GlobalChatToggle still renders mode=overlay
- [ ] Context block selectors disable when `isStreaming`
- [ ] 4 quick actions prefill + cursor placement
- [ ] All 6 slash commands resolve correct action
- [ ] ErrorCard renders on known code, fallback on unknown
- [ ] InlineClarificationCard chips ≤6, dropdown >6, severity styling
- [ ] Copy → paste into notepad works
- [ ] Discard → preview clears
- [ ] Publish confirm modal shows correct campaign count
- [ ] Responsive drawer at 1100px viewport

---

## 11. Out-of-scope (reminder for plan authors)

The following PRD-05 requirements are **explicitly out-of-scope** for this design and should NOT be implemented in scope A:

- Post-login auto-redirect to `/chat`
- BE-backed session persistence (keep localStorage)
- Session archive cron (90d) + Restore flow
- Search bar functional (disabled placeholder only)
- Multi-tab SSE broadcast + tab_id echo
- Publish Idempotency-Key header
- Artifact version dropdown / parent_version_id lineage
- Analytics 3 core events (chat_message_sent / preview_built / queue_success)
- 9 new SSE events beyond existing (preview / clarification_request / error / result)
- Server-side F2 TIMEOUT / F7 STATE_MISMATCH handling
- BE endpoint `GET /workspaces/{code}/ad-accounts/{id}` for pair validation
- Mobile responsive <768px full support (banner fallback only)
- Icon rail sidebar at 1200-1440px (always 220px fixed)

---

## 12. Open questions (none blocking)

- Should `/chat` route gate on workspace being selected? Current plan: allow empty workspace state, `ContextBlock` shows "Chọn workspace để bắt đầu" placeholder. Confirm during implementation if UX needs stronger gate.
- `/clear` command confirmation toast vs inline — current plan: sonner toast with Action button. Revisit if feedback signals confusion.
- ↑ arrow to edit last message: currently only when input empty + cursor at position 0. Revisit if users want full history navigation.
