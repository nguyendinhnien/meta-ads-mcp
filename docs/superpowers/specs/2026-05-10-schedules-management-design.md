# Schedules Management — Design Spec

**Date:** 2026-05-10
**Author:** niennd (via Claude brainstorming)
**Status:** Draft → awaiting BA review

## Goal

Cho user một trang `/schedules` để quản lý lịch chạy agent (list / create / edit / delete / toggle active), tận dụng BE-04 (Schedule CRUD đã ship dưới `/api/v2/agent/schedules`), và indicator session tự động trên ChatSidebar để user nhận diện brief auto-generated chưa đọc.

## Scope

**In:**
- Trang `/schedules` (list + CRUD), nav sidebar entry mới.
- Wizard 2-step Create từ /schedules; quick-create từ AgentCard giữ nguyên.
- Inline toggle Active, Edit (scope locked), Delete trong Edit footer.
- Auto-session indicator (1 icon slot bên trái title trong ChatSidebar): blue dot = unread auto, clock = read auto.
- Beta limit FE-only: 1 schedule cho non-admin, 5 cho admin (`userInfo.permission.admin === 1`).

**Out (defer):**
- Calendar/timeline view.
- Run history list per schedule.
- BE-side beta limit enforcement (Linear UA-platforms follow-up).
- E2E browser tests, snapshot tests.
- Cross-device read sync (localStorage only cho beta).

## Architecture & file layout

**Mới tạo:**

```
src/app/(private)/schedules/
  layout.tsx                       mirror agents/layout.tsx
  page.tsx                         <SchedulesPage />

src/features/global-chat/lib/
  schedule-mutations.ts            createScheduleRequest, patchScheduleRequest, deleteScheduleRequest (plain async fns, mirror agent-mutations.ts)
  use-schedule-list.ts             GET /api/v2/agent/schedules + reload + error
  schedule-serializer.ts           toBackend / fromBackend / formatRelative
  use-auto-session-flags.ts        cross-ref schedules.inbox_session_id + localStorage seen-set
  use-schedule-limit.ts            isAdmin + limit (5/1) + atLimit derived

src/features/global-chat/shell/
  SchedulesPage.tsx                header, filter dropdown, grid, empty/error states
  ScheduleCard.tsx                 card-list 2-col cell
  ScheduleFormFields.tsx           shared step-2 (name, freq, time, tz, desc, active)
  ScheduleWizardModal.tsx          /schedules Create — 2 steps (agent+scope, then form)
  ScheduleEditModal.tsx            Edit (form prefilled, scope locked, footer Delete + confirm)

src/lib/types/
  schedule.ts                      ScheduleOut, ScheduleCreate, SchedulePatch, ScheduleDescriptor (FE camelCase)
```

**Sửa:**

- `src/features/global-chat/shell/ScheduleModal.tsx` — body switch sang `<ScheduleFormFields/>`. Wire `createScheduleRequest` thật. Bỏ `disabled={!enabled}`.
- `src/features/global-chat/shell/ChatSidebar.tsx:92-109` — thêm `<SidebarMenuItem>` "Schedules" với `CalendarIcon` + `Link href="/schedules"`, đặt giữa Agents và Knowledge Bases. SessionListItem (line ~214) thêm slot icon trái: blue dot khi `unreadAutoIds.has(id)`, ClockIcon khi `autoSessionIds.has(id)` (chỉ 1 trong 2, dot ưu tiên). Lookup qua `useAutoSessionFlags()` — không cần thay đổi `SessionMeta` type.
- `src/features/global-chat/lib/use-schedule-capability.ts` — flip `SCHEDULE_ENABLED = true`. Update test.
- `src/features/global-chat/shell/AgentManagementPage.tsx` — pass `atLimit` xuống AgentCard để disable Schedule button khi đạt limit.

**Không đụng:** AgentCard structure (chỉ thêm prop `atLimit`), `useAgentScope`, `ScopeChipPopovers` (Wizard step-1 reuse trực tiếp).

## Components & responsibilities

**`SchedulesPage.tsx`** (~140 LOC) — page body. Mount `useScheduleList()` + `useScheduleLimit()`. Header: SidebarTrigger + CalendarIcon + title + count badge `<count>/<limit> lịch` (amber khi atLimit) + agent filter dropdown (`All / Daily UA Manager / Budget Autopilot`) + Create button (disabled+tooltip khi atLimit). Body: 2-col grid `<ScheduleCard/>`, empty state, error banner ("Không tải được lịch (status). Reload?").

**`ScheduleCard.tsx`** (~80 LOC) — props `{schedule, agentDisplayName, onEdit, onToggleActive}`. Title row + Active switch (PATCH inline). Meta: agent badge, frequency+time+timezone. Scope line: `workspace_code · game_name · ad_account_id`. Footer: `Last: <relative> ✓` link `/chat?session=<inbox_session_id>` nếu có; "Chưa chạy lần nào" nếu null. Next + ⋯ menu Edit. `opacity-0.7` khi `!active`.

