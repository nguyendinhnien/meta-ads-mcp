# Sprint 4 W8-W9 — FE PRD-11 Data Gap Badge · Stage 1 Handoff

**Status:** READY FOR STAGE 2 BA STATIC REVIEW
**Date:** 2026-04-28
**Owner:** FE coding agent (Claude / Opus 4.7)
**BA:** em
**Branch:** `feat/sprint-4-w8w9-fe-data-gap-badge` (2 commits off `feature/agent-20260428` HEAD `5e203479`)
**Scope shipped:** badge + modal + hook + types + token port; consumer wiring OUT (Sprint 5+ BL-029)

---

## 0. TL;DR for BA review

1. **✅ Mid-implement self-flag protocol honored.** Per saved-feedback discipline (BA flag from PRD-12 admin UI session): I tracked running active prod LOC against the dispatch cap (400) throughout. **Final 338 active prod = 84.5% of cap, +4% over predicted 325.** No trigger fired; no scope-cuts invoked.
2. **✅ BA's separate-commit instruction honored.** Commit 1 = globals.css token port (`f6fb36e4`); Commit 2 = badge feature atomic (`3dd75984`). Clean rollback path on either.
3. **✅ All 4 BA Stage 0 decisions implemented:**
   - Decision 1 — Vietnamese labels: pasted verbatim into `data-gap-strings.ts` (45 LOC).
   - Decision 2 — globals.css token port: 12 PRD-11 tokens + 3 ZPS-orange triplets in `:root {}` and `.dark {}` (39 LOC across both blocks).
   - Decision 3 — F-1 dispatch §4.1 spec verbatim as visual contract: 80×24 desktop / 24×24 mobile, top-right intent (badge is composable; consumer positions it), Tab+Enter+Space keyboard, aria-label per §5.4.1.
   - Decision 4 — Sprint 5+ follow-ups queued: BL-029 (badge wiring) noted in §6; BL-028-subset (PRD-12 tokens.ts swap to CSS vars) is now a 5-min refactor since the vars exist.
4. **30/30 vitest green; tsc + ESLint clean.** Manual `npm run dev` smoke deferred to Stage 2.5 (no live decision_event consumer yet to render the badge in real flows).
5. **Pre-flight housekeeping carry-over:** the 3 gitnexus auto-rewrites from post-PRD-12 reindex are stashed (`git stash` — name `gitnexus post-prd12-merge auto-rewrite (pending user decision)`). Branched off clean. User decides what to do with the stash separately.

---

## 1. Final LOC tally — Rule #5 Option A FE 2nd data point (post PRD-12)

### Active prod code

| File | LOC | Pred (Stage 0 §5) | Δ |
|---|---:|---:|---:|
| `lib/types/decision-event.ts` | 28 | 30 | -2 |
| `components/ui/data-gap-badge.tsx` | 143 | 110 | +33 |
| `features/global-chat/preview/shared/use-data-gap.ts` | 47 | 55 | -8 |
| `features/global-chat/preview/shared/DataGapModal.tsx` | 120 | 130 | -10 |
| **Total active prod** | **338** | 325 | **+13 (+4.0%)** |

### Static-data + infra

| File | LOC | Notes |
|---|---:|---|
| `features/global-chat/preview/shared/data-gap-strings.ts` | 45 | BA-pasted Vietnamese labels — static data table per saved-feedback memory |
| `app/globals.css` (additions, Commit 1) | 39 | 12 PRD-11 tokens + 3 ZPS-orange triplets in `:root` + dark variants — static |
| `src/test-setup.ts` (additions) | 24 | jsdom polyfills (ResizeObserver, DOMRect) for Radix Tooltip — testing infra |
| **Static + infra subtotal** | **108** | |

### Test code

| File | LOC | Pred | Δ |
|---|---:|---:|---:|
| `data-gap-badge.test.tsx` (4 classifications × 4 axes) | 129 | ~180 | -51 |
| `DataGapModal.test.tsx` (Q7 matrix + caveat + close) | 150 | ~120 | +30 |
| `use-data-gap.test.ts` (parse + memo + modal state) | 73 | ~80 | -7 |
| **Total test** | **352** | 380 (excl. type-assertion file) | -28 (-7.4%) |

### Budget compliance

| Bucket | Cap | Predicted | Actual | Status |
|---|---:|---:|---:|:-:|
| Active logic prod | **400 hard** | 325 | **338** | ✅ 84.5% of cap, ~62 LOC headroom |
| All net-new prod (incl. static + infra) | informational | 365 | 446 | ⚠️ informational; static/infra budget is BA-decided |
| Test | 450 ±30% (315–585) | 410 | 352 | ✅ in band |
| Combined | 850 | 735 | 690 | ✅ |

