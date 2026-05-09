# Sprint 7 — Agent Object Chat (Design Spec)

**Date:** 2026-05-10
**Repo:** `p25002_the_creator`
**Branch baseline:** `develop`
**PRD bundle:** `docs/prd-bundles/2026-05-10-agent-object-chat-sprint/`
**Approach:** A — slice-by-slice trong `src/features/global-chat/` (xem trade-off cuối doc)

---

## 1. Sprint Goal + Scope

Biến chat thành workspace UA hàng ngày: operator chọn specialist agent (chip), gắn UA platform objects (chip workspace/game/ad-account/campaign), và nhìn thấy schedule UI (prototype).

Sprint 7 ship đầy đủ 5 milestones M1 → M5 trong PRD bundle:

| Milestone | Deliverable | Rủi ro |
|---|---|---|
| M1 | Agent chip trong composer + `?agent=<id>` routing | Thấp — BE đã ship `?agent=` |
| M2 | UA Platform Object Chips (workspace/game/account/campaign) + body fields mới | Trung — BE silent ignore field nếu chưa consume |
| M3 | Static catalog + Agent Discovery drawer (mở từ composer) | Thấp — FE-only |
| M4 | Schedule UI prototype (capability flag false, submit disabled) | Thấp — UI-only, BE wire-up Sprint 8 |
| M5 | Vitest + Cypress smoke + Linear handoff ticket | Thấp |

**LOC budget estimate:** ~870 production / ~210 test. Trigger STOP + 3-option analysis nếu chạm 1500.

**Out of scope (defer):**

- Auto-execution của campaign edits.
- Custom user prompts / agent builder.
- Slack/Telegram delivery.
- Schedule run rendering trong inbox (BE-05 chưa ship).
- Confirmation token rotation (BE-06 — existing flow đủ dùng Sprint 7).
- Trace ID always-on (BE-08 — existing dev badge đủ dùng).

---

## 2. Decisions Confirmed

| Quyết định | Giá trị | Nguồn |
|---|---|---|
| Phạm vi sprint | Full M1 → M5 | BA xác nhận `2026-05-10` |
| BE Schedule (M4) | Chưa có gì — UI prototype + Linear ticket UA-platforms | BA xác nhận |
| Reasoning v1/v2 | **Drop v1 hoàn toàn**, retire `ReasoningToggle` + `useReasoningMode` + `AgentApiVersionBadge` | BA xác nhận |
| Endpoint URL | `${V2_BASE}/chat/stream?agent=<id>` (note: `/chat/stream` chứ không phải `/agent/chat`) | BA xác nhận |
| Body shape | **Flat top-level** — thêm `game_id`, `campaign_ids`, `metric_window` ngang hàng với existing fields | BA xác nhận (Cách 1) |
| Discovery surface | **Drawer mở từ composer button [Agents]** — chỉ 1 entry point Sprint 7 | BA xác nhận |
| Agent catalog source | Static FE catalog (per PRD-03 fallback) | Default (không ask, theo PRD) |
| Catalog endpoint | Hoãn tới Sprint 8+ (BE-01) | Default |

---

## 3. Architecture Overview

### 3.1 File map (delta)

