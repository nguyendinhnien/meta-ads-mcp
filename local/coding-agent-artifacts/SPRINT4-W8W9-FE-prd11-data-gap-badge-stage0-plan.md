# Sprint 4 W8-W9 — FE PRD-11 Data Gap Badge Component · Stage 0 Plan

**Status:** STAGE 0 — PLAN-FIRST GATE (awaiting BA review)
**Date:** 2026-04-28
**Owner:** FE coding agent (Claude / Opus 4.7)
**BA:** em (session 2026-04-27 dispatch)
**Repo:** `p25002_the_creator` (Next.js 15, mounted ✅)
**Branch (proposed):** `feat/sprint-4-w8w9-fe-data-gap-badge` off `feature/agent-20260428` HEAD `5e203479` (post-PRD-12-merge)

---

## 0. TL;DR for BA review

> **UPDATE 2026-04-28:** User pointed me to the wireframe file. Section rewritten with verified findings.

1. **Wireframe HTML LOCATED** at `/Users/lap60705/zps_ws/projects/zps-ua-platforms-v1.1/3_tech-docs/claude-design-output/Wireframes-v1.html` (NOT in any sibling under `_GitZPS` — different workspace tree; dispatch §2 path string was an internal label, not absolute). The HTML title confirms scope: **"Wireframes — Clarification · Data Gap · Admin Approve"** — same wireframe set covers PRD-09 + PRD-11 + PRD-12. Same source we needed for the prior PRD-12 dispatch was here all along.
2. **Visual layout is JS-rendered.** The HTML body is `<div id="root"></div>` — the actual wireframe JSX is loaded from 5 external babel scripts referenced by opaque content-hash IDs (`336928a6-...`, `2c220ac7-...`, `6f1a4b1e-...`, `f773be48-...`, `b50ff08a-...`) that are **NOT colocated** in the folder. So pixel-level layout for "Gap-Badge pages 1-2" is unreachable from this artifact alone. **Mitigation:** the HTML inline `<style>` block contains all PRD-11 §5.4.2 design tokens in CSS-var form — that's the high-value extraction.
3. **Design tokens RECOVERED, verbatim, from wireframe HTML inline `<style>`:**
   ```
   --border-warning: oklch(0.75 0.15 75);   --bg-warning: oklch(0.97 0.05 80);   --fg-warning: oklch(0.45 0.15 70);
   --border-danger:  oklch(0.68 0.20 28);   --bg-danger:  oklch(0.97 0.05 28);   --fg-danger:  oklch(0.50 0.22 28);
   --border-neutral: oklch(0.85 0 0);       --bg-neutral: oklch(0.97 0 0);        --fg-neutral: oklch(0.45 0 0);
   --border-success: oklch(0.72 0.15 150);  --bg-success: oklch(0.96 0.05 150);  --fg-success: oklch(0.42 0.15 150);
   /* + --zps-orange: oklch(0.68 0.17 42); --zps-orange-fg / --zps-orange-bg */
   ```