**`ScheduleFormFields.tsx`** (~110 LOC) — controlled, props `{value, onChange}`. Fields: name (Input), description (Textarea), Active switch, frequency (Select daily/weekly), run_time (`<input type="time">`), timezone (Input default `Asia/Ho_Chi_Minh`). Inline validation errors per field.

**`ScheduleWizardModal.tsx`** (~150 LOC) — `/schedules` Create. Step 1: agent radio (2 schedulable filtered) + workspace display read-only (`useKeys().keys.activeWorkspace`) + reuse `<GameChip/>` + `<AdAccountChip/>` từ ScopeChipPopovers (chia sẻ `useAgentScope` state — đồng bộ ý). Disable Next khi chưa pick `ad_account_id`. Step 2: `<ScheduleFormFields/>` + Submit gọi `createScheduleRequest`. Defensive guard atLimit trước submit.

**`ScheduleEditModal.tsx`** (~120 LOC) — props `{schedule, onClose}`. Header: chip read-only `Agent · Scope` (locked, không cho đổi sau khi tạo). Body: `<ScheduleFormFields/>` prefilled. Footer: trái "Trash2 Xoá schedule" → confirm → `deleteScheduleRequest`. Phải Cancel + Save (PATCH partial — diff dirty fields).

**`ScheduleModal.tsx`** (sửa, ~70 LOC sau refactor) — body switch sang `<ScheduleFormFields/>`. `handleSubmit` gọi `createScheduleRequest({agent_id: initialAgentId, ..., scope: scopeFromUseAgentScope})`. Bỏ `disabled={!enabled}`.

## Data flow

**Read (list):**

```
SchedulesPage mount → useScheduleList()
  → fetch GET /api/v2/agent/schedules (no agent_id filter — all of user)
  → 200: items mapped + source=remote
  → 404: items=[] + error="Endpoint chưa sẵn sàng"
  → other: error surfaced, items=[]
SchedulesPage render filtered by agentFilter (client-side)
Reload → version bump → re-fetch
```

**Create (Wizard):**

```
[Create] → ScheduleWizardModal opens
  Step 1: agent_id + ad_account_id → Next enabled
  Step 2: form valid → Submit
    → createScheduleRequest({
        agent_id, name, description, active,
        frequency, run_time, timezone,
        scope: { workspace_code (keys), ad_account_id, game_name, campaign_ids: [], metric_window: { preset: "yesterday", timezone } }
      })
    → 201: onClose() + reload list
    → 422: inline error theo loc[]
    → 403: top banner "Workspace/AdAccount ngoài quyền"
    → 5xx: toast generic
```

**Create (Quick từ AgentCard):** y hệt nhưng `agent_id = initialAgentId` prop, scope từ `useAgentScope()`, không có Step 1.

**Edit:**

```
ScheduleCard ⋯ → onEdit(id) → SchedulesPage setEditScheduleId
  → ScheduleEditModal mở prefilled
  → Save: patchScheduleRequest(id, dirtyFields) → 200: close + reload
       → 404: toast "Schedule không tồn tại hoặc không thuộc bạn" + reload
  → Footer Delete: confirm → deleteScheduleRequest → 204: close + reload
```

**Toggle Active inline:** optimistic UI → PATCH `{active: nextActive}` → fail → revert + toast.

**Last-run link:** `<Link href={`/chat?session=${encodeURIComponent(inbox_session_id)}`}>` khi có `inbox_session_id`, plain text "Chưa chạy lần nào" khi null. (Match canonical pattern ở `ChatGlobalShell.goToChat`.)

**Auto-session indicator (ChatSidebar):**

```
useAutoSessionFlags() {
  // depends on useScheduleList()
  autoSessionIds = new Set(schedules.map(s => s.inbox_session_id).filter(Boolean))
  seenIds = JSON.parse(localStorage["globalChat.seenAutoSessions"]).ids
  unreadAutoIds = autoSessionIds \ seenIds
  markRead(id): push to seenIds, persist (cap 200, LRU drop oldest)
}

SessionListItem render:
  showDot = unreadAutoIds.has(id)
  showClock = !showDot && autoSessionIds.has(id)
  click → markRead(id) + onSelect(id)
```

## Error handling & edge cases

**BE error mapping:**

| Status | Where | Mapping |
|---|---|---|
| 422 | Wizard / Edit submit | Parse `detail[*].loc + msg`, inline error per field. Fallback toast. |
| 403 | Wizard / Quick submit | Top banner "Workspace/Ad account ngoài quyền của bạn". |
| 404 | List / PATCH / DELETE | List: items=[] + banner. PATCH/DELETE: toast "Schedule không tồn tại hoặc không còn thuộc bạn" + reload. |
| 5xx | Tất cả | Toast generic "Lỗi server, thử lại sau". List có Reload. |
| Network | Tất cả | AbortError silent. Còn lại toast "Lỗi mạng". |

**Client-side validation:**