```text
src/features/global-chat/
├── lib/
│   ├── use-agent-scope.ts             [NEW]    central state: agent + workspace/game/account/campaign/metric_window
│   ├── use-schedule-capability.ts     [NEW]    M4 capability flag (env-driven)
│   ├── agent-catalog.ts               [NEW]    static catalog 4 agent
│   └── use-reasoning-mode.ts          [DELETE]
├── shell/
│   ├── ChatInput.tsx                  [EDIT]   toolbar add buttons [Agents] [Context] [Schedule]
│   ├── ChatShell.tsx                  [EDIT]   render AgentChip + ScopeChips area
│   ├── AgentChip.tsx                  [NEW]
│   ├── ScopeChips.tsx                 [NEW]    strip 4 chip
│   ├── AgentDiscoveryDrawer.tsx       [NEW]    list 4 card, mode='pick'|'discover'
│   ├── ScopePickerDrawer.tsx          [NEW]    workspace → game → account → campaign
│   ├── ScheduleModal.tsx              [NEW]    capability-flag gated
│   ├── ReasoningToggle.tsx            [DELETE]
│   └── AgentApiVersionBadge.tsx       [DELETE]
├── use-global-chat-messages.ts        [EDIT]   URL `${V2}/chat/stream?agent=<id>` + body flat fields

src/lib/types/
└── agent-objects.ts                   [NEW]    AgentId, AgentDescriptor, AgentScope, ScheduleSpec, MetricWindow

src/lib/utils.ts                       [EDIT]   `generateBaseAgentApiUrl()` no-arg (always v2)
src/lib/api.ts                         [EDIT]   adjust mcp-tools call site (1 chỗ)

cypress/e2e/sprint7-agent-objects.cy.ts [NEW]   3 smoke case

docs/qa-evidence/2026-05-10-sprint7/    [NEW]   QA artifacts
```

### 3.2 Ownership map

| State | Owner | Scope | Persistence |
|---|---|---|---|
| `activeAgentId` | `useAgentScope` | per-tab | localStorage |
| `workspace/game/account/campaign/metric_window` | `useAgentScope` | per-tab | localStorage |
| Chat session messages | `useGlobalChatMessages` (existing) | per-session | localStorage (existing) |
| Schedule capability | `useScheduleCapability` | per-build | env var compile-time |
| Static agent catalog | `agent-catalog.ts` | per-build | static module |

### 3.3 Why this shape

- **Hook over Provider:** `useAgentScope` mirror pattern `useReasoningMode` (localStorage + custom event). Multi-instance trong tab tự sync, không cần wrap `<Provider>` ở root.
- **One drawer for both M1 and M3:** `AgentDiscoveryDrawer` reusable — mode `pick` cho M1 (composer button), mode `discover` cho M3 (cùng drawer + thêm "Schedule" CTA). Tiết kiệm 1 component vs tách 2.
- **Drop ReasoningToggle:** Sprint 7 retire v1, agent chip thành source-of-truth routing. Tiết kiệm ~180 LOC bù budget cho phần thêm.
- **Domain-scoped types:** `src/lib/types/agent-objects.ts` (memory rule `project_types_convention`).

---

## 4. Components per Milestone

### 4.1 M1 — Agent Selection in Chat

**`useAgentScope`** — `lib/use-agent-scope.ts`

```ts
type AgentScope = {
  activeAgentId: AgentId;          // default 'generalist'
  workspaceCode: string | null;
  gameId: string | null;
  adAccountIds: string[];
  campaignIds: string[];
  metricWindow: MetricWindow;
};

type MetricWindow = {
  preset: 'yesterday' | 'last_7d' | 'last_14d' | 'last_30d';
  timezone: string;                 // IANA, default 'Asia/Ho_Chi_Minh'
};

type AgentId = 'daily_ua_manager' | 'budget_autopilot' | 'creative_testing' | 'generalist';

useAgentScope(): {
  scope: AgentScope;
  setActiveAgent: (id: AgentId) => void;
  setScope: (patch: Partial<AgentScope>) => void;
  clearAgent: () => void;
};
```

- localStorage key: `globalChat.agentScope`.
- Custom event: `globalChat.agentScope:change`.
- Default scope: `{ activeAgentId: 'generalist', workspaceCode: null, gameId: null, adAccountIds: [], campaignIds: [], metricWindow: { preset: 'yesterday', timezone: 'Asia/Ho_Chi_Minh' } }`.

**`AgentChip`** — `shell/AgentChip.tsx`

```ts
props: { agentId: AgentId; onClick: () => void; onRemove: () => void }
```

- Render `[icon] <displayName> [x]`. Hidden khi `activeAgentId === 'generalist'`.
- onClick → info popover (persona + boundary + buttons "Switch", "Schedule").

**`use-global-chat-messages.ts` edits**

