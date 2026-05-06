import type { GameConfig, UserConfig, WorkspaceConfig } from "@/lib/types";

// Subset of the Keys shape needed to derive the user's actionable app set.
// Keep this loose so both the keys-provider Keys type and ad-hoc callers fit.
export type ScopedAppNamesInput = {
  games?: GameConfig[];
  workspace?: WorkspaceConfig;
  userInfo?: UserConfig;
};

// Same admin-override pattern as AppEditor + machine-automation: admin sees the
// workspace pool, others see workspace ∩ user intersection. Returns appName set
// (display names), not appNameIDs.
export function computeScopedAppNames(
  keys: ScopedAppNamesInput | null | undefined,
): Set<string> {
  const games = keys?.games ?? [];
  const ws = keys?.workspace?.manageGames;
  const ug = keys?.userInfo?.permission?.admin
    ? ws
    : keys?.userInfo?.manageGames;
  if (!Array.isArray(games) || !Array.isArray(ws) || !Array.isArray(ug)) {
    return new Set<string>();
  }
  return new Set(
    games
      .filter((g) => ws.includes(g.appNameID) && ug.includes(g.appNameID))
      .map((g) => g.appName),
  );
}