4. **🔴 NEW F-1 (replaces old F-1/F-2):** The wireframe author's CSS comment says *"All tokens are real CSS vars so FE can grep names 1:1"* — but **none of these tokens are in `src/app/globals.css`** (re-verified, zero hits for any of `--bg-warning` / `--border-danger` / `--zps-orange` / etc.). The wireframe is **aspirational on this point**. Proposing a tiny one-time port: append ~15 LOC of token declarations to `globals.css` as part of this dispatch (treated as static data per saved-feedback memory; doesn't count against complexity cap). Future dispatches then grep names 1:1 as wireframe author intended. **Also retroactively fixes PRD-12's F-3** (admin approve UI used Tailwind fallback for the same reason).
5. **F-3 (Vietnamese labels) still needs BA paste.** Wireframe HTML is `lang="vi"` but the babel JSX where the actual classification labels live is inaccessible. Cannot derive verbatim Vietnamese from the inline HTML alone. Same BA-paste protocol as PRD-12 strings.ts — ~10 keys.
6. **Pre-state §3 verified clean** (`src/features/global-chat/preview/shared/` exists, primitives all present, StatusBadge ref exists).
7. **Q2 finding:** `DecisionEvent` type does NOT exist in FE codebase. Will create `src/lib/types/decision-event.ts` per saved domain-scoped types convention.
8. **Q8 finding:** No FE consumer exists. Confirms OUT scope. The `ClarificationRequest` in `global-chat-contract.ts:378` is PRD-09, not PRD-11.
9. **LOC budget:** predicted ~325 active prod (was 270 — increased by ~15 for globals.css token port + a margin from the more confident token-based styling). Still under cap 400; STOP 600. Mid-implement self-flag at 400 per saved-feedback discipline.
10. **Pre-flight housekeeping:** `feature/agent-20260428` working tree still has 3 uncommitted gitnexus auto-rewrites from post-PRD-12 reindex. Will branch off them as-is.

---

## 1. Q1–Q8 BA decision answers

