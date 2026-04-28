# Sprint 4 W8-W9 — FE PRD-12 Admin Approve UI · Stage 0 Plan

**Status:** STAGE 0 — PLAN-FIRST GATE (awaiting BA review)
**Date:** 2026-04-28
**Owner:** FE coding agent (Claude / Opus 4.7)
**BA:** em (session 2026-04-27 dispatch)
**Repo:** `p25002_the_creator` (Next.js 15 App Router) ✅ mounted
**Branch (proposed):** `feat/sprint-4-w8w9-fe-admin-approve-ui` (off `feature/agent-20260428` HEAD `147da3c2`)

---

## 0. TL;DR for BA review

1. **Major scope-cut recommendation (Q5 override request):** Ship **principles only** this dispatch; defer `apps` + `metrics` admin to Sprint 5 separate dispatch. Reason — principles alone projects to ~1360 prod LOC (above the 1200 hard cap before ×1.5 STOP), and is the *only* track that unblocks Sprint 5 Seed Week. Apps + metrics are simple CRUD with no approval workflow → deferral cost is low.
2. **5 critical F-findings** (§5 below) need BA decisions before Stage 1 — most importantly: existing `admin/apps/` namespace collision, missing Vietnamese label source, missing PRD-12 §5.5.1 design tokens, missing wireframe file, no `pending_approver_name` denormalization in BE response.
3. **Pre-state §3 corrections:** ❌ dispatch §3 says `admin/apps/` "needs scaffold" — already exists for a different domain (Facebook ad apps). ❌ Dispatch §2 references `p25003_the_creator_api_document_bruno` for admin endpoints — admin v2 endpoints actually live in `p25003_the_creator_api/docs/bruno-admin-v2/`. ❌ The wireframe HTML file at the path given in dispatch §2 does not exist anywhere on this machine.
4. **Pattern fit-up:** propose folder layout aligned with the established admin convention (`src/app/(private)/admin/{feature}/page.tsx` thin wrapper + `src/components/layout/pages/{feature}/home.tsx`) instead of the dispatch §4.1 placement under `src/app/.../admin/components/`. Same authority, less drift.

---

## 1. Q1–Q10 BA decision answers

