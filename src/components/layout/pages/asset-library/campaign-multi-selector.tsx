"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { CheckIcon, ChevronDownIcon, SearchIcon, XIcon } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { CampaignConfig } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { getListCampaigns } from "@/lib/api";

interface CampaignMultiSelectProps {
    workspaceCode: string;
    adAccountId: string;
    selectedCampaigns: string[];
    onSelectionChange: (campaignIds: string[]) => void;
    placeholder?: string;
    maxDisplayItems?: number;
    maxSelections?: number; // Maximum number of campaigns that can be selected
}
export function CampaignMultiSelect({
    workspaceCode,
    adAccountId,
    selectedCampaigns,
    onSelectionChange,
    placeholder = "Select campaigns",
    maxDisplayItems = 1000,
    maxSelections
}: CampaignMultiSelectProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [campaigns, setCampaigns] = useState<CampaignConfig[]>([]);
    const [loading, setLoading] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const MAX_CAMPAIGNS = maxSelections ?? 1000; // Default to Infinity if maxSelections is not provided

    // Debounce utility function
    const debounce = useCallback((func: (...args: any[]) => void, delay: number) => {
        let timer: NodeJS.Timeout;
        const debouncedFunction = (...args: any[]) => {
            clearTimeout(timer);
            timer = setTimeout(() => func(...args), delay);
        };
        debouncedFunction.cancel = () => {
            if (timer) {
                clearTimeout(timer);
            }
        };
        return debouncedFunction;
    }, []);

    // Load campaigns
    useEffect(() => {
        if (!isOpen || !workspaceCode || !adAccountId) return;

        const fetchCampaigns = async () => {
            setLoading(true);
            try {
                const responseData = await getListCampaigns({
                    workspaceCode,
                    adAccountId,
                    page: 1,
                    limit: 100, // Adjust this as needed
                    search: searchTerm,
                });

                // Map API response to expected CampaignConfig format
                const campaignsList = responseData?.items?.map((item: any) => ({
                    campaignPlatformId: item.id,
                    campaignName: `${item.product_name}|${item.note}|${item.country_code}|${item.platform}|${item.date_created}`,
                    isActive: item.is_active
                })) || [];
                // setCampaigns(campaignsList.filter((campaign: CampaignConfig) => campaign.isActive)); // disabled for now
                setCampaigns(campaignsList);
            } catch (error) {
                console.error("Error fetching campaigns:", error);
            } finally {
                setLoading(false);
            }
        };

        const debouncedFetchCampaigns = debounce(fetchCampaigns, 300);
        debouncedFetchCampaigns();
        return () => debouncedFetchCampaigns.cancel();
    }, [isOpen, searchTerm, workspaceCode, adAccountId]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const toggleCampaign = (campaignId: string) => {
        if (selectedCampaigns.includes(campaignId)) {
            onSelectionChange(selectedCampaigns.filter(id => id !== campaignId));
        } else {
            if (selectedCampaigns.length >= MAX_CAMPAIGNS) {
                alert(`You can select up to ${MAX_CAMPAIGNS} campaigns only.`);
                return;
            }
            onSelectionChange([...selectedCampaigns, campaignId]);
        }
    };

    const handleSelectAll = () => {
        console.log("Selecting all campaigns", MAX_CAMPAIGNS, campaigns.length);
        if (campaigns.length > MAX_CAMPAIGNS) {
            alert(`You can select up to ${MAX_CAMPAIGNS} campaigns only.`);
            return;
        }
        onSelectionChange(campaigns.map(campaign => campaign.campaignPlatformId));
    };

    const handleClearAll = () => {
        onSelectionChange([]);
    };

    const handleRemoveCampaign = (campaignId: string, e: React.MouseEvent) => {
        console.log("Removing campaign:", campaignId);
        e.stopPropagation();
        onSelectionChange(selectedCampaigns.filter(id => id !== campaignId));
    };

    // Find campaign names for selected IDs
    const getSelectedCampaignNames = () => {
        const selectedNames: { id: string, name: string }[] = [];

        // First add from currently loaded campaigns
        campaigns.forEach(campaign => {
            if (selectedCampaigns.includes(campaign.campaignPlatformId)) {
                selectedNames.push({
                    id: campaign.campaignPlatformId,
                    name: campaign.campaignName
                });
            }
        });

        // For IDs not in current campaign list, show just the ID
        selectedCampaigns.forEach(id => {
            if (!selectedNames.some(item => item.id === id)) {
                selectedNames.push({
                    id: id,
                    name: `Campaign ${id.substring(0, 8)}...`
                });
            }
        });

        return selectedNames;
    };

    const selectedCampaignNames = getSelectedCampaignNames();

    return (
        <div className="relative w-full" ref={dropdownRef}>
            {/* Trigger button */}
            <div
                className={cn(
                    "h-10 w-full rounded-md border border-input bg-background px-3 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer flex items-center dark:bg-input/40",
                    isOpen && "border-primary"
                )}
                onClick={() => setIsOpen(!isOpen)}
            >
                <div className="flex justify-between items-center w-full">
                    {selectedCampaignNames.length === 0 ? (
                        <span className="text-muted-foreground">{placeholder}</span>
                    ) : (
                        <div className="overflow-x-auto flex items-center gap-1.5 pr-2 max-w-[calc(100%-20px)] no-scrollbar">
                            {selectedCampaignNames.map((campaign) => (
                                <Badge
                                    key={campaign.id}
                                    variant="secondary"
                                    className="flex items-center gap-1 text-xs whitespace-nowrap flex-shrink-0 dark:bg-input"
                                >
                                    <span className="truncate max-w-[100px]">{campaign.name}</span>
                                    <div
                                        className="p-1 -m-1 cursor-pointer touch-manipulation flex items-center justify-center rounded-full hover:bg-muted hover:text-foreground transition-colors"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleRemoveCampaign(campaign.id, e);
                                        }}
                                    >
                                        <XIcon className="h-3 w-3 flex-shrink-0 text-muted-foreground" />
                                    </div>
                                </Badge>
                            ))}
                        </div>
                    )}
                    <ChevronDownIcon className="h-4 w-4 opacity-50 flex-shrink-0 ml-1" />
                </div>
            </div>

            {/* Dropdown */}
            {isOpen && (
                <div className="absolute mt-1 w-full rounded-md border bg-popover shadow-md z-50">
                    <div className="flex items-center border-b p-2">
                        <SearchIcon className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                        <Input
                            placeholder="Search campaigns..."
                            className="border-0 bg-transparent p-1 text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="flex items-center justify-between px-2 py-1.5 text-xs">
                        <span className="text-muted-foreground">
                            {selectedCampaigns.length} selected
                        </span>
                        <div className="flex gap-2">
                            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={handleSelectAll}>
                                Select All
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={handleClearAll}>
                                Clear
                            </Button>
                        </div>
                    </div>

                    <ScrollArea className="h-60 overflow-auto">
                        {loading ? (
                            <div className="flex items-center justify-center p-4">
                                <span className="text-sm text-muted-foreground">Loading...</span>
                            </div>
                        ) : campaigns.length === 0 ? (
                            <div className="flex items-center justify-center p-4">
                                <span className="text-sm text-muted-foreground">No campaigns found</span>
                            </div>
                        ) : (
                            <div className="p-1">
                                {campaigns.map((campaign) => (
                                    <div
                                        key={campaign.campaignPlatformId}
                                        className={cn(
                                            "flex cursor-pointer items-center justify-between rounded-sm px-2 py-1.5 text-sm hover:bg-accent",
                                            selectedCampaigns.includes(campaign.campaignPlatformId) && "bg-accent"
                                        )}
                                        onClick={() => toggleCampaign(campaign.campaignPlatformId)}
                                    >
                                        <span className="truncate max-w-[80%]">{campaign.campaignName}</span>
                                        {selectedCampaigns.includes(campaign.campaignPlatformId) && (
                                            <CheckIcon className="h-4 w-4 flex-shrink-0" />
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </div>
            )}
        </div>
    );
}