| Q | Topic | Verified answer |
|---|---|---|
| **Q1** | `src/features/global-chat/preview/` exists? | ✅ `preview/`, `preview/shared/`, `preview/shared/widgets/`, `preview/state/`, `preview/widgets/` all present. New files will land in `preview/shared/`. |
| **Q2** | `DecisionEvent` type exists? | ❌ Does NOT exist. Grep zero hits across `src/`. Will create `src/lib/types/decision-event.ts` (NEW, ~30 LOC) per domain-scoped types convention — matches the `src/lib/types/principle.ts` precedent set in Sprint 4 W8-W9 PRD-12 dispatch. Type covers: `DataGapClassification` enum, `DecisionEvent` shape (id + timestamp + classification + missing_fields + reasoning_trace.weight_source), `WeightSource` enum. |
| **Q3** | Reuse `tooltip.tsx`? | ✅ Exists at `src/components/ui/tooltip.tsx` wrapping `@radix-ui/react-tooltip ^1.1.8`. Surface: `Tooltip`, `TooltipTrigger`, `TooltipContent`, `TooltipProvider`. Will reuse. |
| **Q4** | Modal use `dialog.tsx`? | ✅ Reuse confirmed (already proven in PRD-12 review modal). |
| **Q5** | i18n strings | Hardcode Vietnamese v1. Need BA-paste table per F-3 (no auto-derivation per Rule #2 no-hallucination + saved memory). |
| **Q6** | Storybook | Skip — `.storybook/` not configured (verified prior session). |
| **Q7** | `weight_source` display logic | Show **only** if `classification === 'degrading'` AND `weight_source === 'hardcoded'`. Hide otherwise. Implements PRD-13 §5.3 v1.4 degraded-mode signal per dispatch §4.1 File 2 spec. |
| **Q8** | Decision card integration scope | OUT scope confirmed. No existing FE consumer of `decision_event` — verified via grep. Recommend Sprint 5+ separate dispatch to wire the badge into the eventual decision-card / recommendation widget once it lands. |

---

## 2. Pre-state verification (vs dispatch §3)

| Item | Dispatch §3 | Verified | Delta |
|---|---|---|---|
| Repo mounted | ✅ | ✅ | — |
| Base branch HEAD | `feature/agent-20260428` | post-merge HEAD `5e203479` (includes PRD-12 admin approve UI MR) | — |
| `src/components/ui/badge.tsx` | ✅ | ✅ | — |
| `StatusBadge.tsx` ref | ✅ | ✅ at `src/features/budget-manage/components/shared/StatusBadge.tsx` | — |
| `src/features/global-chat/preview/` | "TBD verify" | ✅ exists with `preview/shared/`, `preview/shared/widgets/`, `preview/state/`, `preview/widgets/` | — |
| `src/components/ui/data-gap-badge.tsx` | NEW | ✅ confirmed absent | none |
| `src/features/global-chat/preview/shared/DataGapModal.tsx` | NEW | ✅ confirmed absent | none |
| `src/features/global-chat/preview/shared/use-data-gap.ts` | NEW | ✅ confirmed absent | none |
| `tooltip.tsx` | implicit | ✅ exists | — |
| `dialog.tsx` | implicit | ✅ exists | — |
| `@radix-ui/react-tooltip` + `@radix-ui/react-dialog` | implicit | ✅ both installed (^1.1.8 / ^1.1.6) | — |
| Wireframe HTML at dispatch §2 path | "source of truth" | ✅ **FOUND** at `/Users/lap60705/zps_ws/projects/zps-ua-platforms-v1.1/3_tech-docs/claude-design-output/Wireframes-v1.html` (different workspace tree; user-provided path) | **F-1 RESOLVED partial** — design tokens recovered from inline `<style>`; visual JSX unreachable (babel scripts not colocated) |
| ASCII fallback `WIREFRAMES-ui-components.md §2` | "fallback" | ❌ NOT FOUND | **F-2** moot (wireframe HTML found) |
| PRD-11 doc | "source of truth" | ❌ Not in FE repo (only BE-side likely) | **F-3** Vietnamese labels still need BA paste |
| PRD-11 §5.4.2 design tokens in `globals.css` | "verbatim" per dispatch §8 | ❌ **NONE present in `globals.css`** despite wireframe author's claim "real CSS vars FE can grep 1:1" | **NEW F-6** — propose ~15 LOC port to globals.css this dispatch |
| `DecisionEvent` type | "verify Q2" | ❌ Not in FE codebase | Plan: create new |
| `data_gap_classification` consumer | "identify Q8" | ❌ Zero hits in `src/` | Plan: out of scope, Sprint 5+ |

---

## 3. Critical F-findings

| # | Severity | Finding | BA decision |
|---|---|---|---|
| **F-1** | RESOLVED (partial) | Wireframe HTML found at `/Users/lap60705/zps_ws/projects/zps-ua-platforms-v1.1/3_tech-docs/claude-design-output/Wireframes-v1.html` (different workspace tree from where I initially searched). Title confirms scope covers PRD-09 + **PRD-11** + PRD-12. **Caveat:** body is `<div id="root"></div>` + 5 babel scripts referenced by opaque IDs that are NOT colocated → visual JSX layout unreachable. Inline `<style>` block IS readable and gives us the full §5.4.2 token table. | Acknowledge resolution. Visual layout details (sizing 80×24, position top-right, etc.) follow dispatch §4.1 spec verbatim. |
| **F-2** | MOOT | ASCII fallback `WIREFRAMES-ui-components.md §2` absent. | No-op since F-1 wireframe HTML provides the token table. |
| **F-3** | CRITICAL | PRD-11 §5.4 verbatim Vietnamese label text — wireframe HTML is `lang="vi"` but actual classification labels live in babel-rendered JSX (unreachable). Cannot derive without source. | **BA paste full label table inline** (per prior-session protocol). ~10 keys: 3 classification labels (blocking / degrading / nice_to_have — `none` renders null), modal title, modal source-cite copy, weight_source warning, missing-fields prefix, close button, "view principle source" link copy if applicable. |
| **F-4** | LOW | Dispatch §3 says "TBD verify" for `src/features/global-chat/preview/` — actually exists (Q1 ✅). | Acknowledge, no blocker. |
| **F-5** | LOW | `data_gap_classification` has no FE consumer yet — no decision-card / recommendation widget exists. Q8 already declares this OUT scope. | No action needed; Sprint 5+ wiring dispatch will pair this with the consumer. |
| **F-6** | HIGH (NEW) | Wireframe author's CSS comment promises "All tokens are real CSS vars so FE can grep names 1:1" but **none** of `--bg-warning` / `--border-danger` / `--zps-orange` / `--bg-neutral` / `--bg-success` / etc. are present in `src/app/globals.css` (re-verified). PRD-12 admin approve UI hit the same gap (logged as F-3 last session) and used a Tailwind fallback. | **Proposed:** port the 13 PRD-11/§5.4.2 tokens + 3 ZPS-orange tokens from the wireframe inline `<style>` into `src/app/globals.css` `:root {}` block as a small one-time addition (~15 LOC, treated as static-data per saved-feedback memory — no complexity-cap impact). This dispatch then references CSS vars verbatim and **future PRD dispatches grep names 1:1 as the wireframe author intended**. Retroactively closes PRD-12 F-3 once the admin approve UI updates `tokens.ts` to use CSS vars (out of scope for this dispatch but a 5-min Sprint 5 follow-up). |

---

## 4. Implementation plan

### 4.1 File scaffold

```
src/lib/types/decision-event.ts                                   NEW (~30 LOC)
  - DataGapClassification = 'blocking' | 'degrading' | 'nice_to_have' | 'none'
  - WeightSource = 'hardcoded' | 'mcp'
  - DecisionEventReasoningTrace = { weight_source?: WeightSource }
  - DecisionEvent = { id, ..., data_gap_classification, data_gap_missing_fields,
      reasoning_trace?: { weight_source?: WeightSource } }
  - Const arrays for type-safe iteration in tests/components

src/components/ui/data-gap-badge.tsx                              NEW (~110 LOC)
  - Pure presentational. No data fetching.
  - Props: { classification, missingFields, onClick?, className? }
  - Returns null when classification === 'none'
  - Tooltip on hover (Radix tooltip wrapper) — shows missing fields list + classification
  - Click → onClick (parent renders modal)
  - Keyboard: Tab focusable + Enter triggers onClick (button semantics)
  - ARIA label: "${classification} badge: ${missingFields.length} fields missing"
  - Variants table (severity → tailwind classes), borrow StatusBadge.tsx aesthetic
  - Responsive icon-only at <768px via tailwind `sm:` prefix (icon shows always; label hides at sm-)
  - Strings imported from sibling strings.ts (BA paste F-3)

src/features/global-chat/preview/shared/strings-data-gap.ts       NEW (~40 LOC)
  - VI_DATA_GAP_LABELS const object — BA-pasted verbatim per F-3
  - classificationLabel(c) helper

src/features/global-chat/preview/shared/use-data-gap.ts           NEW (~55 LOC)
  - useDataGap(decisionEvent: DecisionEvent | null) hook
  - Returns: { classification, missingFields, weightSource, isModalOpen,
      openModal, closeModal }
  - useMemo derivation; useState for modal open/close
  - Null-safe: if decisionEvent === null → classification='none', missingFields=[]

src/features/global-chat/preview/shared/DataGapModal.tsx          NEW (~130 LOC)
  - Uses dialog.tsx primitive
  - Props: { open, onOpenChange, classification, missingFields,
      caveatInline?, weightSource? }
  - Sections: header (classification + color indicator),
      body (bullet list of missing fields),
      source classification context (PRD-11 §5.4 cite),
      weight_source warning (only if classification='degrading' AND
        weight_source='hardcoded' per Q7),
      caveat reference (if caveatInline present),
      footer (close button)
  - All copy from strings-data-gap.ts
```

### 4.2 Component composition diagram

```
parent decision-card consumer (OUT SCOPE — Sprint 5+ dispatch)
  └─ useDataGap(decisionEvent) → { classification, missingFields, weightSource,
                                   isModalOpen, openModal, closeModal }
       └─ <DataGapBadge classification={...} missingFields={...} onClick={openModal} />
       └─ <DataGapModal open={isModalOpen} onOpenChange={...} classification={...}
                        missingFields={...} weightSource={...} caveatInline={...} />
```

### 4.3 Token mapping (post wireframe-recovery)

Per F-6 resolution: port wireframe tokens to `globals.css` first, then components consume CSS vars directly. Mapping:

| Classification | Border | Background | Foreground (text) |
|---|---|---|---|
| `blocking` | `var(--border-danger)` | `var(--bg-danger)` | `var(--fg-danger)` |
| `degrading` | `var(--border-warning)` | `var(--bg-warning)` | `var(--fg-warning)` |
| `nice_to_have` | `var(--border-neutral)` | `var(--bg-neutral)` | `var(--fg-neutral)` |
| `none` | (component returns null) | — | — |

**Implementation:** since Tailwind v4 supports `bg-[var(--bg-warning)]` arbitrary value syntax, components style as:

```tsx
className="border bg-[var(--bg-warning)] text-[var(--fg-warning)] border-[var(--border-warning)]"
```

This is verbose but stays grep-able. Alternative: register the CSS vars as Tailwind theme colors via `@theme` block in `globals.css` (Tailwind v4 idiom) so components write `bg-bg-warning text-fg-warning border-border-warning` cleaner. **Decision: use the second approach** — adds 12 lines to `globals.css` `@theme` (one per token), saves verbosity in every component. Total `globals.css` port: ~30 LOC of static data.

---

## 5. LOC pre-estimate (Rule #5 Option A — FE second data point, after PRD-12)

### Active prod code

| File | LOC | Static-data? |
|---|---:|:-:|
| `lib/types/decision-event.ts` | 30 | — |
| `components/ui/data-gap-badge.tsx` | 110 | — |
| `features/global-chat/preview/shared/use-data-gap.ts` | 55 | — |
| `features/global-chat/preview/shared/DataGapModal.tsx` | 130 | — |
| `features/global-chat/preview/shared/strings-data-gap.ts` | 40 | ✅ static (BA paste) |
| `app/globals.css` (additions for F-6 token port) | ~30 | ✅ static (CSS var declarations) |
| **Active logic prod (excl. static)** | **~325** | — |
| **All net-new prod (incl. static)** | **~395** | — |

### Test code (vitest + @testing-library/react)

| File | LOC |
|---|---:|
| `data-gap-badge.test.tsx` (4 classifications × 4 axes) | ~180 |
| `DataGapModal.test.tsx` (open/close + Q7 weight_source conditional + sections) | ~120 |
| `use-data-gap.test.ts` (parse + memo + modal state) | ~80 |
| `lib/types/decision-event.test.ts` (type assertions, optional) | ~30 |
| **Total test** | **~410** |

### Budget compliance

| Bucket | Cap | Predicted | STOP threshold (×1.5) | Status |
|---|---:|---:|---:|:-:|
| Net-new prod (active logic, excl. strings) | **400 hard** | **325** | 600 | ✅ 81% of cap |
| Net-new prod (incl. strings) | (informational) | 365 | — | ✅ |
| Test | 450 ±30% (315–585) | 410 | overrun report | ✅ midpoint |
| Combined | 850 | 735 | — | ✅ |

**Mid-implement self-flag protocol** (per saved-feedback memory): I will pause + 3-option scope-cut analysis the moment running active-logic prod LOC crosses **400**, even mid-component. Pre-authorized scope-cuts if triggered:
- (a) Inline modal sections instead of multiple `<section>` blocks (~15 LOC saved)
- (b) Drop type-assertion test file (decision-event.test.ts, ~30 test LOC saved — minimal coverage loss)
- (c) Merge `strings-data-gap.ts` into `data-gap-badge.tsx` if staying small (~5 LOC overhead saved, less reusable for modal)

---

## 6. Test plan parametrize matrix (4 classification × 4 axes)

Per dispatch §7 AC mapping:

| Component | render | interaction (hover/click) | a11y (ARIA + keyboard) | responsive (<768px) |
|---|:-:|:-:|:-:|:-:|
| `DataGapBadge` | 4 (one per classification, incl. `none` returns null) | hover→tooltip, click→onClick | aria-label, Tab+Enter | matchMedia mock for icon-only |
| `DataGapModal` | open prop true/false; section conditionals (caveat, weight_source) | onOpenChange callback, close button | dialog aria-labelledby, focus trap (Radix manages) | — |
| `useDataGap` | parse 4 classifications + null event | openModal/closeModal toggles | — | — |

Parametrized via `it.each` for the 4-classification axes — keeps per-test LOC low.

---

## 7. Hard constraints compliance check (dispatch §8)

| # | Constraint | Plan honors? |
|---|---|:-:|
| 1 | No-publish | ✅ pure display |
| 2 | No-hallucination | **⚠️ pending F-3 BA paste**; classification enum + size + ARIA spec already verbatim |
| 3 | Auditability | ✅ component consumes BE field, no client override |
| 4 | Knowledge-reuse | ✅ Reuse `badge.tsx`, `dialog.tsx`, `tooltip.tsx`, `StatusBadge.tsx` styling pattern |
| 5 | PRD-first boundary | ✅ deltas surfaced as F-findings |
| 6 | Rule #11 N/A | ✅ |
| 7 | Rule #12 — pre-state declared | ✅ §2 |

---

## 8. Stage 1 implementation sequence (preview, post-BA approval)

Single atomic commit per dispatch §10 ("Implementation 3 files + tests"):

1. Create branch `feat/sprint-4-w8w9-fe-data-gap-badge` off `feature/agent-20260428`.
2. **F-6 port:** append PRD-11 §5.4.2 tokens (warning / danger / neutral / success triplets + zps-orange triplet) to `src/app/globals.css` `:root {}` + register in `@theme` block for Tailwind class generation. ~30 LOC static.
3. Write `lib/types/decision-event.ts` (foundational types).
4. Write `strings-data-gap.ts` (BA-pasted Vietnamese).
5. TDD `use-data-gap.ts` — write hook tests first (red), then hook (green).
6. TDD `data-gap-badge.tsx` — write component tests first (red), then component (green). Use `bg-bg-warning text-fg-warning border-border-warning` Tailwind classes per §4.3.
7. TDD `DataGapModal.tsx` — tests first, then modal. Includes Q7 conditional weight_source warning.
8. Run vitest + tsc + ESLint full pass; manual `npm run dev` smoke to confirm tokens render correctly.
9. Commit single atomic + open MR per dispatch §10 Stage 3.

---

## 9. AC coverage forecast (dispatch §7)

| AC | Covered |
|---|:-:|
| 4 severity states render | ✅ 4 vitest cases (incl. `none` → null) |
| Classification → token mapping | ✅ snapshot tests per state |
| Hover tooltip → missing fields | ✅ `userEvent.hover` test |
| Click → modal expand | ✅ `onClick` callback assertion |
| Tab + Enter keyboard | ✅ focus + key event test |
| ARIA label | ✅ attribute assertion |
| Responsive icon-only <768px | ✅ matchMedia mock test |
| `weight_source='hardcoded'` warning | ✅ modal conditional render test |

---

## 10. Open requests for BA review

1. **F-3 / Q5 — Vietnamese label table:** ~10 keys still needed inline (classification labels × 3, modal title, modal copy, weight_source warning, missing-fields prefix, close button, optional "view principle source"). Wireframe HTML doesn't expose these — they're in babel-rendered JSX I can't read.
2. **F-6 — globals.css token port acceptance:** ~30 LOC static-data port (12 CSS-var declarations + Tailwind v4 `@theme` registrations). Resolves the wireframe author's "FE can grep names 1:1" promise + retroactively unblocks PRD-12 admin approve UI's Tailwind fallback. Approve?
3. **F-1 caveat acknowledged:** visual JSX is unreachable (babel scripts not colocated). Sizing / position / spacing per dispatch §4.1 spec verbatim. OK as the visual contract for Stage 2 review?
4. **Q8 follow-up:** queue Sprint 5+ "data-gap-badge wiring" dispatch once a decision-card / recommendation widget surfaces — confirm tracking in BA backlog?

**STOP — awaiting BA review + override before Stage 1.**