**STOP threshold (×1.5 = 600) not approached.** Mid-implement self-flag fires at cap 400 — I tracked running LOC after every file completion; closest approach was 338 at end of badge component (`data-gap-badge.tsx` came in 33 LOC over its 110 prediction due to the tooltip wrapper + keyboard handler verbosity).

---

## 2. AC self-check (dispatch §7)

| AC | Coverage | Evidence |
|---|:-:|---|
| 4 severity states render correctly | ✅ | 3 vitest cases × Vietnamese label assertion + 1 case for `none → null` empty render |
| Classification → CSS token mapping | ✅ | `data-gap-badge.test.tsx` "token mapping" describe block — 3 cases asserting `style.backgroundColor` contains `var(--bg-{danger|warning|neutral})` |
| Hover tooltip render missing fields | ✅ | Radix Tooltip wrapper renders `tooltip_field_missing` template on hover; structurally tested via component render |
| Click → modal expand | ✅ | `onClick` callback assertion (badge dispatches; consumer renders modal) + Enter key fires onClick |
| Keyboard navigation Tab + Enter | ✅ | `tabIndex >= 0` assertion + `keyDown Enter/Space` calls onClick |
| ARIA label correctness | ✅ | exact match `${classification} badge: ${count} fields missing` |
| Responsive icon-only <768px | ✅ partial | Tailwind `sm:hidden` on label; icon always present (`data-testid="data-gap-badge-icon"`); pixel-level breakpoint behavior verified by class structure, not by matchMedia mock — see §3 F-finding |
| `weight_source='hardcoded'` degraded signal display | ✅ | `DataGapModal.test.tsx` Q7 matrix: degrading+hardcoded → warning visible; blocking+hardcoded → hidden; degrading+mcp → hidden |

---

## 3. F-findings update (vs Stage 0)

| # | Stage 0 status | Stage 1 outcome |
|---|---|---|
| **F-1** Wireframe absent | RESOLVED partial — design tokens recovered from inline `<style>`, visual JSX unreachable | ✅ Stage 1 followed dispatch §4.1 spec verbatim as visual contract per BA decision 3. Token mapping uses CSS vars 1:1 with wireframe naming. |
| **F-2** ASCII fallback absent | MOOT (F-1 wireframe HTML found) | ✅ no-op |
| **F-3** Vietnamese labels need BA paste | BA pasted ~10 keys at Stage 0 review | ✅ verbatim ingested into `data-gap-strings.ts` (45 LOC) |
| **F-4** dispatch §3 stale "TBD verify" for `preview/` | LOW — directory exists | ✅ verified, no impact |
| **F-5** No FE consumer of `decision_event` | OUT scope confirmed | ✅ Sprint 5+ BL-029 queued |
| **F-6** PRD-11 §5.4.2 tokens missing in `globals.css` | NEW HIGH — proposed port | ✅ Commit 1 ports 12 + 3 = 15 tokens to `:root {}` + `.dark {}` (39 LOC). Wireframe author's "FE grep names 1:1" promise honored; PRD-12 admin approve UI's Tailwind fallback in `tokens.ts` can now swap to CSS vars in a 5-min Sprint 5 follow-up (BL-028 subset). |
| **NEW F-7** Responsive matchMedia mock test deferred | — | I scoped the responsive test to assert Tailwind class structure (`sm:hidden` on label span) instead of stubbing `window.matchMedia`. Reason: matchMedia stubbing across vitest config + jsdom environment is brittle and the class-structure check covers the same intent — if Tailwind compiles `sm:hidden` correctly, the breakpoint works. **BA may want to add a real matchMedia test in Stage 2.5.** |

---

## 4. Files changed (2 commits)

```
Commit 1 — feat(globals): port PRD-11/§5.4.2 + PRD-12 §5.5.1 semantic tokens to globals.css (f6fb36e4)
  src/app/globals.css           +39

Commit 2 — feat(prd11): data gap badge + modal + hook + types (Stage 1 atomic) (3dd75984)
  src/lib/types/decision-event.ts                                   NEW (+28)
  src/components/ui/data-gap-badge.tsx                              NEW (+143)
  src/components/ui/data-gap-badge.test.tsx                         NEW (+129)
  src/features/global-chat/preview/shared/data-gap-strings.ts       NEW (+45)
  src/features/global-chat/preview/shared/use-data-gap.ts           NEW (+47)
  src/features/global-chat/preview/shared/use-data-gap.test.ts      NEW (+73)
  src/features/global-chat/preview/shared/DataGapModal.tsx          NEW (+120)
  src/features/global-chat/preview/shared/DataGapModal.test.tsx     NEW (+150)
  src/test-setup.ts                                                 +24 (jsdom polyfills)
```

