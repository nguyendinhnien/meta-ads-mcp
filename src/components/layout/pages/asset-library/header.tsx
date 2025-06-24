"use client";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useApiAsset } from "@/lib/hooks/use-api-asset";
import { Separator } from "@/components/ui/separator";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { FileAssetConfig } from "@/lib/types";
import UploadSection from "./upload-section";
import { TagConfig } from "@/lib/types";
import { useState, useEffect } from "react";

import { TagIcon, CheckCircle2Icon, CircleIcon, PaletteIcon, SparklesIcon } from "lucide-react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AccountSelector } from "./../campaigns/account-selector";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";


export const Header = ({ tags, isBrowser, selectAdset, handleClose }: {
  tags: TagConfig[]; isBrowser?: boolean; selectAdset?: any; handleClose?: (open: boolean) => void;
}) => {
  const [open, setOpen] = useState(false);

  const { isLoading, createAsset } = useApiAsset();
  const { keys } = useKeys();

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const selectedTag = params.get("tag") ?? "";
  const selectedTags = selectedTag.split(",").filter((tag) => tag !== "");

  const handleChangeTag = (tag: string) => {
    const url = new URL(window.location.href);

    let updatedTags: string[];
    if (tag === "") {
      // Remove all tags
      updatedTags = [];
      setOpen(false);
    } else if (selectedTags.includes(tag)) {
      // Remove tag if it exists
      updatedTags = selectedTags.filter((t) => t !== tag);
    } else {
      // Add tag if it doesn't exist
      updatedTags = [...selectedTags, tag].filter(Boolean);
    }

    if (updatedTags.length === 0) {
      url.searchParams.delete("tag");
    } else {
      url.searchParams.set("tag", updatedTags.join(","));
    }
    url.searchParams.set("page", "1");
    window.history.pushState({}, "", url.toString());

  };

  const handleCreateAsset = async (files: FileAssetConfig[]) => {
    await Promise.all(
      files.map(async (file) => {
        await createAsset(workspaceCode, file, adAccountId);
      }),
    );

    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("rand", Math.random().toString());
    window.history.pushState({}, "", url.toString());
  };

  const handleChangeAdAccount = (adAccountId: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("adAccountId", adAccountId);
    window.history.pushState({}, "", url.toString());
  };

  const userInfo = keys.userInfo;
  // const adAccounts = userInfo?.manageAdAccounts;
  const workspace = keys.workspace;
  const adAccounts = workspace?.manageAdAccounts;

  const defaultAdAccountId = adAccounts?.[0].id ?? "";

  if (!userInfo || !adAccounts || !adAccountId) {
    return null;
  }
  const access_token_name = "the_creator_access_token_" + process.env.NEXT_PUBLIC_ENVIRONMENT;
  const accessToken = document.cookie.replace(
    new RegExp(`(?:^|.*;\\s*)${access_token_name}\\s*=\\s*([^;]*).*$|^.*$`),
    "$1",
  );
  const urlCreativeTool = process.env.NEXT_PUBLIC_URL_CREATIVE + "/?access_token=" + accessToken + "&workspaceCode=" + workspaceCode + "&adAccountId=" + adAccountId;

  return (
    <header className="items-centerX mt-2 flex shrink-0 flex-col items-start gap-2">
      <div className={cn("w-full px-4", isBrowser && "hidden")}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hiddenX md:blockX">
                  <BreadcrumbLink href={`/fb/campaigns/?workspaceCode=${workspaceCode}`}>
                    Facebook Ad
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hiddenX md:blockX" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Media Library</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </div>
      </div>
      <div className="mb-4 flex w-full items-center justify-between gap-2 px-4">
        <div className="flex items-center space-x-4">
          {isBrowser ? (
            <div className="flex-nowrap">{`Account ID: ${adAccountId}`}</div>
          ) : (
            <AccountSelector
              adAccounts={adAccounts}
              handleChangeAdAccount={handleChangeAdAccount}
              defaultAdAccountId={adAccountId ?? defaultAdAccountId}
            />
          )}
          <p className="text-muted-foreground text-sm">Tag</p>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="min-w-[150px] justify-start">
                {selectedTags.length > 0 ? (
                  <>
                    <CheckCircle2Icon className="mr-2 h-4 w-4 shrink-0" />
                    {selectedTags.join(", ")}
                  </>
                ) : (
                  <>+ Filter by tag</>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="p-0" side="right" align="start">
              <Command>
                <CommandInput placeholder="Change tag..." />
                <CommandList>
                  <CommandEmpty>No results found.</CommandEmpty>
                  <CommandGroup>
                    <CommandItem value={""} onSelect={(value) => handleChangeTag(value)}>
                      <TagIcon
                        className={cn(
                          "mr-2 h-4 w-4",
                          "" === selectedTag ? "opacity-100" : "opacity-40",
                        )}
                      />
                      <span>All</span>
                    </CommandItem>
                    {tags.map((tag) => (
                      <CommandItem
                        key={tag.tag}
                        value={tag.tag}
                        onSelect={(value) => handleChangeTag(value)}
                      >
                        {selectedTags.includes(tag.tag) ? (
                          <CheckCircle2Icon className={cn("mr-2 h-4 w-4", "opacity-100")} />
                        ) : (
                          <CircleIcon className={cn("mr-2 h-4 w-4", "opacity-40")} />
                        )}
                        <span>{tag.tag}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
        <div className="flex items-center gap-2">

          {isBrowser && selectAdset?.ads.length > 0 && handleClose && <Button onClick={() => handleClose(false)}>Close</Button>}


          {/* Add this style tag at the top of the component, right after the opening div */}
          <style jsx>{`
        @keyframes sparkle {
          0%, 100% { opacity: 0; transform: scale(0); }
          50% { opacity: 1; transform: scale(1); }
        }

        .sparkle-1 { animation: sparkle 2s infinite; }
        .sparkle-2 { animation: sparkle 2s infinite 0.5s; }
        .sparkle-3 { animation: sparkle 2s infinite 1s; }
        .sparkle-4 { animation: sparkle 2s infinite 1.5s; }
      `}</style>
          <Button
            variant="outline"
            size="sm"
            className="relative overflow-hidden group"
            onClick={() => {
              window.open(urlCreativeTool, "_blank");
            }}
          >

            <SparklesIcon className="w-4 h-4 mr-2 relative z-10" />
            <span className="relative z-10">Creative Tool</span>

            {/* Sparkle effects */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <div className="absolute top-1 left-2 w-1 h-1 bg-yellow-400 rounded-full animate-ping"></div>
              <div
                className="absolute top-3 right-3 w-1 h-1 bg-blue-400 rounded-full animate-ping"
                style={{ animationDelay: "0.5s" }}
              ></div>
              <div
                className="absolute bottom-2 left-4 w-1 h-1 bg-purple-400 rounded-full animate-ping"
                style={{ animationDelay: "1s" }}
              ></div>
              <div
                className="absolute bottom-1 right-2 w-1 h-1 bg-pink-400 rounded-full animate-ping"
                style={{ animationDelay: "1.5s" }}
              ></div>
              <div
                className="absolute top-2 left-1/2 w-1 h-1 bg-green-400 rounded-full animate-ping"
                style={{ animationDelay: "0.3s" }}
              ></div>
            </div>

            {/* Shimmer effect */}
            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>


            {/* <PaletteIcon className="mr-2 h-4 w-4" /> Creative Tool */}
          </Button>
          <UploadSection
            workspaceCode={workspaceCode}
            disabled={isLoading}
            multiple={true}
            filesExist={[]}
            onSave={(files) => handleCreateAsset(files)}
          />
        </div>
      </div>
    </header>
  );
};