1. URL: `${generateBaseAgentApiUrl()}/chat/stream?agent=${snapshot.activeAgentId}` (drop `reasoningMode` arg, append `/stream`).
2. Drop `isV2 = reasoningMode === 'v2'` branch — luôn dùng v2 path.
3. Snapshot scope tại fetch start (race protection — Section 6 case 9).
4. Tag in-flight assistant message với `respondedByAgentId: snapshot.activeAgentId` để Section 6 case 9 mismatch badge render được.

**`chat-types.ts` edit** — thêm 1 field optional vào `ChatMessage`:

```ts
type ChatMessage = { ...existing, respondedByAgentId?: AgentId };
```

### 4.2 M2 — UA Platform Object Chips

**`ScopeChips`** — `shell/ScopeChips.tsx`

```ts
props: { onEdit: () => void }
```

- 4 chip strip: Workspace / Game / Ad Account / Campaign. Mỗi chip có nút `[x]` riêng.
- Empty state: 1 chip mờ "Chọn workspace để bắt đầu" → click = `onEdit()`.

**Cascade rules:**

| Clear field | Field bị clear theo | Lý do |
|---|---|---|
| `workspaceCode` | `gameId`, `adAccountIds`, `campaignIds` | Workspace là permission scope; đổi workspace = mất quyền với mọi child |
| `gameId` | (không cascade) | Game là filter label, không phải parent của ad account |
| `adAccountIds` | `campaignIds` | Campaign luôn thuộc 1 ad account (Meta/Google constraint) |
| `campaignIds` | (leaf) | Không có sub-object trong v1 scope |

**Data model note:** Workspace ↔ Game là M:N permission (`WorkspaceConfig.manageGames: string[]`). Game catalog (`src/lib/types/app.ts`) không có `workspace_id`. ScopePickerDrawer phải filter game/account theo `keys.workspace?.manageGames` + `keys.workspace?.manageAdAccounts`.

**`ScopePickerDrawer`** — `shell/ScopePickerDrawer.tsx`

```ts
props: { open: boolean; onClose: () => void }
```

- 4 step picker tuần tự. Workspace từ `useKeys()`. Game từ `workspace.manageGames`. Ad account từ `workspace.manageAdAccounts`. Campaign từ BE-03 endpoint (chưa có → placeholder note "Cần BE confirm endpoint" + ghi vào Linear ticket).
- Search + Recent first.
- Validate khi confirm (Section 6 case 3).

**Body field wiring** — `use-global-chat-messages.ts:449`:

```ts
body: JSON.stringify({
  message: text,
  messages: outgoing,
  game: null,                              // existing — giữ tương thích
  ad_account_id: snapshot.adAccountIds[0] ?? null,
  workspace_code: snapshot.workspaceCode,
  game_id: snapshot.gameId,                // M2 NEW
  campaign_ids: snapshot.campaignIds,      // M2 NEW (luôn array)
  metric_window: snapshot.metricWindow,    // M2 NEW
  ...(recentAssets.length > 0 ? { assets: recentAssets } : {}),
  ...(lastPreviewId ? { last_preview_id: lastPreviewId } : {}),
  ...(clarificationResponse ? { clarification_response: ... } : {}),
  ...(agentSessionRef.current ? { session_id: agentSessionRef.current } : {}),
}),
```

### 4.3 M3 — Agent Discovery

**`agent-catalog.ts`** — `lib/agent-catalog.ts`