| Q | Topic | Verified answer |
|---|---|---|
| **Q1** | PHP BE endpoint contract | ✅ Inventoried at `p25003_the_creator_api/docs/bruno-admin-v2/admin-v2/`. **9 principles endpoints + 5 apps + 5 metrics.** Full table §3 below. **F-finding #4:** dispatch §2 reference path (`p25003_the_creator_api_document_bruno`) is wrong — that collection has only old user/limits/queue endpoints, no admin-v2. We use the BE-source path. |
| **Q2** | Same-user constraint layer | ✅ Defense-in-depth. Client-side: disable Submit button when no edit changes detected; disable Approve/Reject/Request-Changes buttons in review page when `current_user.userCode === principle.updated_by` with tooltip "Cannot approve own edit per 2-person gate" (verbatim PRD-12 §5.5 line 333 if available, else English placeholder pending Vietnamese). Server-side: BE `RequireDifferentUser` middleware + DB CHECK constraint already enforce. |
| **Q3** | `current_user` source | ✅ `useKeys()` from `src/providers/keys-provider.tsx`. Returns `keys.userInfo: UserConfig` with `userCode`, `username`, `fullName`, `permission.admin`, `workspaces[]` (each `{workspaceCode, role}`). The `role` field on the governance workspace is what determines `approverL1`/`approverL2` per ADR-040. **No standalone `useUser(userId)` lookup hook exists** — see F-finding #5 for `pending_approver_name` resolution. |
| **Q4** | RHF + zod validation | ✅ Installed: `react-hook-form ^7.54.2`, `@hookform/resolvers ^3.10.0`, `zod ^3.24.2`. Wrapper primitives at `src/components/ui/form.tsx` (Form, FormField, FormItem, FormLabel, FormControl, FormMessage). Reference pattern: `src/components/layout/pages/users/create-update.tsx`. |
| **Q5** | Apps + Metrics scope | **Override request → DEFER.** Recommend principles only this dispatch; apps + metrics in a follow-up dispatch (still Sprint 5 if scheduled urgently, otherwise Sprint 5 W11). Rationale: §6 LOC pre-estimate. Sprint 5 Seed Week unblocker is **principles only** (UA Lead A submit + Lead B approve). Apps + metrics LTV/definition catalogs are not on Seed Week critical path. |
| **Q6** | Diff library | ✅ Confirmed: NO library install. Custom `DiffSideBySide.tsx` two-column block render per dispatch + PRD-12 §5.5 line 332 "no inline diff per Simpl#4". |
| **Q7** | Vietnamese strings | **F-finding #2 — BLOCKER for verbatim compliance.** PRD-12 §5.5 exact Vietnamese button/label text NOT FOUND in any accessible repo (BE source-of-truth doc is English; wireframe file absent; no FE PRD-12 doc in this repo). Three options for BA: **(a)** BA paste the Vietnamese label table inline in BA review reply, we hardcode verbatim (preferred); **(b)** ship with English placeholders + `// TODO(i18n)` comments, BA edits in MR review; **(c)** I draft Vietnamese based on dispatch §1 / §4.1 wording (e.g. "Gửi để duyệt", "Phê duyệt", "Từ chối", "Yêu cầu chỉnh sửa", "Chờ duyệt cấp 2 từ {người duyệt}") — risks Rule #2 no-hallucination drift. **Need BA pick.** |
| **Q8** | `pending_approver_id` display | **F-finding #5.** BE returns UUID only, no `pending_approver_name`. No user-lookup admin endpoint surfaced in Bruno admin-v2. Three options: **(a)** BE adds `pending_approver_name` to principle response (out of FE scope, blocks dispatch); **(b)** FE displays placeholder badge "Chờ duyệt cấp 2" without name v1 (acceptable per dispatch §4.1 "yellow Pending" but loses {Lead B name}); **(c)** FE walks the workspace member list from `useKeys()` + governance workspace API (if exists) and resolves locally. **Proposed default: option (b)** — clear "Chờ duyệt cấp 2 (đang phân công)" badge; BA can request (a) follow-up. |
| **Q9** | Cypress smoke scope | ✅ 4 tests as proposed: (1) admin/principles list renders + filter, (2) Lead A submit happy path, (3) Lead B approve happy path, (4) same-user gate (Lead A blocked from approving own edit). Plus 1 vitest unit test per non-trivial component (form validation, diff render, history modal, approval hook). Full QA coverage Sprint 4 W9 D8-9. |
| **Q10** | Storybook | ✅ NOT configured (no `.storybook/`, no script). Skip per dispatch. |

---

## 2. Pre-state verification (vs dispatch §3)