- `name`: trim, length 1-120. Empty → inline error.
- `run_time`: `<input type="time">` đảm bảo `HH:mm`. Defensive regex trước submit.
- `timezone`: bắt buộc IANA name (chứa `/` hoặc `["UTC"]`). Reject offset `+07:00`-style với inline hint "Dùng tên IANA".
- `frequency`/`agent_id`: select chỉ render valid options.
- `scope.workspace_code`: từ keys-provider — nếu user chưa active workspace, disable Create + tooltip "Chọn workspace ở header trước".
- `scope.ad_account_id`: required cho Wizard Step 1. Disable Next nếu chưa pick.

**Beta limit (FE-only gate):**

```ts
const isAdmin = keys?.userInfo?.permission?.admin === 1;
const scheduleLimit = isAdmin ? 5 : 1;
const atLimit = items.length >= scheduleLimit;
```

| Surface | When `atLimit` |
|---|---|
| `SchedulesPage` Create button | disabled + tooltip "Beta: tối đa `<limit>` schedule (admin: 5, member: 1). Hiện tại `<count>/<limit>`." |
| `AgentCard.onSchedule` | pass `atLimit` xuống — Schedule button disabled cùng tooltip |
| `ScheduleWizardModal` Step 2 | defensive guard, banner "Đã đạt giới hạn beta" + close (không call BE) |

Edit/Delete/Toggle KHÔNG bị giới hạn — chỉ Create. Inactive vẫn count.

**Edge cases:**

1. List rỗng → "Chưa có lịch nào. Bấm Create để tạo lịch đầu tiên." + Create button.
2. Filter agent rỗng kết quả → "Không có lịch cho agent này."
3. Schedule bị xóa ở tab khác → 404 trên Save → đóng modal, reload, toast.
4. Toggle Active race → button disabled khi pending.
5. `inbox_session_id` null → "Chưa chạy lần nào", không link.
6. Agent bị bỏ schedulable=true post-creation → card render bình thường, Edit modal disable nếu agent_id không trong whitelist (defensive).
7. Timezone mismatch giữa scope và schedule → wizard gán cùng giá trị mặc định.
8. Concurrent edit (2 tab) → BE last-write-wins, FE reload sau Save → user thấy state mới.
9. Non-admin có 5 schedule cũ rồi role hạ xuống → banner "Đang vượt giới hạn — xoá bớt để tạo mới". Edit/Delete không bị lock.

**Auto-session indicator edge cases:**

- localStorage không khả dụng → unreadAutoIds rỗng, dot không hiện. Clock vẫn hiện cho auto session (theo logic `!showDot && autoSessionIds.has(id)`).
- Schedule bị xóa nhưng session cũ còn → `inbox_session_id` mất khỏi schedules list → session không còn flag auto. OK.
- Cap localStorage 200 ids → drop oldest (LRU). Đủ cho beta theo phép tính 5 schedule × ~40 runs.

## Testing

**Vitest unit tests (mirror existing pattern, fetch mocked qua `vi.fn()`):**

| File | Cases |
|---|---|
| `use-schedule-list.test.ts` | 200 → mapped+remote; 404 → empty+error; 500 → error; AbortError silent; reload bumps version |
| `schedule-mutations.test.ts` | POST 201; PATCH 200 partial; DELETE 204; 422 throws với detail; 403 throws; 404 throws |
| `schedule-serializer.test.ts` | `toBackend` zero-pad run_time; reject offset `+07:00`; `fromBackend` parse ISO; `formatRelative` |
| `use-auto-session-flags.test.ts` | localStorage trống → all unread; markRead persists; cap 200 LRU; SSR safe; `inbox_session_id` null → không flag |
| `use-schedule-limit.test.ts` | admin=1 → limit=5; member → limit=1; atLimit khi count>=limit; recompute khi role thay đổi |
| `ScheduleFormFields.test.tsx` | name empty inline; run_time strict; timezone offset rejected; controlled component |
| `ScheduleWizardModal.test.tsx` | Step1 Next disabled; Step2 Submit shape đúng; 422 inline map; atLimit guard |

**Out of scope (defer):** E2E browser, snapshot, full ScheduleEditModal coverage (chỉ happy PATCH).

**Non-test verification (manual ở browser sau implement):**

1. Create 1 schedule → card render đúng → toggle active inline.
2. Mở /chat session từ Last run link.
3. Reload trang verify localStorage seen-set hoạt động (sidebar dot biến mất sau khi click vào auto session).
4. Verify Create button disabled khi đạt limit (member account: tạo 1 → button disable).
5. `npm run typecheck` + `npm run lint` pass.

## Open dependencies

- **BE follow-up (Linear UA-platforms):** add server-side enforcement cho beta limit. Tracking issue cần tạo sau khi merge.
- **Indicator localStorage không sync cross-device** — chấp nhận cho beta. Sau beta cân nhắc BE-driven `unread` flag trên chat session API.

## Out-of-band notes

- Endpoint path là `/api/v2/agent/schedules` (singular `agent/`), không phải `/agents/schedules` — easy to mistype vì page sit dưới `/agents/`. Đã ghi vào memory `project_schedule_api_contract.md`.
- Cross-user GET/PATCH/DELETE BE trả 404 (privacy mask), không phải 403.
- Agent whitelist `{daily_ua_manager, budget_autopilot}` hardcoded BE-side, không phải FE.