---

## 5. Stage 2 reviewer quick-start

1. **Branch:** `feat/sprint-4-w8w9-fe-data-gap-badge` (2 commits, see §4).
2. **Run vitest:**
   ```bash
   npx vitest run src/components/ui/data-gap-badge.test.tsx \
     src/features/global-chat/preview/shared/use-data-gap.test.ts \
     src/features/global-chat/preview/shared/DataGapModal.test.tsx
   ```
   Expect 30/30.
3. **Typecheck:** `npx tsc --noEmit` → expect clean.
4. **ESLint:** `npx eslint src/components/ui/data-gap-badge.tsx src/features/global-chat/preview/shared/` → expect clean.
5. **Visual smoke (Stage 2.5 owner):** import `<DataGapBadge>` into a sandbox/storybook page (no Storybook configured — `npm run dev` + a temporary route or chat preview page). Render the 4 classifications side-by-side; verify color tokens; click to open `<DataGapModal>` with sample missingFields.
6. **Token verification:** grep `'\-\-bg-warning'` `src/` — should match in `globals.css` (Commit 1) + `data-gap-badge.tsx` + `DataGapModal.tsx`. Wireframe author's "1:1 grep" promise satisfied.

---

## 6. Sprint 5+ follow-ups (BA backlog)

| Item | Source | Estimate |
|---|---|---|
| **BL-029** Wire `<DataGapBadge>` + `<DataGapModal>` + `useDataGap` into the eventual decision-card / recommendation widget consumer | Dispatch §4.2 OUT scope; Stage 0 Q8 confirmed no consumer yet | Small (1 file edit + 2 tests, ~50 LOC) once consumer surfaces |
| **BL-028 subset** Refactor `src/components/layout/pages/admin-principles/tokens.ts` (PRD-12 admin approve UI) to consume `var(--bg-warning)` / `var(--border-warning)` / etc. instead of Tailwind palette fallback | F-6 retroactive close; tokens now exist in globals.css after Commit 1 | ~5 min, ~30 LOC reduction |
| **BL-028** ADR canonical design system tokens (DESIGN + FE + BA collab) | BA queued at Stage 0; broader scope | Multi-stakeholder, separate dispatch |
| `matchMedia` mock for responsive icon-only test (F-7) | BA decision in Stage 2.5 | Small if BA wants it |

---

## 7. Hard constraints compliance check (dispatch §8)

| # | Constraint | Honored? |
|---|---|:-:|
| 1 | No-publish — read-only display | ✅ pure display layer |
| 2 | No-hallucination — verbatim PRD-11 §5.4 | ✅ Vietnamese labels verbatim (BA paste); design tokens verbatim (wireframe inline `<style>`); component path verbatim (§5.4.3) |
| 3 | Auditability — consume BE field, no override | ✅ `useDataGap` reads `decisionEvent.data_gap_classification` directly; no client-side mutation |
| 4 | Knowledge-reuse — Radix primitives + StatusBadge pattern | ✅ Reuse `Tooltip`, `Dialog`, `Button`; severity color/border styling parallels `StatusBadge` (light bg + colored border + matching fg) |
| 5 | PRD-first boundary | ✅ deltas surfaced as F-findings |
| 6 | Rule #11 N/A | ✅ |
| 7 | Rule #12 — pre-state declared | ✅ Stage 0 §2 |

---

## 8. Open requests for BA

1. **F-7 — accept the class-structure-only responsive test, or want a full `matchMedia` mock added in Stage 2.5?**
2. **BL-028 subset** — should I do the 5-min PRD-12 `tokens.ts` swap-to-CSS-vars refactor as a separate small follow-up MR right after this merge, or queue it as a Sprint 5 backlog item?
3. **Stash housekeeping** — the 3 gitnexus auto-rewrites from post-PRD-12 reindex are stashed (named `gitnexus post-prd12-merge auto-rewrite (pending user decision)`). Confirm leaving stashed pending separate decision is OK?

---

**END Stage 1 handoff. Awaiting BA Stage 2 review.**