| Item | Dispatch §3 | Verified | Delta |
|---|---|---|---|
| Repo mounted | ✅ | ✅ at `/Users/lap60705/zps_ws/_GitZPS/UA-booster-V1/p25002_the_creator` | none |
| Base branch | `feature/agent-20260428` | HEAD `147da3c2` | none |
| `src/app/(private)/admin/` parent | ✅ exists | ✅ — has 8 sibling routes + `layout.tsx` (admin-permission gate `userInfo.permission.admin === 1`) | none |
| `src/app/(private)/admin/principles/` | NEW — needs scaffold | ✅ confirmed absent | none |
| **`src/app/(private)/admin/apps/`** | NEW — implied (per §4.2) | ❌ **already exists** for Facebook ad-apps (resolves to `<AppsSection />` from `src/components/layout/pages/apps/home.tsx`, completely different domain) | **F-finding #1** |
| `src/app/(private)/admin/metrics/` | NEW — implied (per §4.2) | ✅ confirmed absent | none |
| dialog/card/tabs/dropdown-menu primitives | ✅ exist | ✅ all 12 primitives present incl. `form.tsx` (RHF wrapper), `select.tsx`, `table.tsx`, `textarea.tsx`, `label.tsx` | none |
| react-hook-form + @hookform/resolvers | ✅ | ✅ + `zod` | none |
| `@radix-ui/react-dropdown-menu` | ✅ | ✅ wrapped in `dropdown-menu.tsx` | none |
| PHP BE endpoint contract | "TBD verify Bruno" | ✅ inventoried — see §3 | dispatch §2 path wrong (F#4) |
| vitest + cypress | ✅ | ✅ vitest config picks up `src/**/*.test.{ts,tsx}` colocated; cypress has 14 existing E2E for chat (none for admin) | none |
| Wireframe HTML | ✅ referenced as source | ❌ **file not found anywhere on machine** | **F-finding #2 / #3** |
| Existing user-info session | "verify Q3" | ✅ `useKeys()` from KeysProvider | none |
| Toast | not specified | ✅ `sonner` v1.7.4 mounted globally in root layout | bonus |
| TanStack Query / SWR | not specified | ❌ not used; pattern is direct hook + `rand` refresh trigger | mirror existing pattern |
| Storybook | "verify Q10" | ❌ not configured | confirms dispatch decision |
| diff library | "no install per Q6" | ✅ none installed | none |
| `cn()` util | implicit | ✅ `src/lib/utils.ts` (clsx + tailwind-merge) | none |

---

## 3. PHP BE endpoint inventory (Q1)

**Source:** `p25003_the_creator_api/docs/bruno-admin-v2/admin-v2/` (NOT the document repo named in dispatch §2).

### 3.1 Principles (9 endpoints — 2-person approval)

| # | Method | Path | Body (camelCase from FE → snake_case at boundary) | Response | Role |
|---|---|---|---|---|---|
| P-01 | POST | `/admin/v2/principles` | `{principle_text, domain, caveat_inline}` | Principle obj, `approval_status: "draft"` | approverL1/L2 |
| P-02 | GET | `/admin/v2/principles?domain=X&q=Y` | Query: `domain` enum, `q` substring | Active principles, latest version per `lineage_id` | any auth |
| P-03 | GET | `/admin/v2/principles/{id}` | — | Single principle | any auth |
| P-04 | PUT | `/admin/v2/principles/{id}` | `{principle_text, domain, caveat_inline}` | `approval_status: "pending_approval"`, `pending_approver_id` set | approverL1/L2 |
| P-05 | POST | `/admin/v2/principles/{id}/approve` | `{}` | `approval_status: "approved"`, `approved_by_secondary`, `approved_at` set; `pending_approver_id` cleared | approverL2 only (must differ from `updated_by`) |
| P-06 | POST | `/admin/v2/principles/{id}/reject` | `{reason: string}` | `approval_status: "rejected"` (terminal) | approverL2 |
| P-07 | POST | `/admin/v2/principles/{id}/request-changes` | `{comment: string}` | `approval_status: "changes_requested"` | approverL2 |
| P-08 | DELETE | `/admin/v2/principles/{id}` | — | Soft archive (`status='archived'`) | approverL1/L2 |
| P-09 | GET | `/admin/v2/principles/{id}/history` | — | `{principle_id, versions: [{version_number, snapshot, changed_by, changed_at, change_reason}]}` newest-first | any auth |

**Domain enum (6 values, verified against `Domain.php` + Alembic CHECK):** `budget`, `targeting`, `creative`, `attribution`, `experimentation`, `general`.

**ApprovalStatus enum (5 values, verified against `ApprovalStatus.php`):** `draft`, `pending_approval`, `approved`, `rejected`, `changes_requested`.

**Field constraints (Alembic migration `4fde16ca7abf`):** `principle_text` ≤ 1000 chars (CHECK); `caveat_inline` ≤ 500 chars (CHECK, nullable); `domain` CHECK on enum.

### 3.2 Apps (5 endpoints, no approval) — **deferred per §0**

### 3.3 Metrics (5 endpoints, no approval) — **deferred per §0**

### 3.4 Auth header

All endpoints: `Authorization: Bearer ${jwt}` via existing `axiosInstance` interceptor (`src/lib/axios-instance.js`). Cookie name `the_creator_access_token_${NEXT_PUBLIC_ENVIRONMENT}`. Response envelope: `{result: "success"|"error"|"fail", data?, error?: {code, description}, errorMessage?}`.

---

## 4. Folder scaffold plan (principles only, this dispatch)

Aligned with existing convention `src/app/(private)/admin/{feature}/` (thin route wrappers) + `src/components/layout/pages/{feature}/` (UI), per F-finding #6.

```
src/app/(private)/admin/principles/
├── page.tsx                         # list state — wraps <PrinciplesAdminSection />
├── new/page.tsx                     # create form — wraps <PrincipleEditorPage mode="new" />
├── [id]/edit/page.tsx               # edit form — wraps <PrincipleEditorPage mode="edit" id={id} />
└── [id]/review/page.tsx             # 2nd-approver review — wraps <PrincipleReviewPage id={id} />

src/components/layout/pages/admin-principles/
├── home.tsx                         # PrinciplesAdminSection — list view container
├── header.tsx                       # toolbar: search input (debounce 300ms) + domain filter dropdown + "New principle" button
├── list.tsx                         # table render: principle_text truncated + domain badge + approval_status badge + click-row navigation
├── PrincipleListRow.tsx             # row component (used by list.tsx)
├── PrincipleEditorPage.tsx          # form container for new + edit (server-component-friendly props)
├── PrincipleEditor.tsx              # RHF form: textarea + dropdown + counters + submit
├── PrincipleReviewPage.tsx          # review container — fetches current + pending diff
├── DiffSideBySide.tsx               # 2-column block render (no inline diff)
├── HistoryTimeline.tsx              # modal/drawer timeline + JSON snapshot expand
├── SkeletonLoading.tsx              # loading states (mirrors users/SkeletonLoading.tsx)
└── strings.ts                       # Vietnamese label table (one source of truth for Q7 — easy BA review)

src/lib/hooks/
├── use-api-principle.ts             # CRUD + approve/reject/request-changes + history (mirrors use-api-user pattern)
└── use-principle-approval.ts        # convenience helpers: canApprove(principle, currentUser), canSubmit(...), formatStatusBadge(...)

src/lib/api.ts                       # ADD principle API methods (~150 LOC append)

src/lib/types/principle.ts           # NEW Principle / PrincipleHistory / ApprovalAction types + Domain/ApprovalStatus const enums
```

### 4.1 Sidebar entry

Add a "Principles" sidebar item in `src/components/app-sidebar-admin.tsx` (or wherever admin nav lives) so admin users can reach `/admin/principles`. Will verify the existing pattern in Stage 1 first step.

---

## 5. Per-page implementation outline

### 5.1 `/admin/principles` (list — State A)
- Fetch via `useApiPrinciple().getPrinciples({domain?, q?})` on mount + on `rand` refresh.
- Search input with 300ms debounce → setQ → triggers refetch.
- Domain filter dropdown (6 enum + "All").
- Table columns: `principle_text` (truncate 80 chars), `domain` (badge), `status` (active/archived badge), `approval_status` (color-coded badge: yellow=pending_approval, green=approved, red=rejected, orange=changes_requested, gray=draft).
- "Pending 2nd approval" emphasis: yellow row tint + badge per F#5 option (b) text.
- Click row → if `approval_status === 'pending_approval'` and current_user is the assigned approver → navigate to `/review`; else → `/edit`.
- "New principle" button → `/new`.
- Empty state copy: from `strings.ts`.
- A11y: `<table role="table">`, `aria-rowcount`, search input `aria-label`, focus visible on rows.

### 5.2 `/admin/principles/new` and `/[id]/edit` (form — State B)
- Same component `PrincipleEditor.tsx` parameterized by `mode` + `initial`.
- Zod schema:
  ```ts
  z.object({
    principle_text: z.string().min(1).max(1000),
    domain: z.enum(['budget','targeting','creative','attribution','experimentation','general']),
    caveat_inline: z.string().max(500).optional(),
  })
  ```
- Live char counters on `principle_text` + `caveat_inline`.
- Domain `<Select>` from primitive.
- Submit:
  - `mode === 'new'` → `POST /principles` with `approval_status: 'draft'` returned, then optionally `PUT /{id}` to immediately submit-for-approval (BA confirm semantics in review — current BE design: PUT triggers submit; POST creates draft).
  - `mode === 'edit'` → `PUT /principles/{id}` triggers `pending_approval` state.
- Form lock: if `approval_status === 'pending_approval'` → form disabled with banner "Đang chờ duyệt — không chỉnh sửa được trong khi chờ".
- Same-user guard (Q2) is N/A on edit form (you can edit your own draft) — only relevant on review page.
- Error handling: 4xx with envelope `error.description` → `toast.error(description)`; 2xx with `result !== 'success'` → toast.error.
- A11y: `aria-invalid` on RHF errors, `aria-describedby` for FormMessage, label association via `<FormLabel>`.

### 5.3 `/admin/principles/[id]/review` (diff + actions — State C)
- Fetch current principle + history (`P-09`); pending changes are derived from diffing the latest history snapshot vs. current row (history newest-first, so `versions[0]` = current, `versions[1]` = previous).
  - **Open question for BA Stage 1 review:** alternative path — does BE response on `P-03` include the previous version inline? If not, FE merges `P-03` + `P-09` results client-side. **Acceptable per dispatch §4.1** which derives diff from history.
- `DiffSideBySide`: render (left) previous snapshot | (right) current pending. Highlight changed fields with `bg-success/10` (token-mapped — see F#3 mitigation).
- Action buttons (footer):
  - **Phê duyệt** (Approve) → `POST /approve` with empty body. Disabled if `current_user.userCode === principle.updated_by` (tooltip: "Không thể duyệt thay đổi của chính mình theo cổng 2 người").
  - **Yêu cầu chỉnh sửa** (Request changes) → opens dialog with required textarea → `POST /request-changes {comment}`.
  - **Từ chối** (Reject) → confirm dialog with required textarea → `POST /reject {reason}`.
- After any action: toast.success + `router.push('/admin/principles')`.
- "Xem lịch sử" (View history) link → opens `<HistoryTimeline>` modal.
- A11y: action buttons in `role="toolbar"`, dialog uses Radix `<Dialog>` with `aria-labelledby`, Esc dismisses.

### 5.4 `<HistoryTimeline>` modal
- List rows newest-first: `version_number` + formatted `changed_at` + `changed_by` (UUID — placeholder; same F#5 limitation) + optional `change_reason`.
- Click row expands inline `<pre>` block with `JSON.stringify(snapshot, null, 2)` — monospace, scroll-y.
- No inline diff per Simpl#4.

---

## 6. LOC pre-estimate (Rule #5 Option A — FE second data point)

### 6.1 Principles only (recommended scope)

| File | Pred prod LOC | Pred test LOC |
|---|---:|---:|
| `app/(private)/admin/principles/page.tsx` | 15 | — |
| `app/(private)/admin/principles/new/page.tsx` | 15 | — |
| `app/(private)/admin/principles/[id]/edit/page.tsx` | 15 | — |
| `app/(private)/admin/principles/[id]/review/page.tsx` | 15 | — |
| `components/layout/pages/admin-principles/home.tsx` | 80 | 60 |
| `.../header.tsx` | 60 | 40 |
| `.../list.tsx` | 100 | 80 |
| `.../PrincipleListRow.tsx` | 60 | 50 |
| `.../PrincipleEditor.tsx` | 160 | 150 |
| `.../PrincipleEditorPage.tsx` | 50 | — |
| `.../PrincipleReviewPage.tsx` | 130 | 120 |
| `.../DiffSideBySide.tsx` | 90 | 70 |
| `.../HistoryTimeline.tsx` | 100 | 70 |
| `.../SkeletonLoading.tsx` | 30 | — |
| `.../strings.ts` | 60 | — |
| `lib/hooks/use-api-principle.ts` | 220 | 100 |
| `lib/hooks/use-principle-approval.ts` | 60 | 60 |
| `lib/api.ts` (additions) | 150 | — |
| `lib/types/principle.ts` | 50 | — |
| Sidebar nav entry | 10 | — |
| Cypress E2E (4 tests) | — | 200 |
| **Total** | **~1470** | **~1000** |

**vs dispatch §5 caps:**
- Net-new prod cap 1200 hard → **1470 trips it by 22%**.
- ×1.5 STOP threshold = 1800 → **clear**, but mid-implement vigilance required.
- Mid-implement scope-cuts available if running over: (a) defer `HistoryTimeline` (read-only feature, low Seed Week criticality); (b) defer "Yêu cầu chỉnh sửa" 3rd action (PRD-12 §5.2 lists it but Seed Week happy path is approve/reject only); (c) merge `PrincipleEditorPage` + `PrincipleEditor` into one file.

### 6.2 If apps + metrics also in scope (NOT recommended)

Add ~470 LOC apps + ~470 LOC metrics → ~2410 prod total → **above STOP threshold 1800** → forced 3-option analysis at start. Why this dispatch is recommending §0 deferral.

---

## 7. Test plan parametrize matrix

8 components × 5 axes (form validation / approve workflow / search-filter / history / a11y):

| Component | form-val | approve-flow | search-filter | history | a11y |
|---|:-:|:-:|:-:|:-:|:-:|
| `home.tsx` | — | — | ✅ | — | ✅ |
| `header.tsx` | — | — | ✅ | — | ✅ |
| `list.tsx` | — | — | ✅ | — | ✅ |
| `PrincipleListRow.tsx` | — | ✅ (badge) | — | — | ✅ |
| `PrincipleEditor.tsx` | ✅ | ✅ (lock) | — | — | ✅ |
| `PrincipleReviewPage.tsx` | — | ✅ | — | ✅ | ✅ |
| `DiffSideBySide.tsx` | — | — | — | — | ✅ |
| `HistoryTimeline.tsx` | — | — | — | ✅ | ✅ |

vitest unit tests focus on: zod schema rejection of >1000/>500 char overrun, debounce trigger, badge color mapping per status, `canApprove` same-user guard, JSON snapshot render, ARIA attributes presence.

Cypress E2E (4 smokes per Q9):
1. `cy/admin_principles_list.cy.ts` — login as approverL1, list renders, filter by domain, search by substring.
2. `cy/admin_principles_submit.cy.ts` — Lead A creates principle → submits → status flips to pending_approval, badge visible.
3. `cy/admin_principles_approve.cy.ts` — Lead B opens review, side-by-side renders, approves → toast + redirect.
4. `cy/admin_principles_same_user.cy.ts` — Lead A tries to approve own pending edit → button disabled + tooltip.

---

## 8. F-findings — BA decisions needed

| # | Severity | Finding | BA decision |
|---|---|---|---|
| **F-1** | CRITICAL | `src/app/(private)/admin/apps/` already exists (FB ad apps domain). PRD-12 `apps` is LTV catalog — different. Reusing the route would clobber existing feature. | Moot if §0 deferral accepted. If apps in scope: pick namespace (`app-catalog/`, `prd12-apps/`, `apps-ltv/`)? |
| **F-2** | CRITICAL | Wireframe `UA Agent — Sprint agent-20260428 · Wireframes-v1.html` not found anywhere on machine; no PRD-12 doc in this FE repo (only BE-side `feature-prd12-admin-crud.md` which is implementation-focused, no Vietnamese labels). | Q7 pick: (a) BA paste label table, (b) ship English placeholders + i18n TODO, (c) FE infers (risk Rule #2). **Default proposal: (a).** |
| **F-3** | CRITICAL | PRD-12 §5.5.1 design tokens (CSS var names + values) not found in any accessible doc. Dispatch §8 hard-constraint #2 says verbatim. | (a) BA pastes token table, OR (b) FE maps to existing Tailwind semantic colors (`bg-success/10`, `border-warning`, etc.) + BA reviews mapping in Stage 2. **Default proposal: (b)** if (a) unavailable. |
| **F-4** | LOW | Bruno collection at `p25003_the_creator_api_document_bruno/` (the path in dispatch §2) does NOT contain admin-v2 endpoints. Real endpoints are at `p25003_the_creator_api/docs/bruno-admin-v2/`. | Acknowledge, source from BE repo. No blocker. |
| **F-5** | MEDIUM | BE returns `pending_approver_id: UUID` only. No `pending_approver_name` denormalization, no surfaced user-lookup admin endpoint. Dispatch §4.1 + Q8 want "{Lead B name}" badge. | Q8 pick: (a) BE adds denormalization (out of FE scope, blocks dispatch), (b) FE shows "Chờ duyệt cấp 2 (đang phân công)" without name v1, (c) FE walks workspace member API. **Default proposal: (b)**, BE follow-up tracked separately. |
| **F-6** | LOW | Dispatch §4.1 places components under `src/app/(private)/admin/components/` — drifts from established `src/components/layout/pages/{feature}/` convention used by users/games/workspaces/apps admin. | Default proposal: mirror existing convention (per CLAUDE.md §3). BA may override. |

---

## 9. Hard constraints compliance check (dispatch §8)

| # | Constraint | Plan honors? |
|---|---|:-:|
| 1 | No-publish — only via PHP BE | ✅ all writes via `axiosInstance` |
| 2 | No-hallucination — verbatim PRD-12 §5.5 spec | **⚠️ pending F-2/F-3 BA decisions**; field constraints already verbatim (1000/500/6/5) |
| 3 | Auditability — BE log on every action | ✅ FE makes API calls, BE logs |
| 4 | Knowledge-reuse — Radix primitives, RHF+zod, sonner, axiosInstance, useKeys | ✅ no duplicates |
| 5 | PRD-first boundary | ✅ deltas surfaced as F-findings, not silent overrides |
| 6 | ADR-040 compliance — approval state PERSISTED, FE consumes | ✅ no client-side state machine; consume `approval_status` from response |
| 7 | Rule #11 N/A | ✅ |
| 8 | Rule #12 — pre-state declared | ✅ §2 with deltas |

---

## 10. Stage 1 implementation sequence (preview, post-BA approval)

(For BA awareness only — actual TDD-task plan written *after* Stage 0 approval.)

**Phase 1 — Foundation (commit 1, ~150 LOC + types):**
1. `lib/types/principle.ts` — types + const enums
2. `lib/api.ts` — append 9 principle API methods
3. `lib/hooks/use-api-principle.ts` — CRUD + approval + history wrappers
4. `lib/hooks/use-principle-approval.ts` — guard helpers
5. vitest unit tests for hooks (mocked axios)

**Phase 2 — List + Editor (commit 2, ~600 LOC):**
6. `strings.ts` (Vietnamese labels)
7. `app/(private)/admin/principles/page.tsx` + `home.tsx` + `header.tsx` + `list.tsx` + `PrincipleListRow.tsx` + `SkeletonLoading.tsx`
8. `app/(private)/admin/principles/new/page.tsx` + `[id]/edit/page.tsx` + `PrincipleEditorPage.tsx` + `PrincipleEditor.tsx`
9. Sidebar nav entry
10. vitest unit tests + 1 cypress smoke (list)

**Phase 3 — Review + History (commit 3, ~400 LOC):**
11. `app/(private)/admin/principles/[id]/review/page.tsx` + `PrincipleReviewPage.tsx`
12. `DiffSideBySide.tsx`
13. `HistoryTimeline.tsx`
14. vitest + 3 remaining cypress smokes (submit / approve / same-user)

**STOP gates between phases for self-review (LOC counter, AC mapping).**

---

## 11. AC-KF coverage (this dispatch, principles only)

| AC | Covered |
|---|:-:|
| AC-KF-1 admin CRUD principles | ✅ |
| AC-KF-2 admin CRUD apps | ❌ deferred |
| AC-KF-3 admin CRUD metrics | ❌ deferred |
| AC-KF-4 2-person approve principles | ✅ |
| AC-KF-5 same-user constraint | ✅ |
| AC-KF-6 diff side-by-side | ✅ |
| AC-KF-7 history timeline | ✅ |
| AC-KF-8 search + filter | ✅ |
| AC-KF-9 form validation | ✅ |
| AC-KF-10 Slack notify ≤30s | ➖ BE-only |
| AC-KF-11 ARIA + keyboard | ✅ |

**If §0 deferral rejected:** AC-KF-2 + AC-KF-3 added → forced LOC scope-cut elsewhere; will write a fresh estimate.

---

## 12. Open requests for BA review

1. **Q5 / §0 — accept apps + metrics deferral?** (recommended)
2. **F-2 / Q7 — Vietnamese labels:** which option?
3. **F-3 — design tokens:** which option?
4. **F-5 / Q8 — pending_approver_name:** confirm option (b)?
5. **F-1 — apps namespace:** moot if §0 accepted; otherwise pick name.
6. **F-6 — components folder convention:** confirm mirror-existing OK?
7. **Stage 1.5 — POST /new + immediate PUT semantics:** verify BE workflow — does POST alone create draft, or auto-submit? (Bruno docs imply POST creates `draft` and PUT triggers `pending_approval`.) FE should default to POST→PUT chain with single "Submit" button (no separate "Save draft" v1).

**STOP — awaiting BA review + override before Stage 1.**
