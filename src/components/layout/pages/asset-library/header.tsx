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

import { TagIcon, PaletteIcon, SparklesIcon, XIcon } from "lucide-react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { AccountSelector } from "./../campaigns/account-selector";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";


export const Header = ({ tags, isBrowser, selectAdset, handleClose }: {
  tags: TagConfig[]; isBrowser?: boolean; selectAdset?: any; handleClose: (open: boolean) => void;
}) => {
  const [tagInput, setTagInput] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredTags, setFilteredTags] = useState<TagConfig[]>([]);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);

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

  // Filter tags based on input
  useEffect(() => {
    if (tagInput.trim() === "") {
      setFilteredTags([]);
      setShowSuggestions(false);
      setActiveSuggestionIndex(-1);
      return;
    }

    const filtered = tags.filter(tag =>
      tag.tag.toLowerCase().includes(tagInput.toLowerCase()) &&
      !selectedTags.includes(tag.tag)
    );
    setFilteredTags(filtered);
    setShowSuggestions(filtered.length > 0);
    setActiveSuggestionIndex(-1);
  }, [tagInput, tags, selectedTags]);

  const handleChangeTag = (tag: string) => {
    const url = new URL(window.location.href);

    let updatedTags: string[];
    if (tag === "") {
      // Remove all tags
      updatedTags = [];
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

  // Handle input change for text input
  const handleTagInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTagInput(e.target.value);
  };

  // Handle tag selection from suggestions
  const handleSelectTag = (tag: string) => {
    handleChangeTag(tag);
    setTagInput("");
    setShowSuggestions(false);
  };

  // Handle removing a tag
  const handleRemoveTag = (tagToRemove: string) => {
    handleChangeTag(tagToRemove);
  };

  // Handle input focus
  const handleInputFocus = () => {
    // Show all available tags when input is focused, even without input
    if (tagInput.trim() === "") {
      // Show all tags that aren't already selected
      const availableTags = tags.filter(tag =>
        !selectedTags.includes(tag.tag)
      );
      setFilteredTags(availableTags);
      setShowSuggestions(availableTags.length > 0);
      setActiveSuggestionIndex(-1);
    } else if (filteredTags.length > 0) {
      setShowSuggestions(true);
    }
  };

  // Handle input blur (with delay to allow clicking on suggestions)
  const handleInputBlur = () => {
    setTimeout(() => setShowSuggestions(false), 150);
  };

  // Handle keyboard navigation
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
    }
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

  const accessToken = document.cookie.replace(
    /(?:(?:^|.*;\s*)the_creator_access_token\s*\=\s*([^;]*).*$)|^.*$/,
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
          <div className="flex items-center gap-2">
            <p className="text-muted-foreground text-sm">Tags:</p>

            <div className="flex items-center gap-2">
              <div className="relative">
                {/* Enhanced tag input container */}
                <div
                  className={cn(
                    "min-h-[2.25rem] rounded-md border border-input bg-background px-3 py-1 focus-within:ring-2 focus-within:ring-ring focus-within:border-ring transition-all duration-200",
                    selectedTags.length === 0 ? "w-48" : "min-w-48 max-w-96"
                  )}
                  onClick={() => {
                    document.getElementById('tag-input')?.focus();
                    // Trigger the same logic as handleInputFocus when container is clicked
                    if (tagInput.trim() === "") {
                      const availableTags = tags.filter(tag =>
                        !selectedTags.includes(tag.tag)
                      );
                      setFilteredTags(availableTags);
                      setShowSuggestions(availableTags.length > 0);
                      setActiveSuggestionIndex(-1);
                    }
                  }}
                >
                  <div className="flex flex-wrap gap-1 items-center">
                    {/* Existing tags as chips inside input */}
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

                    {/* Input field inside the container */}
                    <input
                      id="tag-input"
                      type="text"
                      value={tagInput}
                      onChange={handleTagInputChange}
                      onKeyDown={handleKeyDown}
                      onFocus={handleInputFocus}
                      onBlur={handleInputBlur}
                      placeholder={selectedTags.length === 0 ? "Type to add tags..." : ""}
                      className="flex-1 min-w-[120px] outline-none bg-transparent text-sm placeholder:text-muted-foreground"
                    />
                  </div>
                </div>

                {/* Input hint */}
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

                {/* Enhanced suggestions dropdown */}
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
                            el.scrollIntoView({ block: 'nearest' });
                          }
                        }}
                        className={cn(
                          "w-full text-left px-3 py-2 text-sm hover:bg-accent focus:bg-accent focus:outline-none transition-colors flex items-center justify-between gap-2",
                          activeSuggestionIndex === index && "bg-accent text-accent-foreground"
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

              {/* Clear all tags button */}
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
        </div>
        <div className="flex items-center gap-2">

          {isBrowser && selectAdset?.ads.length > 0 && <Button onClick={() => handleClose(false)}>Close</Button>}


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