```ts
export const AGENT_CATALOG: AgentDescriptor[] = [
  {
    id: 'daily_ua_manager',
    displayName: 'Daily UA Manager',
    purpose: 'Tạo daily UA brief đã verify data, watchlist và recommendation an toàn.',
    goodFor: ['Daily morning brief', 'Multi-account snapshot', 'Watchlist và blockers'],
    needs: ['workspace', 'game', 'adAccount'],
    boundary: 'Analysis và preview only. Execute requires explicit confirmation.',
    primaryCta: 'Tạo brief UA hôm nay',
    category: 'Daily Operations',
    schedulable: true,
  },
  {
    id: 'budget_autopilot',
    displayName: 'Budget Autopilot',
    purpose: 'Khuyến nghị scale/hold/reduce/pause cho budget an toàn.',
    goodFor: ['Daily budget review', 'Account hit/miss target'],
    needs: ['workspace', 'adAccount'],
    boundary: 'Preview-only; execute chỉ sau khi anh xác nhận rõ.',
    primaryCta: 'Kiểm tra scale/hold/reduce',
    category: 'Budget',
    schedulable: true,
  },
  {
    id: 'creative_testing',
    displayName: 'Creative Testing',
    purpose: 'Phân loại creative: winner/loser/fatigue, đề xuất safe test.',
    goodFor: ['Tuần phân tích creative', 'Đề xuất safe test plan'],
    needs: ['workspace', 'adAccount', 'campaign', 'metricWindow'],
    boundary: 'Preview-only; internal execute chỉ sau xác nhận.',
    primaryCta: 'Phân loại creative',
    category: 'Creative',
    schedulable: false,  // PRD-04 V1 — schedule chỉ daily_ua_manager + budget_autopilot
  },
  {
    id: 'generalist',
    displayName: 'Generalist',
    purpose: 'Hỏi đáp tự do, không inject specialist skill.',
    goodFor: ['Khám phá tự do', 'Câu hỏi không thuộc 3 domain trên'],
    needs: [],
    boundary: 'Legacy chat path.',
    primaryCta: 'Hỏi bất kỳ',
    category: 'General',
    schedulable: false,
  },
];

export function getAgentById(id: string): AgentDescriptor | undefined { ... }
```

**`AgentDiscoveryDrawer`** — `shell/AgentDiscoveryDrawer.tsx`

```ts
props: {
  open: boolean;
  onClose: () => void;
  mode: 'pick' | 'discover';
}
```

- 4 card từ `AGENT_CATALOG`. Card show: name, purpose, needs (chip), boundary (label màu), buttons "Use in chat" + "Schedule".
- "Use in chat" → `setActiveAgent(id)` + `onClose()`.
- "Schedule" → đóng drawer, mở `ScheduleModal` với `initialAgentId`.
- Search local theo `displayName` + `id` + `category`.
- QA/dev mode (`NEXT_PUBLIC_DEV_MODE=true`) → show extra: agent id + route path. Operator mode ẩn.

### 4.4 M4 — Schedule UI Prototype

**`useScheduleCapability`** — `lib/use-schedule-capability.ts`

```ts
useScheduleCapability(): { enabled: boolean }
// reads process.env.NEXT_PUBLIC_SCHEDULE_ENABLED === 'true'
// default false
```

**`ScheduleModal`** — `shell/ScheduleModal.tsx`

```ts
props: { open: boolean; onClose: () => void; initialAgentId?: AgentId }
```

- Form fields: `name`, `description?`, `active` toggle, scope summary block (đọc từ `useAgentScope`, cho phép override), `frequency` (`daily` | `weekly`), `runTime` (HH:mm), `timezone` (default `Asia/Ho_Chi_Minh`).
- Summary preview block phía dưới form (PRD-04 example).
- Submit:
  - `enabled === false` → disabled + tooltip "Đang chờ BE schedule API (BE-04). Sẽ bật trong Sprint 8."
  - `enabled === true` → gọi `POST /v1/schedules` (Sprint 8 implement).
- Cancel/Close không persist form state.

### 4.5 M5 — QA + Handoff

Không component UI mới. Deliverable:

- Vitest unit (Section 7.1).
- Cypress smoke (Section 7.2).
- Linear ticket UA-platforms (Section 7.4).
- QA evidence (Section 7.3).

---

## 5. Data Flow

### 5.1 Flow A — Operator chọn agent từ Discovery

```text
[ChatInput toolbar] click [Agents]
       │
       ▼
AgentDiscoveryDrawer open(mode='pick')
       │
       │ render 4 cards từ AGENT_CATALOG
       │
   click "Use in chat" trên card 'daily_ua_manager'
       │
       ▼
useAgentScope.setActiveAgent('daily_ua_manager')
       │
       ├─→ localStorage.setItem('globalChat.agentScope', {...})
       └─→ window.dispatchEvent('globalChat.agentScope:change')
       │
       ▼
AgentChip re-render (hook listener trigger)
Drawer onClose()
```

