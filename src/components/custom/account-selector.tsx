"use client";

import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import * as React from "react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { usePathname, useSearchParams } from "next/navigation";
import { FacebookIcon, GoogleAdsIcon } from "./icons";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";


interface AdAccount {
  id: string;
  name: string;
  type: string;
}

export function AccountSelector() {

  const searchParams = useSearchParams();
  const pathname = usePathname();
  const isV2Route = pathname?.startsWith("/v2") ?? false;
  const [params, setParams] = React.useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  React.useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const adAccountId = params.get("adAccountId") ?? "";
  const workspaceCode = params.get("workspaceCode") ?? "";


  const { keys } = useKeys();
  const {
    selectedWorkspaceCode,
    selectedAdAccountId,
    setScope,
  } = useV2Scope();

  const [open, setOpen] = React.useState(false);

  const workspace = keys.workspace;
  const adAccountsFull = keys.adAccounts ?? [];
  const adAccounts = workspace?.manageAdAccounts || [];
  const activeWorkspaceCode = isV2Route
    ? (selectedWorkspaceCode || workspace?.workspaceCode || "")
    : workspaceCode;
  const activeAdAccountId = isV2Route
    ? (selectedAdAccountId || adAccountId || adAccounts[0]?.id || "")
    : adAccountId;
  const selectedAdAccount = React.useMemo<AdAccount | undefined>(
    () => adAccounts.find((account) => account.id === activeAdAccountId) || adAccounts[0],
    [adAccounts, activeAdAccountId],
  );

  const handleChangeAdAccountLocal = (adAccount: AdAccount) => () => {
    if (isV2Route) {
      const nextWorkspaceCode = activeWorkspaceCode || workspace?.workspaceCode || "";
      if (!nextWorkspaceCode) return;
      setScope(nextWorkspaceCode, adAccount.id);
      setOpen(false);
      return;
    }
    const platform = adAccount.type == "facebook" ? "fb"
      : adAccount.type == "google" ? "gg"
        : "fb";
    // Stay on the current page (e.g. /chat, /knowledge, /admin) when changing
    // ad account — only legacy tool contexts (/fb, /gg, /) jump to the
    // platform-specific campaigns page since the URL must match the platform.
    const inLegacyToolContext =
      !pathname ||
      pathname === "/" ||
      pathname.startsWith("/fb/") ||
      pathname.startsWith("/gg/");
    const url = inLegacyToolContext
      ? `/${platform}/campaigns/?workspaceCode=${activeWorkspaceCode}&adAccountId=${adAccount.id}`
      : `${pathname}?workspaceCode=${activeWorkspaceCode}&adAccountId=${adAccount.id}`;
    document.location.href = url;
  };

  const adAccountsList = adAccountsFull ? adAccounts.filter(
    (account) =>
      adAccountsFull.some((adAccount) => account.id === adAccount.adAccountId)
  ) : adAccounts;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-label="Load a account..."
          aria-expanded={open}
          className="flex-1 justify-between md:max-w-[200px] lg:max-w-[300px]"
        >
          <span className="w-[200px] truncate flex items-center gap-2">
            {
              selectedAdAccount && (
                selectedAdAccount.type == "facebook" ? <FacebookIcon size={16} />
                  : selectedAdAccount.type == "google" ? <GoogleAdsIcon size={16} />
                    : null
              )
            }
            {selectedAdAccount
              ? `${selectedAdAccount.name}`
              : "Load a account..."}
          </span>
          <ChevronsUpDownIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0 ml-4">
        <Command>
          {/* <CommandInput placeholder="Search accounts..." /> */}
          <CommandList>
            <CommandGroup heading="Ad Accounts">
              {adAccountsList.map((adAccount) => (
                <CommandItem key={adAccount.id} onSelect={handleChangeAdAccountLocal(adAccount)}>
                  {adAccount.type == "facebook" ? <FacebookIcon size={16} />
                    : adAccount.type == "google" ? <GoogleAdsIcon size={16} />
                      : null}
                  {adAccount.name} ({adAccount.id})
                  <CheckIcon
                    className={cn(
                      "ml-auto",
                      selectedAdAccount?.id === adAccount.id ? "opacity-100" : "opacity-0",
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandEmpty>No accounts found.</CommandEmpty>

            {/* <CommandGroup className="pt-0">
              <CommandItem onSelect={() => router.push("/examples")}>More examples</CommandItem>
            </CommandGroup> */}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
