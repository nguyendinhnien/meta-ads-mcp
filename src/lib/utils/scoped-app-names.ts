import type { GameConfig, UserConfig, WorkspaceConfig } from "@/lib/types";

// Subset of the Keys shape needed to derive the user's actionable app set.
// Keep this loose so both the keys-provider Keys type and ad-hoc callers fit.
export type ScopedAppNamesInput = {
  games?: GameConfig[];
  workspace?: WorkspaceConfig;
  userInfo?: UserConfig;
};

const KNOWLEDGE_APP_MANAGER_ROLES = new Set<string>([
  "admin",
  "approverL1",
  "approverL2",
]);

export function canManageKnowledgeApps(
  userInfo: UserConfig | null | undefined,
): boolean {
  return (
    userInfo?.permission?.admin === 1 ||
    KNOWLEDGE_APP_MANAGER_ROLES.has(userInfo?.governanceRole ?? "")
  );
}

// Same governance-role override as Principles: managers see the workspace pool,
// others see workspace/user intersection. Returns appName set (display names),
// not appNameIDs.
export function computeScopedAppNames(
  keys: ScopedAppNamesInput | null | undefined,
): Set<string> {
  const games = keys?.games ?? [];
  const ws = keys?.workspace?.manageGames;
  const ug = canManageKnowledgeApps(keys?.userInfo)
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