### 5.2 Flow B — Cascading clear khi đổi workspace

```text
state: { workspaceCode: 'pusoy_dn', gameId: 'pusoy', adAccountIds: ['act_123'], campaignIds: ['cmp_456'] }

user click [Workspace x] → ScopeChips.onClearWorkspace()
       │
       ▼
useAgentScope.setScope({
  workspaceCode: null,
  gameId: null,         // cascade
  adAccountIds: [],     // cascade
  campaignIds: [],      // cascade
})
       │
       ▼
localStorage write + event dispatch → 4 chip về empty state
```

### 5.3 Flow C — Send message (chỗ thay đổi nhiều nhất)

```text
[ChatInput] type + Enter → useGlobalChatMessages.sendMessage(text)
       │
       │ 1. snapshot = useAgentScope.scope    (race protection)
       │ 2. setMessages([...history, userMsg, streamingAssistantMsg])
       │
       ▼
URL build:
   base  = generateBaseAgentApiUrl()           // luôn v2, no arg
   path  = '/chat/stream'
   query = `?agent=${snapshot.activeAgentId}`
   ⇒ http://localhost:8001/api/v2/chat/stream?agent=daily_ua_manager

body build (flat):
   {
     message,
     messages: outgoing,
     workspace_code: snapshot.workspaceCode,
     ad_account_id: snapshot.adAccountIds[0] ?? null,
     game_id: snapshot.gameId,                 // M2 NEW
     campaign_ids: snapshot.campaignIds,       // M2 NEW
     metric_window: snapshot.metricWindow,     // M2 NEW
     ...(assets/lastPreviewId/clarification/sessionId existing)
   }
       │
       ▼
SSE stream loop (KHÔNG sửa) — preview/clarification/decision/result events giữ nguyên
```

### 5.4 Flow D — Schedule modal (capability flag false)

```text
AgentDiscoveryDrawer card → click "Schedule"
       │
       ▼
ScheduleModal open + initialAgentId='daily_ua_manager'
       │
       │ Form render. Submit reads useScheduleCapability().enabled
       │   - Sprint 7 default = false → button disabled + tooltip
       │
   user fill + click Submit (disabled, no-op)
   user click Cancel → onClose() (form state mất)
```

### 5.5 Flow E — Page load / hydrate

```text
ChatShell mount
       │
       ├─ useAgentScope() → readStored() từ localStorage
       │     ├─ key có + valid → restore
       │     ├─ key có + corrupt → DEFAULT + console.warn
       │     └─ key không → DEFAULT
       │
       ├─ useGlobalChat() (existing)
       ├─ useGlobalChatMessages() → load session messages (existing)
       ├─ useScheduleCapability() → đọc env (compile-time)
       │
       ▼
Render: AgentChip (nếu !generalist) + ScopeChips + ChatThread + Toolbar
       │
       ▼
useEffect post-load reconcile (Section 6 case 3):
   keys.workspace ready → reconcile(scope, workspace) → setScope nếu có invalid field
```

---

## 6. Error Handling

### 6.1 Matrix

| # | Scenario | Source | Behaviour |
|---|---|---|---|
| 1 | Unknown agent ID | SSE `error` | **Inline action button** "Chuyển sang Generalist + gửi lại" / "Bỏ qua" — không auto-fallback |
| 2 | Empty scope khi gửi (specialist) | FE pre-flight | Send disabled + helper text + shortcut button [Chọn workspace] |
| 3 | Inconsistent scope | FE | Validate khi confirm picker + reconcile post-load |
| 4 | Cross-workspace redirect | SSE tool_result | Existing `composer_redirect` flow, không đụng |
| 5 | Schedule submit khi flag false | FE | Tooltip + button disabled |
| 6 | BE ignore field mới | BE silent | Không UX impact + Linear ticket guarantee + QA manual verify |
| 7 | localStorage corruption | Hook init | Reset DEFAULT + `console.warn` |
| 8 | SSE connection drop | fetch error | Existing path, không đụng |
| 9 | Mid-stream scope/agent change | FE | Snapshot tại fetch start + tag `respondedByAgentId` vào bubble (chỉ render khi mismatch) |

