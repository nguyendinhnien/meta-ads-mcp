import { useKeys } from "@/providers/keys-provider";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

export function useKeysProvider() {
  const { keys } = useKeys();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Memoize values from keys
  const games = useMemo(() => keys.games || [], [keys.games]);
  const workspace = useMemo(() => keys.workspace, [keys.workspace]);
  const countries = useMemo(() => keys.countries || [], [keys.countries]);

  const filteredCountries = useMemo(() => {
    if (!Array.isArray(countries) || !Array.isArray(workspace?.manageCountries)) {
      return [];
    }
    return countries
      .filter((country: any) => workspace.manageCountries.includes(country.code))
      .sort((a: any, b: any) => a.code.localeCompare(b.code));
  }, [countries, workspace]);

  const adAccounts = useMemo(() => keys.workspace?.manageAdAccounts || [], [keys.workspace]);
  const defaultAdAccountId = useMemo(() => adAccounts?.[0]?.id ?? "", [adAccounts]);

  // Read current params
  const adAccountId = useMemo(
    () => searchParams.get("adAccountId") ?? defaultAdAccountId,
    [searchParams, defaultAdAccountId],
  );

  const handleChangeAdAccount = useCallback(
    (newAdAccountId: string) => {
      const params = new URLSearchParams(searchParams);
      params.set("adAccountId", newAdAccountId);
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams],
  );

  return {
    games,
    workspace,
    countries,
    filteredCountries,
    adAccountId,
    adAccounts,
    defaultAdAccountId,
    handleChangeAdAccount,
  };
}
