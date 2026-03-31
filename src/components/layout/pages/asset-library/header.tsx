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
import { FileAssetConfig, TagConfig } from "@/lib/types";
// import UploadSection from "./upload-section";
import UploadSection from "./upload-section-v2";
import LakeBrowser from "./lake-browser";
import { useState, useEffect, useMemo, useRef } from "react";
import { TagIcon, SparklesIcon, XIcon } from "lucide-react";
import { AccountSelector } from "./../campaigns/account-selector";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FeaturesBuildConst, FeaturesConst } from "@/constants/build-config";

export const Header = ({
  tags,
  isBrowser,
  selectAdset,
  handleClose,
}: {
  tags: TagConfig[];
  isBrowser?: boolean;
  selectAdset?: any;
  handleClose?: (open: boolean) => void;
}) => {
  // Tag input and suggestion state
  const [tagInput, setTagInput] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredTags, setFilteredTags] = useState<TagConfig[]>([]);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);

  const { isLoading, createAsset } = useApiAsset();
  const { keys } = useKeys();

  // Use searchParams directly, do not store in state!
  const searchParams = useSearchParams();

  // Memoize params to avoid unnecessary recalculation
  const workspaceCode = useMemo(() => searchParams.get("workspaceCode") ?? "", [searchParams]);
  const adAccountId = useMemo(() => searchParams.get("adAccountId") ?? "", [searchParams]);
  const selectedTag = useMemo(() => searchParams.get("tag") ?? "", [searchParams]);
  const selectedTags = useMemo(
    () => selectedTag.split(",").filter((tag) => tag !== ""),
    [selectedTag],
  );

  const view = searchParams.get("view") ?? "personal";

  // Filter tags based on input
  useEffect(() => {
    if (tagInput.trim() === "") {
      setFilteredTags([]);
      setShowSuggestions(false);
      setActiveSuggestionIndex(-1);
      return;
    }
    const filtered = tags.filter(
      (tag) =>
        tag.tag.toLowerCase().includes(tagInput.toLowerCase()) && !selectedTags.includes(tag.tag),
    );
    setFilteredTags(filtered);
    setShowSuggestions(filtered.length > 0);
    setActiveSuggestionIndex(-1);
  }, [tagInput, tags, selectedTags]);

  // Change tag in URL
  const handleChangeTag = (tag: string) => {
    const url = new URL(window.location.href);
    let updatedTags: string[];
    if (tag === "") {
      updatedTags = [];
    } else if (selectedTags.includes(tag)) {
      updatedTags = selectedTags.filter((t) => t !== tag);
    } else {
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

  // Input handlers
  const handleTagInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTagInput(e.target.value);
  };
  const handleSelectTag = (tag: string) => {
    handleChangeTag(tag);
    setTagInput("");
    setShowSuggestions(false);
  };
  const handleRemoveTag = (tagToRemove: string) => {
    handleChangeTag(tagToRemove);
  };
  const handleInputFocus = () => {
    if (tagInput.trim() === "") {
      const availableTags = tags.filter((tag) => !selectedTags.includes(tag.tag));
      setFilteredTags(availableTags);
      setShowSuggestions(availableTags.length > 0);
      setActiveSuggestionIndex(-1);
    } else if (filteredTags.length > 0) {
      setShowSuggestions(true);
    }
  };
  const handleInputBlur = () => {
    setTimeout(() => setShowSuggestions(false), 150);
  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (activeSuggestionIndex >= 0 && filteredTags[activeSuggestionIndex]) {
        handleSelectTag(filteredTags[activeSuggestionIndex].tag);
      } else if (tagInput.trim()) {
        handleSelectTag(tagInput.trim());
      }
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
      setActiveSuggestionIndex(-1);
      setTagInput("");
    } else if (e.key === "Backspace" && !tagInput && selectedTags.length > 0) {
      handleRemoveTag(selectedTags[selectedTags.length - 1]);
    } else if (e.key === "ArrowDown") {
      setActiveSuggestionIndex((prev) => Math.min(prev + 1, filteredTags.length - 1));
    } else if (e.key === "ArrowUp") {
      setActiveSuggestionIndex((prev) => Math.max(prev - 1, 0));
    }
  };

  // Asset creation
  const handleCreateAsset = async (files: FileAssetConfig[]) => {
    await Promise.all(
      files.map(async (file) => {
        await createAsset(workspaceCode, file, adAccountId);
      }),
    );
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("view", "personal");
    url.searchParams.set("rand", Math.random().toString());
    window.history.pushState({}, "", url.toString());
  };

  // Ad account change
  const handleChangeAdAccount = (adAccountId: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set("adAccountId", adAccountId);
    window.history.pushState({}, "", url.toString());
  };

  const handleChangeView = (value: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set("view", value);
    url.searchParams.set("page", "1");
    window.history.pushState({}, "", url.toString());
  };

  const userInfo = keys.userInfo;
  const workspace = keys.workspace;
  const adAccountsFull = keys.adAccounts ?? [];
  const adAccounts = workspace?.manageAdAccounts;
  const defaultAdAccountId = adAccounts?.[0]?.id ?? "";

  if (!userInfo || !adAccounts || !adAccountId) {
    return null;
  }
  const access_token_name = "the_creator_access_token_" + process.env.NEXT_PUBLIC_ENVIRONMENT;
  const accessToken = document.cookie.replace(
    new RegExp(`(?:^|.*;\\s*)${access_token_name}\\s*=\\s*([^;]*).*$|^.*$`),
    "$1",
  );
  const urlCreativeTool =
    process.env.NEXT_PUBLIC_URL_CREATIVE +
    "/?access_token=" +
    accessToken +
    "&workspaceCode=" +
    workspaceCode +
    "&adAccountId=" +
    adAccountId;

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
          {/* {isBrowser ? (
            <div className="flex-nowrap">{`Account ID: ${adAccountId}`}</div>
          ) : (
            <AccountSelector
              adAccounts={adAccounts}
              adAccountsFull={adAccountsFull}
              handleChangeAdAccount={handleChangeAdAccount}
              defaultAdAccountId={adAccountId ?? defaultAdAccountId}
            />
          )} */}
          <div className="flex items-center gap-2">
            <p className="text-muted-foreground text-sm">Tags:</p>
            <div className="flex items-center gap-2">
              <div className="relative">
                <div
                  className={cn(
                    "min-h-[2.25rem] rounded-md border border-input bg-background px-3 py-1 focus-within:ring-2 focus-within:ring-ring focus-within:border-ring transition-all duration-200",
                    selectedTags.length === 0 ? "w-48" : "min-w-48 max-w-96",
                  )}
                  onClick={() => {
                    document.getElementById("tag-input")?.focus();
                    if (tagInput.trim() === "") {
                      const availableTags = tags.filter((tag) => !selectedTags.includes(tag.tag));
                      setFilteredTags(availableTags);
                      setShowSuggestions(availableTags.length > 0);
                      setActiveSuggestionIndex(-1);
                    }
                  }}
                >
                  <div className="flex flex-wrap gap-1 items-center mt-1">
                    {selectedTags.map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-secondary text-secondary-foreground text-xs rounded-md border hover:bg-secondary/80 transition-colors"
                      >
                        <TagIcon className="w-3 h-3" />
                        {tag}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-auto w-auto p-0 ml-1 hover:bg-transparent hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveTag(tag);
                          }}
                          aria-label={`Remove ${tag} tag`}
                        >
                          <XIcon className="w-3 h-3" />
                        </Button>
                      </span>
                    ))}
                    <input
                      id="tag-input"
                      type="text"
                      value={tagInput}
                      onChange={handleTagInputChange}
                      onKeyDown={handleKeyDown}
                      // onFocus={handleInputFocus}
                      onBlur={handleInputBlur}
                      placeholder={selectedTags.length === 0 ? "Filter by tag..." : ""}
                      className="flex-1 min-w-[120px] outline-none bg-transparent text-sm placeholder:text-muted-foreground"
                    />
                  </div>
                </div>
                {tagInput && (
                  <div className="absolute top-full left-0 mt-1 text-xs text-muted-foreground z-40">
                    <span className="text-primary">
                      Press Enter or Space to add &ldquo;{tagInput}&rdquo;
                    </span>
                    {filteredTags.length > 0 && (
                      <span className="block text-muted-foreground">
                        Use ↑↓ arrow keys to navigate suggestions
                      </span>
                    )}
                  </div>
                )}
                {showSuggestions && filteredTags.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    <div className="p-2 text-xs text-muted-foreground border-b border-border">
                      Suggested tags
                    </div>
                    {filteredTags.map((tag, index) => (
                      <button
                        key={tag.tag}
                        type="button"
                        ref={(el) => {
                          if (activeSuggestionIndex === index && el) {
                            el.scrollIntoView({ block: "nearest" });
                          }
                        }}
                        className={cn(
                          "w-full text-left px-3 py-2 text-sm hover:bg-accent focus:bg-accent focus:outline-none transition-colors flex items-center justify-between gap-2",
                          activeSuggestionIndex === index && "bg-accent text-accent-foreground",
                        )}
                        onClick={() => handleSelectTag(tag.tag)}
                        onMouseEnter={() => setActiveSuggestionIndex(index)}
                      >
                        <div className="flex items-center gap-2">
                          <TagIcon className="w-3 h-3 text-muted-foreground" />
                          <span>{tag.tag}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {tag.totalAssets} assets
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {selectedTags.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => handleChangeTag("")}
                  title="Clear all tags"
                >
                  Clear all
                </Button>
              )}
            </div>
          </div>
          {FeaturesConst.libraryShared && (
            <Tabs value={view} onValueChange={handleChangeView}>
              <TabsList>
                <TabsTrigger value="shared">Shared</TabsTrigger>
                <TabsTrigger value="personal">Personal</TabsTrigger>
              </TabsList>
            </Tabs>
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* {isBrowser && selectAdset?.ads.length > 0 && handleClose && <Button onClick={() => handleClose(false)}>Close</Button>} */}

          {/* Add this style tag at the top of the component, right after the opening div */}
          <style jsx>{`
            @keyframes sparkle {
              0%,
              100% {
                opacity: 0;
                transform: scale(0);
              }
              50% {
                opacity: 1;
                transform: scale(1);
              }
            }
            .sparkle-1 {
              animation: sparkle 2s infinite;
            }
            .sparkle-2 {
              animation: sparkle 2s infinite 0.5s;
            }
            .sparkle-3 {
              animation: sparkle 2s infinite 1s;
            }
            .sparkle-4 {
              animation: sparkle 2s infinite 1.5s;
            }
          `}</style>
          {/* <Button
            variant="outline"
            size="sm"
            className="relative overflow-hidden group"
            onClick={() => {
              window.open(urlCreativeTool, "_blank");
            }}
          >
            <SparklesIcon className="w-4 h-4 mr-2 relative z-10" />
            <span className="relative z-10">Creative Tool</span>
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
            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
          </Button> */}

          <LakeBrowser />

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