### 6.2 Chi tiết case mới

**Case 1 — Unknown agent (offer fallback, không silent):**

```ts
// resolveErrorMessage thêm entry
{ code: 'UNKNOWN_AGENT', vi: 'Agent này không khả dụng.', retryable: false,
  hint: 'Chọn agent khác hoặc dùng Generalist.' }

// SSE handler
case 'error': if (event.code === 'UNKNOWN_AGENT') {
  // Append assistant bubble với resolved message + 2 inline button:
  //   [ Chuyển sang Generalist + gửi lại ]   [ Bỏ qua ]
  // Click "Chuyển + gửi lại" → clearAgent() + sendMessage(lastUserText)
  // Click "Bỏ qua" → giữ chip cũ
}
```

**Case 2 — Empty scope guard:**

```tsx
const { scope } = useAgentScope();
const requiresWorkspace = scope.activeAgentId !== 'generalist';
const canSend = !isStreaming && input.trim().length > 0 && (!requiresWorkspace || scope.workspaceCode != null);
const sendHint = requiresWorkspace && !scope.workspaceCode ? 'Chọn workspace để gửi tin' : null;
```

Generalist không cần workspace (PRD-02 §Agent Behavior). Specialist block.

**Case 3 — Inconsistent scope + post-load reconcile:**

```ts
function reconcile(scope, workspace): AgentScope {
  if (scope.workspaceCode !== workspace.workspaceCode) return scope;
  const validGame = !scope.gameId || workspace.manageGames.includes(scope.gameId);
  const validAdAccount = scope.adAccountIds.length === 0 ||
    workspace.manageAdAccounts.some(a => scope.adAccountIds.includes(a.id));
  return {
    ...scope,
    gameId: validGame ? scope.gameId : null,
    adAccountIds: validAdAccount ? scope.adAccountIds : [],
    campaignIds: validAdAccount ? scope.campaignIds : [],
  };
}

// useAgentScope:
useEffect(() => {
  if (!keys.workspace) return;
  const repaired = reconcile(scope, keys.workspace);
  if (!isEqual(repaired, scope)) {
    setScope(repaired);
    if (repaired.workspaceCode == null && scope.workspaceCode != null) {
      toast('Workspace đã chọn không còn quyền truy cập. Vui lòng chọn lại.');
    }
  }
}, [keys.workspace]);
```

**Case 6 — BE ignore field mới (no dev badge):**

FE không suy đoán BE state. Field `game_id`/`campaign_ids`/`metric_window` gửi top-level, BE chưa consume → silent drop (FastAPI `extra='ignore'` Sprint 6 verified). Risk operator nghĩ filter đã apply nhưng thực tế không.

Mitigation:

- Linear ticket UA-platforms list rõ contract FE expect (Section 7.4).
- QA manual verify: đối chiếu request body + BE log của 1 campaign cụ thể.

**Case 9 — Mid-stream race:**

In-flight request đóng băng URL + body tại fetch start. Chip update sang agent mới ngay nhưng response trả về vẫn từ agent cũ → tag bubble:

```tsx
// chat-types.ts
type ChatMessage = { ...existing, respondedByAgentId?: AgentId };

// ChatMessages render
{msg.role === 'assistant' && msg.respondedByAgentId
  && msg.respondedByAgentId !== currentAgentId && (
  <span className="text-xs opacity-60">
    Trả lời bởi {AGENT_CATALOG.find(a => a.id === msg.respondedByAgentId)?.displayName}
  </span>
)}
```

Render badge chỉ khi mismatch → không noise UI thông thường.

### 6.3 Cái KHÔNG xử lý Sprint 7

| Scenario | Lý do |
|---|---|
| Schedule run failure trong inbox | M4 chỉ UI prototype |
| Confirmation token expiry (BE-06) | Existing flow đủ |
| Trace ID always-on (BE-08) | Existing badge đủ |
| Multi-tab race khi gửi cùng lúc | Out of scope; abort signal hiện đủ |

