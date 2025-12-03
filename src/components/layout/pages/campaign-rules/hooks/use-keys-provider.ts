import type { CountryConfig, GameConfig } from "@/lib/types";
import { useKeys } from "@/providers/keys-provider";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

export function useKeysProvider() {
  const { keys } = useKeys();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const workspace = keys.workspace;

  // Same with workspace countries
  const filteredCountries = useMemo(() => {
    const countriesArray = keys.countries;
    const manageCountries = keys.workspace?.manageCountries;

    if (!Array.isArray(countriesArray) || !Array.isArray(manageCountries)) {
      return [];
    }

    return countriesArray
      .filter((country: CountryConfig) => manageCountries.includes(country.code))
      .sort((a: CountryConfig, b: CountryConfig) => a.code.localeCompare(b.code));
  }, [keys.countries, keys.workspace?.manageCountries]);

  // Overlap of workspace games and user manageGames
  const filteredGames = useMemo(() => {
    const workspaceGames = keys.workspace?.manageGames || [];
    const userGames = keys.userInfo?.manageGames || [];
    const manageGames = workspaceGames.filter((game) => userGames.includes(game));
    const games = keys.games || [];

    return games
      .filter((game) => manageGames.includes(game.appNameID))
      .sort((a: GameConfig, b: GameConfig) => a.appNameID.localeCompare(b.appNameID));
  }, [keys.games, keys.userInfo?.manageGames, keys.workspace?.manageGames]);

  // Flatten dependency chain - compute directly from keys
  const adAccounts = useMemo(
    () => keys.workspace?.manageAdAccounts || [],
    [keys.workspace?.manageAdAccounts],
  );

  const defaultAdAccountId = useMemo(
    () => keys.workspace?.manageAdAccounts?.[0]?.id ?? "",
    [keys.workspace?.manageAdAccounts],
  );

  // Read current params
  const adAccountId = useMemo(
    () => searchParams.get("adAccountId") ?? defaultAdAccountId,
    [searchParams, defaultAdAccountId],
  );

  // Optimize callback - only recreate when pathname changes (not searchParams)
  const handleChangeAdAccount = useCallback(
    (newAdAccountId: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("adAccountId", newAdAccountId);
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams],
  );

  return {
    workspace,
    filteredGames,
    filteredCountries,
    adAccountId,
    adAccounts,
    defaultAdAccountId,
    handleChangeAdAccount,
  };
}
