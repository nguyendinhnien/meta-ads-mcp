"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import { ChevronDownIcon, CheckIcon } from "lucide-react";
import Image from "next/image";
import { useSearchParams, usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FacebookIcon, GoogleAdsIcon } from "@/components/custom/icons";
import { useKeys } from "@/providers/keys-provider";
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { WorkspaceConfig } from "@/lib/types";
import { cn } from "@/lib/utils";

function normalizeEnv(env: string): string {
  if (env === "production") return "prod";
  if (env === "development") return "dev";
  return env;
}

function envChipClass(env: string): string {
  return env === "production"
    ? "border-primary/30 bg-primary/10 text-primary"
    : "border-muted-foreground/30 bg-muted text-muted-foreground";
}

const SEGMENT_CLASS =
  "inline-flex max-w-[120px] items-center gap-1 truncate rounded px-1.5 py-0.5 text-xs hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";

export function ChatContextBreadcrumb() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const workspaceCode = searchParams.get("workspaceCode") ?? "";

  const { keys, setKeys } = useKeys();
  const { getListWorkspaces } = useApiWorkspace();

  const [listWorkspace, setListWorkspace] = useState<WorkspaceConfig[]>([]);
  const [inited, setInited] = useState(false);

  useEffect(() => {
    if (!inited) setInited(true);
  }, [inited]);

  useEffect(() => {
    if (!inited) return;
    const fetchList = async () => {
      const responseData = await getListWorkspaces({ position: "team", limit: 9999 });
      const list: WorkspaceConfig[] = responseData?.workspaces
        ? responseData.workspaces.filter((w: WorkspaceConfig) => w.isActive)
        : [];
      list.sort((a, b) => (a.name === b.name ? 0 : a.name < b.name ? -1 : 1));
      setListWorkspace(list);

      if (workspaceCode === "") {
        const ws = list[0];
        if (ws) {
          setKeys((prev) => ({ ...prev, workspace: ws }));
          const url = new URL(window.location.href);
          url.searchParams.set("workspaceCode", ws.workspaceCode);
          window.history.pushState({}, "", url.toString());
        } else {
          toast.error("No workspace found");
          router.push("/");
        }
      } else {
        const ws = list.find((w) => w.workspaceCode === workspaceCode);
        if (ws) {
          setKeys((prev) => ({ ...prev, workspace: ws }));
        } else {
          toast.error("No workspace found");
          router.push("/");
        }
      }
    };
    const id = setTimeout(fetchList, 1000);
    return () => clearTimeout(id);
  }, [inited, workspaceCode]);

  const handleChangeWorkspace = (code: string) => {
    const ws = listWorkspace.find((w) => w.workspaceCode === code);
    if (!ws) return;
    setKeys((prev) => ({ ...prev, workspace: ws }));
    const inLegacy = !pathname || pathname === "/" || pathname.startsWith("/fb/") || pathname.startsWith("/gg/");
    const url = inLegacy ? `/?workspaceCode=${code}` : `${pathname}?workspaceCode=${code}`;
    document.location.href = url;
  };

  const env = process.env.NEXT_PUBLIC_ENVIRONMENT ?? "";
  const workspace = keys.workspace;

  const adAccountId = searchParams.get("adAccountId") ?? "";
  const adAccountsAll = workspace?.manageAdAccounts ?? [];
  const adAccountsAllowed = keys.adAccounts ?? [];
  const adAccountsList = adAccountsAll.filter((a) =>
    adAccountsAllowed.length === 0 ? true : adAccountsAllowed.some((ok) => ok.adAccountId === a.id),
  );
  const selectedAccount = adAccountsList.find((a) => a.id === adAccountId) ?? adAccountsList[0];

  const handleChangeAccount = (account: { id: string; type: string }) => {
    const platform = account.type === "facebook" ? "fb" : account.type === "google" ? "gg" : "fb";
    const inLegacy = !pathname || pathname === "/" || pathname.startsWith("/fb/") || pathname.startsWith("/gg/");
    const wsCode = workspace?.workspaceCode ?? "";
    const url = inLegacy
      ? `/${platform}/campaigns/?workspaceCode=${wsCode}&adAccountId=${account.id}`
      : `${pathname}?workspaceCode=${wsCode}&adAccountId=${account.id}`;
    document.location.href = url;
  };

  const renderPlatformIcon = (type: string, size = 12) => {
    if (type === "facebook") return <FacebookIcon size={size} />;
    if (type === "google") return <GoogleAdsIcon size={size} />;
    return null;
  };

  return (
    <div className="flex items-center gap-1 px-2 py-1.5 text-xs text-muted-foreground">
      {!workspace ? (
        <span className="italic">Loading…</span>
      ) : (
        <DropdownMenu>
          <Tooltip delayDuration={500}>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger className={SEGMENT_CLASS} aria-label="Switch workspace">
                <span className="truncate">{workspace.name}</span>
                <ChevronDownIcon className="size-3 opacity-60 shrink-0" />
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>{workspace.name}</TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="start" className="min-w-56">
            <DropdownMenuLabel className="text-muted-foreground text-xs">Workspaces</DropdownMenuLabel>
            {listWorkspace.map((ws) => (
              <DropdownMenuItem
                key={ws.workspaceCode}
                onClick={() => handleChangeWorkspace(ws.workspaceCode)}
                className="gap-2 p-2 text-xs"
              >
                <div className="flex size-5 items-center justify-center rounded-sm border">
                  <Image src="/assets/images/zps_icon_square.png" alt="ZPS" width={16} height={16} />
                </div>
                {ws.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {workspace && (
        <>
          <span className="opacity-30 select-none">/</span>
          {selectedAccount ? (
            <Popover>
              <Tooltip delayDuration={500}>
                <TooltipTrigger asChild>
                  <PopoverTrigger className={SEGMENT_CLASS} aria-label="Switch ad account">
                    {renderPlatformIcon(selectedAccount.type)}
                    <span className="truncate">{selectedAccount.name}</span>
                    <ChevronDownIcon className="size-3 opacity-60 shrink-0" />
                  </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent>{selectedAccount.name}</TooltipContent>
              </Tooltip>
              <PopoverContent align="start" className="w-[260px] p-0">
                <Command>
                  <CommandList>
                    <CommandGroup heading="Ad Accounts">
                      {adAccountsList.map((account) => (
                        <CommandItem
                          key={account.id}
                          value={`${account.name} ${account.id}`}
                          onSelect={() => handleChangeAccount(account)}
                          className="text-xs"
                        >
                          {renderPlatformIcon(account.type)}
                          <span className="truncate">{account.name}</span>
                          <CheckIcon
                            className={cn(
                              "ml-auto size-3",
                              selectedAccount?.id === account.id ? "opacity-100" : "opacity-0",
                            )}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                    <CommandEmpty>No accounts found.</CommandEmpty>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          ) : (
            <span className="italic opacity-60">Select account…</span>
          )}
        </>
      )}

      {env && (
        <span
          data-testid="chat-context-env-chip"
          className={cn(
            "ml-auto rounded-full border px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wider shrink-0",
            envChipClass(env),
          )}
          title={env}
        >
          {normalizeEnv(env)}
        </span>
      )}
    </div>
  );
}