---

## 7. Testing Strategy

### 7.1 Vitest unit

**`lib/use-agent-scope.test.ts`** (~10 case):

- Defaults to generalist + null scope.
- `setActiveAgent` persists localStorage + fires change event.
- `clearAgent` resets to generalist.
- `setScope({workspaceCode})` cascades clear of game/account/campaign.
- `setScope({adAccountIds: []})` cascades clear of campaignIds.
- `setScope({gameId: null})` does NOT cascade.
- Corrupt localStorage payload → silent reset DEFAULT.
- agentId not in catalog → silent reset to generalist.
- `reconcile()` removes game không thuộc workspace.manageGames.
- `reconcile()` preserves valid fields, only nulls invalid.

**`lib/agent-catalog.test.ts`** (~5 case):

- AGENT_CATALOG có chính xác 4 agent với required fields.
- `getAgentById('daily_ua_manager')` returns descriptor.
- `getAgentById('unknown')` returns undefined.
- `schedulable` agents = `[daily_ua_manager, budget_autopilot]`.

**`lib/use-schedule-capability.test.ts`** (~3 case):

- enabled === false when env unset.
- enabled === true when `NEXT_PUBLIC_SCHEDULE_ENABLED='true'`.
- enabled === false strict check (other strings).

### 7.2 Cypress smoke — `cypress/e2e/sprint7-agent-objects.cy.ts`

**Case A — Agent selection routes correctly:**

1. Visit `/chat`.
2. Click [Agents] → drawer mở.
3. Click "Use in chat" trên card "Daily UA Manager".
4. Drawer đóng, chip hiện.
5. Type "Tạo brief" + Send (workspace pre-selected qua test fixture).
6. Intercept POST → assert URL chứa `?agent=daily_ua_manager`.
7. Assert body chứa `workspace_code`, `game_id`, `ad_account_id`.

**Case B — Scope chips persist + cascade:**

1. Visit `/chat`.
2. Click [Context] → ScopePickerDrawer.
3. Pick Workspace=Pusoy DN, Game=Pusoy, AdAccount=Meta BRL Main, Campaign=Summer.
4. Confirm → 4 chip hiện.
5. Reload.
6. Assert 4 chip vẫn còn (localStorage hydrate).
7. Click [x] trên chip Workspace.
8. Assert game/account/campaign chip reset, workspace biến.

**Case C — Schedule modal disabled:**

1. Visit `/chat` (env `NEXT_PUBLIC_SCHEDULE_ENABLED` unset).
2. Click [Agents] → click "Schedule" trên card "Daily UA Manager".
3. ScheduleModal mở, fill form đầy đủ.
4. Hover button "Tạo lịch" → tooltip "Đang chờ BE schedule API...".
5. Assert button disabled.
6. Click Cancel → modal đóng, không persist state.

### 7.3 QA evidence — `docs/qa-evidence/2026-05-10-sprint7/`

- `request-snapshot-daily_ua_manager.json` — full URL + headers + body.
- `request-snapshot-generalist.json` — so sánh, không có `?agent=`.
- `screenshot-agent-chip.png` — composer với chip active.
- `screenshot-context-chips.png` — 4 scope chip.
- `screenshot-discovery-drawer.png` — drawer với 4 card.
- `screenshot-schedule-modal-disabled.png` — submit disabled + tooltip.
- `screenshot-unknown-agent-fallback.png` — bubble error + button "Chuyển sang Generalist".
- `qa-notes.md` — BE field acceptance check (game_id, campaign_ids, metric_window) đối chiếu BE log.

### 7.4 Linear ticket UA-platforms (M5 deliverable)

**Title:** `[BE] Sprint 7 follow-up — agent context fields + schedule CRUD`

**Body skeleton:**

