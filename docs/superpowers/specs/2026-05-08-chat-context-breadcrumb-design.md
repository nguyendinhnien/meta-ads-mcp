# Chat Context Breadcrumb — Design

**Status:** Approved 2026-05-08
**Scope:** `/chat` route only

## Context

Sidebar đầu trang `/chat` đang chứa 2 dropdown lớn:

1. **`TeamSwitcher`** — workspace switcher (card 56px chiều cao, ZPS logo + 2 dòng text)
2. **`AccountSelector`** — ad account combobox (button 36px, platform icon + name)

Trong context chat (user trò chuyện với AI về UA campaign), việc switch workspace/account giữa cuộc hội thoại rất hiếm xảy ra — workspace + ad account thường được set trước khi vào `/chat`. Nhưng 2 dropdown này vẫn chiếm ~80px vertical space ở đầu sidebar, đẩy chat list xuống thấp hơn cần thiết.

**Goal:** Giảm visual footprint của 2 control này nhưng vẫn giữ khả năng switch (progressive disclosure), đồng thời thêm nhận dạng env (`qc` / `prod` / `dev`) để user luôn biết mình đang ở đâu.

## Decision summary

| Câu hỏi | Quyết định |
|---|---|
| Hướng xử lý | **Lai — click-to-expand**: default render badge nhỏ, click mới mở dropdown |
| Cấu trúc collapsed | **Breadcrumb-style** `workspace / account` với separator |
| Position + density | **Sidebar header text-only minimal** (Option B mockup) |
| Bên phải breadcrumb | **Env chip** (`qc` / `prod` / `dev` / `local`) — read-only |
| Long names | **Hard max-width 120px per segment** + ellipsis + tooltip |

## Component design

### New: `ChatContextBreadcrumb`

**File:** `src/features/global-chat/shell/ChatContextBreadcrumb.tsx`

**Layout:**
```
[workspace-segment]  /  [platform-icon][account-segment]            [env-chip]
   click → DropdownMenu        click → Popover + Command list      read-only
```

**Sub-elements:**

1. **Workspace segment**
   - Trigger: `<button>` với class `max-w-[120px] truncate text-xs text-muted-foreground hover:bg-sidebar-accent rounded px-1.5 py-0.5`
   - Tooltip: full workspace name (Radix Tooltip)
   - On click: opens `DropdownMenu` containing workspace list (sort by name, filter `isActive`)
   - Data: `useApiWorkspace` + `useKeys` (giống `TeamSwitcher` hiện tại)
   - On select: navigate qua `pathname?workspaceCode=...` (giống logic hiện tại)

2. **Separator**: `<span className="opacity-30 select-none">/</span>`

3. **Account segment**
   - Trigger: same button class as workspace + small platform icon (Facebook/Google) bên trái
   - Tooltip: full account name
   - On click: opens `Popover` containing `Command` list **không có search input** (giữ nhất quán với `AccountSelector` hiện tại — search đã bị comment-out)
   - Data: `keys.workspace.manageAdAccounts` filter theo `keys.adAccounts` (giống `AccountSelector` hiện tại)
   - On select: navigate qua `${pathname}?workspaceCode=...&adAccountId=...`

4. **Env chip**
   - `<span>` rounded-full border px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wider
   - Content: `process.env.NEXT_PUBLIC_ENVIRONMENT` (rút gọn: `local`, `dev`, `qc`, `production` → `prod`)
   - Color rules:
     - `production` → `border-primary/30 bg-primary/10 text-primary`
     - khác → `border-muted-foreground/30 bg-muted text-muted-foreground`
   - Tooltip on hover: full env name
   - No interaction (chỉ visual indicator)

**States:**

- **Loading** — `keys.workspace` chưa có → workspace segment hiển thị `"Loading…"` (italic muted), account segment ẩn
- **No account** — `keys.workspace` có nhưng chưa chọn account → account segment hiển thị `"Select account…"` (italic muted)
- **Empty workspace list** — fetch trả 0 workspaces → toast error + redirect (giữ nguyên behavior từ `TeamSwitcher`)

### Modified: `ChatSidebar.tsx`

**Path:** `src/features/global-chat/shell/ChatSidebar.tsx`

**Changes:**
- Remove imports: `TeamSwitcher`, `AccountSelector`
- Add import: `ChatContextBreadcrumb`
- Replace lines 41-44:
  ```tsx
  <SidebarHeader>
    <TeamSwitcher />
    <AccountSelector />
  </SidebarHeader>
  ```
  với:
  ```tsx
  <SidebarHeader>
    <ChatContextBreadcrumb />
  </SidebarHeader>
  ```

### Untouched

- `src/components/team-switcher.tsx` — vẫn dùng ở app sidebar khác (`AppSidebar`, `AppSidebarUser`)
- `src/components/custom/account-selector.tsx` — vẫn dùng ở app sidebar khác

## Behavior

**Click flow:**

1. User click workspace text → DropdownMenu mở ra (anchor: workspace segment)
2. User chọn workspace khác → page reload với `?workspaceCode=...` (cùng pathname `/chat`)
3. User click account text → Popover mở ra (anchor: account segment)
4. User chọn account khác → page reload với `?workspaceCode=...&adAccountId=...`

**Hover affordance:** segment có `hover:bg-sidebar-accent` (subtle bg highlight) + tooltip xuất hiện sau ~500ms hiển thị full name.

**Keyboard:** trigger là `<button>`, focus + Enter/Space mở dropdown — Radix Dropdown/Popover xử lý sẵn keyboard nav.

## Edge cases

| Case | Behavior |
|---|---|
| Workspace name 50+ ký tự | Ellipsis tại 120px width; tooltip hover hiện full |
| Account name 50+ ký tự | Same treatment |
| `NEXT_PUBLIC_ENVIRONMENT` không set | Hide env chip |
| User chưa login | `ChatSidebar` không render (route guarded), edge case không xảy ra |
| Mobile | Breadcrumb wrap không đẹp ở narrow widths — accept (chat sidebar không tối ưu cho mobile hiện tại) |

## Files affected

| Action | Path |
|---|---|
| New | `src/features/global-chat/shell/ChatContextBreadcrumb.tsx` (~150 LOC) |
| Modified | `src/features/global-chat/shell/ChatSidebar.tsx` (3 lines: imports + body) |

**Estimated LOC:** ~150 new + ~3 modified.

## Out of scope

- Refactor `TeamSwitcher` / `AccountSelector` thành reusable trigger primitives (separate cleanup)
- Áp dụng cho app sidebar khác (chỉ `/chat` lần này)
- Persist last-used workspace/account (đã tồn tại qua URL param)
- Mobile optimization

## Verification

1. **Dev server:** `npx env-cmd -f .env.np.local next dev --turbopack -p 3000`
2. **Manual test trên `/chat`:**
   - Sidebar header gọn ~24px (1 dòng) — confirm bằng so sánh trước/sau
   - Click workspace text → workspace dropdown mở, list đầy đủ
   - Switch workspace → page reload với workspaceCode mới
   - Click account text → popover account mở, list đầy đủ
   - Switch account → page reload với adAccountId mới
   - Hover từng segment → tooltip xuất hiện với full name
   - Long name (40+ chars) → ellipsis hiển thị đúng, không broken layout
   - Env chip: hiển thị `qc` (background xám), production env hiển thị `prod` (primary tint)
3. **Regression:**
   - App sidebar khác (`/fb`, `/profile`, `/admin`) vẫn giữ `TeamSwitcher` + `AccountSelector` nguyên bản
4. **TypeScript:** `npx tsc --noEmit` sạch
