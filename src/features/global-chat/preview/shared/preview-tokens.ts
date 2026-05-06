/**
 * Semantic color + style tokens for the campaign preview panel.
 *
 * One source of truth for the section accents (adset / ad), status indicators,
 * and blocker emphasis. Everything in here is a Tailwind class string so that
 * components keep using `className={cn(...)}` patterns; no runtime-CSS-vars
 * indirection. Keep tokens flat — if a new visual role appears, add a key
 * here rather than scattering hex colors through component files.
 */

export const PREVIEW_TOKENS = {
  // Section accents — applied to left stripes, header dots, sub-section
  // markers. Adset = campaign hierarchy level 2; Ad = level 3.
  adsetAccent: "bg-emerald-500",
  adAccent: "bg-indigo-500",
  // Status indicators on field rows + ad row + modal footer.
  statusActive: "bg-emerald-500",
  statusPaused: "bg-zinc-400",
  // Blocker / warning surface — banner background + collapsed-section dot.
  blockerSurface: "bg-amber-50",
  blockerBorder: "border-amber-300",
  blockerText: "text-amber-900",
  blockerDot: "bg-amber-500",
} as const;

export type StatusKind = "active" | "paused";

// Field-text → status kind. Boolean cells render via formatRawValue which
// returns "Active" / "Paused"; locked_display strings come through as
// "ACTIVE" / "PAUSED". One lookup map covers both shapes so renderers don't
// have to normalize first.
export const STATUS_TOKENS: Record<string, StatusKind> = {
  Active: "active",
  Paused: "paused",
  ACTIVE: "active",
  PAUSED: "paused",
};

export function statusBgClass(kind: StatusKind): string {
  return kind === "active" ? PREVIEW_TOKENS.statusActive : PREVIEW_TOKENS.statusPaused;
}