```markdown
## Sprint 7 FE đã ship

Repo p25002_the_creator branch develop, MR #<number>.

## FE expects BE accept (priority HIGH)

Field FE gửi top-level trong /api/v2/chat/stream body — verify BE consume:
- workspace_code (existing ✅)
- ad_account_id (existing ✅)
- game_id (NEW — confirm filter logic)
- campaign_ids (NEW — confirm filter logic)
- metric_window (NEW — confirm preset enum: yesterday|last_7d|last_30d|...)

## FE expects BE ship Sprint 8 (priority HIGH)

Schedule CRUD endpoints (BE-04):
- POST /v1/schedules
- GET /v1/schedules?agent_id=...
- PATCH /v1/schedules/{id}
- DELETE /v1/schedules/{id}

Body shape FE expect: <link đến design doc Section 4.4>

Scheduled run output (BE-05):
- Recommend: write to chat session inbox với role=system, metadata.scheduled_run = {agent_id, run_time, trace_id}.

## Chưa khẩn cấp (Sprint 9+)

- Dynamic agent catalog endpoint (BE-01).
- Trace ID always-on response (BE-08).
- Cross-workspace target detection (BE-07) — existing redirect flow đủ tạm.
```

### 7.5 Cái KHÔNG test

| Bỏ qua | Lý do |
|---|---|
| Schedule submit happy path | M4 prototype, BE chưa có endpoint |
| Existing SSE events (preview/clarification/...) | Không thay đổi, có test cũ |
| `generateBaseAgentApiUrl()` no-arg | Trivial helper |
| Cross-tab agent sync (storage event) | Browser API, đã verified bởi useReasoningMode |
| Agent info popover content render | Visual-only, defer Sprint 8 |

---

## 8. LOC Budget

| Slice | Production | Test |
|---|---:|---:|
| M1 (chip + URL + types) | ~150 | ~50 |
| M2 (scope chips + picker + body fields) | ~280 | ~60 |
| M3 (catalog + discovery drawer) | ~220 | ~40 |
| M4 (schedule modal + capability hook) | ~200 | ~30 |
| M5 (QA + Linear) | 0 | ~70 |
| Retire (ReasoningToggle/badge/hook) | **−180** | **−40** |
| **Net** | **~870** | **~210** |

→ Dưới trigger 1500. Buffer ~600 LOC cho prop drilling / a11y / edge case. Nếu chạm 1500 mid-implement → STOP + 3-option analysis (memory rule `feedback_loc_mid_implement_trigger`).

---

## 9. References

- PRD bundle: `docs/prd-bundles/2026-05-10-agent-object-chat-sprint/`
  - PRD-01: Agent Object In Chat
  - PRD-02: UA Platform Object Chips
  - PRD-03: Agent Discovery
  - PRD-04: Scheduled Agent Runs
  - PRD-05: FE-BE Contract And Open Issues
  - sprint-backlog.md
  - acceptance-checklist.md
- Existing patterns referenced:
  - `src/features/global-chat/lib/use-reasoning-mode.ts` — localStorage + custom event hook pattern
  - `src/features/global-chat/use-global-chat-messages.ts` — chat send + SSE handler
  - `src/lib/types.ts:381` — `WorkspaceConfig.manageGames/manageAdAccounts` data model
  - `src/lib/types/app.ts` — App (game) catalog, no workspace_id

---

## 10. Approach Trade-offs

**Approach A (chosen):** Slice-by-slice trong `src/features/global-chat/`. Hook trung tâm `useAgentScope`. Drop `useReasoningMode` + 2 badge để bù LOC.

- ✅ Ít churn import path, đụng đúng global-chat folder.
- ✅ Có thể stop ở bất kỳ milestone nào nếu LOC chạm 1500.
- ❌ Concentrate complexity trong global-chat (đã lớn).

**Approach B (rejected):** Tách `src/features/agent-objects/` thành domain riêng.

- Refactor cost cao hơn → risk overrun LOC sớm.

**Approach C (fallback):** Cắt đôi delivery 7-A (M1+M2+M3) + 7-B (M4+M5).

- Chỉ kích hoạt nếu LOC chạm 1500 mid-implement và BA chọn split.

---

**Next step:** invoke writing-plans skill để tạo implementation plan chi tiết theo design này.
