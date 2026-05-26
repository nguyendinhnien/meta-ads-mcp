import type { CrossWorkspaceGameScope } from "@/lib/types";

type AdAccountOption = {
  adAccountId: string;
  label: string;
};

export type SmartDashboardAdAccount = {
  id: string;
  name: string;
};

export type SmartDashboardAdAccountResolution = {
  status: "all" | "mapped" | "missing_mapping";
  workspaceCodes: string[];
  accounts: SmartDashboardAdAccount[];
};

function dedupeAdAccountsById(accounts: SmartDashboardAdAccount[]): SmartDashboardAdAccount[] {
  const seen = new Set<string>();
  const result: SmartDashboardAdAccount[] = [];
  for (const account of accounts) {
    if (!account.id || seen.has(account.id)) continue;
    seen.add(account.id);
    result.push(account);
  }
  return result;
}

function flattenAllAccounts(
  adAccountOptionsByWorkspace: Record<string, AdAccountOption[]>,
): SmartDashboardAdAccount[] {
  return dedupeAdAccountsById(
    Object.values(adAccountOptionsByWorkspace)
      .flat()
      .map((account) => ({ id: account.adAccountId, name: account.label })),
  );
}

export function getSmartDashboardWorkspaceCodesForGame({
  gameName,
  allGameOptions,
}: {
  gameName: string;
  allGameOptions: CrossWorkspaceGameScope[];
}): string[] {
  const codes = new Set<string>();
  for (const game of allGameOptions) {
    if (game.app_name !== gameName) continue;
    if (game.workspace_code) codes.add(game.workspace_code);
    for (const code of game.workspace_codes ?? []) {
      if (code) codes.add(code);
    }
  }
  return Array.from(codes);
}

export function resolveSmartDashboardAdAccounts({
  gameName,
  allGameOptions,
  adAccountOptionsByWorkspace,
}: {
  gameName: string;
  allGameOptions: CrossWorkspaceGameScope[];
  adAccountOptionsByWorkspace: Record<string, AdAccountOption[]>;
}): SmartDashboardAdAccountResolution {
  if (!gameName || gameName === "All") {
    return {
      status: "all",
      workspaceCodes: [],
      accounts: flattenAllAccounts(adAccountOptionsByWorkspace),
    };
  }

  const workspaceCodes = getSmartDashboardWorkspaceCodesForGame({ gameName, allGameOptions });
  if (workspaceCodes.length === 0) {
    return {
      status: "missing_mapping",
      workspaceCodes: [],
      accounts: [],
    };
  }

  const workspaceSet = new Set(workspaceCodes);
  return {
    status: "mapped",
    workspaceCodes,
    accounts: dedupeAdAccountsById(
      Object.entries(adAccountOptionsByWorkspace)
        .filter(([workspaceCode]) => workspaceSet.has(workspaceCode))
        .flatMap(([, accounts]) =>
          accounts.map((account) => ({ id: account.adAccountId, name: account.label })),
        ),
    ),
  };
}
