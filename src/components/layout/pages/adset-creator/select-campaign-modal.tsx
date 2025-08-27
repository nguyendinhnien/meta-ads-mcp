import NameIdCell from "@/components/custom/campaign-rules/name-id-cell";
import { createDefaultFilters, FilterOptions, TargetFilter, TargetFilters, TargetFilterType } from "@/components/custom/campaign-rules/target-filter";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getEnabledOptions } from "@/lib/campaign-rules";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { CampaignConfig } from "@/lib/types";
import { Campaign, CampaignFilter, PaginatedResponse, RuleTarget } from "@/lib/types-rule";
import { formatDateTime, getGameNameByCode } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { SkeletonOverviewLoading } from "./SkeletonOverviewLoading";

interface SelectCampaignModalProps {
  isOpen: boolean;
  onSelect: (campaignIds: string[]) => void;
  onClose: () => void;
  initialSelectedIds?: string[];
}

export default function SelectCampaignModal({
  isOpen,
  onSelect,
  onClose,
  initialSelectedIds,

}: SelectCampaignModalProps) {
  const {
    getTargets,
    getTargetsByFilter,
    getRuleMappings,
  } = useApiRule();

  const { keys } = useKeys();
  const countries = keys.countries;
  const games = keys.games || [];
  const user = keys.userInfo || { username: "unknown" };
  const workspace = keys.workspace;
  const filteredCountries =
    Array.isArray(countries) &&
      Array.isArray(workspace?.manageCountries)
      ? countries.filter(
        (country: any) =>
          workspace.manageCountries.includes(country.code)
      ).sort((a: any, b: any) => a.code.localeCompare(b.code))
      : [];

  const [selectedCampaigns, setSelectedCampaigns] = useState<CampaignConfig[]>([]);
  const [selectedCampaignIds, setSelectedCampaignIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  // const [isLoading, setIsLoading] = useState(false);
  const [isBulkLoading, setIsBulkLoading] = useState(false);
  const [existingCampaigns, setExistingCampaigns] = useState<CampaignConfig[]>([]);
  const [data, setData] = useState<PaginatedResponse<Campaign>>({
    items: [],
    metadata: {
      page: 1,
      page_size: 20,
      total: 0,
      pages: 0,
      has_next: false,
      has_prev: false
    }
  });
  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    getListCampaigns,
  } = useApiCampaign();
  const getListCampaignsRef = useRef(getListCampaigns);
  // Update the ref when getListCampaigns changes
  useEffect(() => {
    getListCampaignsRef.current = getListCampaigns;
  }, [getListCampaigns,]);

  const initialFilters: Partial<TargetFilters> = {
    platform: ["AND"],
    hasCbo: false,
  };
  const [targetFilters, setTargetFilters] = useState<TargetFilters>(createDefaultFilters(
    initialFilters
  ));

  // Filter options for RuleFilter component
  const filterOptions: FilterOptions = {
    platformOptions: [
      { value: "IOS", label: "iOS" },
      { value: "AND", label: "Android" }
    ],
    gameOptions: games.map(game => ({
      value: game.appNameID,
      label: `${game.appNameID} (${game.appName})`
    })),
    countryCodeOptions: filteredCountries.map((country: any) => ({
      value: country.code,
      label: `${country.code.toUpperCase()} - ${country.name}`
    })),
    statusOptions: [
      { value: null, label: "All" },
      { value: "ACTIVE", label: "Active" },
      { value: "PAUSED", label: "Paused" }
    ],
    hasCboOptions: [
      { value: true, label: "Has Campaign Budget" },
      { value: false, label: "No Campaign Budget" }
    ],
  };

  // Enabled filter types - mapping them to campaign-specific meanings
  const enabledFilters: TargetFilterType[] = [
    'game', 'campaignName', 'platform', 'countryCode', 'status', 'hasCbo'
  ];

  // Handle filter changes
  const handleFiltersChange = (newFilters: TargetFilters) => {
    console.log(newFilters);
    setTargetFilters(newFilters);
  };

  function toCampaignFilter(filters: TargetFilters): CampaignFilter {
    return {
      campaignNamesOrIds: [filters.campaignName],
      platform: filters.platform || null,
      appCode: filters.game || null,
      country_code: filters.countryCode || null,
      isActive: filters.isActive,
      hasCbo: filters.hasCbo,
    };
  }

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  const [campaigns, setCampaigns] = useState<CampaignConfig[]>([]);
  const [campaignIds, setCampaignIds] = useState<string[]>([]);
  /*
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalRecords, setTotalRecords] = useState<number>(0); */
  // const [page, setPage] = useState<number>(1);

  useEffect(() => {
    if (!adAccountId || !workspaceCode) return;

    const fetchCampaigns = async () => {
      const responseData = await getListCampaignsRef.current({
        workspaceCode,
        adAccountId,
        games: targetFilters.game,
        countries: targetFilters.countryCode,
        page: currentPage,
        platform: Array.isArray(targetFilters.platform) ? targetFilters.platform[0] : targetFilters.platform,
        search: targetFilters.campaignName,
        status: Array.isArray(targetFilters.status) ? targetFilters.status[0] : targetFilters.status,
        budgetStrategy: Array.isArray(targetFilters.hasCbo) ? targetFilters.hasCbo[0] : targetFilters.hasCbo ? "campaign":"adset",
      });
      if (responseData?.error) {
        // Force logout if error
        document.location.href = "/login";
        return;
      }
      const campaigns = responseData?.campaigns ?? [];
      const ids = responseData?.ids ?? [];
      /*
      const totalPages = responseData?.totalPages ?? 0;
      const totalRecords = responseData?.totalRecords ?? 0; */

      // sort with active
      /* campaigns.sort((a: CampaignConfig, b: CampaignConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
      setCampaigns(campaigns.filter((campaign: CampaignConfig) => campaign.isActive && campaign.totalAdsets > 0));


      //

      setCampaignIds(ids);
      /*
      setTotalPages(totalPages);
      setTotalRecords(totalRecords); */
    };
    fetchCampaigns();

  }, [isOpen, adAccountId, targetFilters, currentPage, workspaceCode]);

  // campaignsSorted sort by initialSelectedIds on top
  const campaignsSorted  = [...campaigns.filter(c => initialSelectedIds?.includes(c.campaignPlatformId)), ...campaigns.filter(c => !initialSelectedIds?.includes(c.campaignPlatformId))];

  /* const fetchCampaigns = useCallback(async () => {
    if (!isOpen) return;
    try {

      const responseData = await getListCampaignsRef.current({
        workspaceCode,
        adAccountId,
        gameId,
        page,
        limit,
        search,
        country,
        from,
        to,
      });
      if (responseData?.error) {
        // Force logout if error
        document.location.href = "/login";
        return;
      }
      const campaigns = responseData?.campaigns ?? [];
      const ids = responseData?.ids ?? [];
      const totalPages = responseData?.totalPages ?? 0;
      const totalRecords = responseData?.totalRecords ?? 0;

      setCampaigns(campaigns.filter((campaign: CampaignConfig) => campaign.isActive));
      setCampaignIds(ids);
      setTotalPages(totalPages);
      setTotalRecords(totalRecords);

    } catch (error) {
      console.error("Error fetching rule campaigns:", error);
    }
  }, [isOpen, targetFilters]); */

  // Initial load when modal opens
  /* useEffect(() => {
    if (!isOpen) return;
    async function loadInitialData() {
      try {
        await fetchCampaigns();
        setCurrentPage(1);
      } catch (error) {
        console.error("Error loading initial data:", error);
      }
    }

    loadInitialData();
  }, [isOpen]); */

  useEffect(() => {
    if (isOpen) {
      if (initialSelectedIds) {
        // const existingCampaigns = campaigns.filter(c => initialSelectedIds.includes(c.campaignPlatformId));
        // setSelectedCampaigns(prev => [...prev, ...existingCampaigns.filter(c => !prev.some(sc => sc.campaignPlatformId === c.campaignPlatformId))]);
        setSelectedCampaignIds(initialSelectedIds);
      } else if (existingCampaigns.length > 0) {
        // const existingCampaignIds = existingCampaigns.map(rc => rc.campaignPlatformId);
        // const existingCampaigns = data.items.filter(c => existingCampaignIds.includes(c.campaignPlatformId));
        // setSelectedCampaigns(prev => [...prev, ...existingCampaigns.filter(c => !prev.some(sc => sc.campaignPlatformId === c.campaignPlatformId))]);
      }
    }
  }, [isOpen, initialSelectedIds, existingCampaigns, campaigns]);

  const handleToggleSelection = (campaign: CampaignConfig) => {
    /* setSelectedCampaigns(prev => {
      const isSelected = prev.some(c => c.campaignPlatformId === campaign.campaignPlatformId);
      if (isSelected) {
        return prev.filter(c => c.campaignPlatformId !== campaign.campaignPlatformId);
      }
      return [...prev, campaign];
    }); */

    setSelectedCampaignIds(prev => {
      const isSelected = prev.some(id => id === campaign.campaignPlatformId);
      if (isSelected) {
        return prev.filter(id => id !== campaign.campaignPlatformId);
      }
      return [...prev, campaign.campaignPlatformId];
    });
  };

  const handleSelectAllPage = () => {
    const areAllSelected = campaignIds.every(c => selectedCampaignIds.includes(c));

    if (areAllSelected) {
      setSelectedCampaignIds(prev => prev.filter(id => !campaignIds.some(cc => cc === id)));
    } else {
      setSelectedCampaignIds(prev => [...prev, ...campaignIds.filter(c => !prev.some(id => id === c)).map(c => c)]);
    }
  };

  const handleToggleAll = async (isSelect: boolean) => {
    setIsBulkLoading(true);
    setIsBulkLoading(false);
    handleClose();
  };

  const handleClose = () => {
    setSelectedCampaignIds([]);
    setExistingCampaigns([]);
    setCurrentPage(1);
    setTargetFilters(createDefaultFilters(initialFilters));
    onClose();
  };

  return (
    <Sheet open={isOpen} onOpenChange={handleClose}>
      <SheetContent
        side="bottom"
        hideCloseButton={true}
        className="h-screen w-screen p-0 gap-0 max-h-screen"
        style={{ height: '100vh' }}
        aria-describedby="campaign-selection-description"
      >
        <div id="campaign-selection-description" className="sr-only">
          Modal for selecting campaigns
        </div>
        <div className="h-full flex flex-col">
          <div className="border-b bg-card">
            <div className="flex justify-between items-center px-8 py-6">
              <SheetTitle className="truncate">
                Select Campaigns
              </SheetTitle>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleClose}>Cancel</Button>
                {/* <Button
                  variant="destructive"
                  onClick={() => handleToggleAll(false)}
                  disabled={isBulkLoading}
                >
                  {isBulkLoading ? "Loading..." : "Deselect All"}
                </Button>
                <Button
                  onClick={() => handleToggleAll(true)}
                  disabled={isBulkLoading}
                >
                  {isBulkLoading ? "Loading..." : "Select All"}
                </Button> */}
                <Button
                  onClick={() => {
                    onSelect(selectedCampaignIds);
                    handleClose();
                  }}>
                  Update Selected
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-1 overflow-hidden">
            <TargetFilter
              filters={targetFilters}
              onFiltersChange={handleFiltersChange}
              enabledFilters={enabledFilters}
              filterOptions={filterOptions}
              onSearch={() => {
                if (currentPage !== 1) setCurrentPage(1);
              }}
              onClear={() => {
                setCurrentPage(1);
              }}
              className="w-[300px] border-r px-8 py-6 space-y-6 overflow-y-auto bg-card"
            />

            <div className="flex-1 flex flex-col p-2">
              <ScrollArea className="relative w-full rounded-sm border pb-2 Xh-[550px] overflow-hidden">
                <div className="px-4 flex-1">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>
                          <div className="flex items-center gap-2">
                            <Checkbox
                              checked={campaignIds.length > 0 && campaignIds.every(id => selectedCampaignIds.some(c => c === id))}
                              onCheckedChange={() => handleSelectAllPage()}
                            />
                          </div>
                        </TableHead>
                        <TableHead>Game</TableHead>
                        <TableHead>Campaign ({campaigns.length})</TableHead>
                        <TableHead>Platform</TableHead>
                        <TableHead>Country</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created At</TableHead>

                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isErrorCampaign && (
                        <TableRow className="flex w-full justify-center items-center py-10">
                          <TableCell colSpan={6} className="text-center py-4"><span className="text-center w-full">Error fetching data</span></TableCell>
                        </TableRow>
                      )}
                      {(isLoadingCampaign && campaignsSorted.length == 0) && (
                        <TableRow className="flex w-full">
                          <TableCell colSpan={6} className="text-center py-4"><div className="w-full">
                            <SkeletonOverviewLoading />
                          </div></TableCell>
                        </TableRow>
                      )}
                      {!isLoadingCampaign && campaignsSorted.length == 0 && (
                        <TableRow className="flex w-full justify-center items-center py-10">
                          <TableCell colSpan={6} className="text-center py-4"><span className="w-full p-5">No data found</span></TableCell>
                        </TableRow>
                      )}

                      {
                        campaignsSorted.map((campaign, index) => (
                          <TableRow key={campaign.campaignPlatformId}
                            className={selectedCampaignIds.some((a) => a === campaign.campaignPlatformId) ? "bg-accent cursor-pointer" : "cursor-pointer"}
                            onClick={(e) => {
                              // Prevent toggling if the click originated from the checkbox
                              if (
                                (e.target as HTMLElement).closest("button,input[type=checkbox],[role=checkbox]")
                              ) {
                                return;
                              }

                              // Prevent toggling if there's an active text selection
                              const selection = window.getSelection();
                              if (selection && selection.toString().length > 0) {
                                return;
                              }

                              handleToggleSelection(campaign);
                            }}
                          >
                            <TableCell>
                              <Checkbox
                                checked={selectedCampaignIds.some((c) => c === campaign.campaignPlatformId)}
                                onCheckedChange={() => handleToggleSelection(campaign)}
                              />
                            </TableCell>
                            <TableCell>{getGameNameByCode(games, campaign.campaignNameObj.appCode)}</TableCell>
                            <TableCell>
                              <NameIdCell name={campaign.campaignName} id={campaign.campaignPlatformId} />
                            </TableCell>
                            <TableCell>{campaign.campaignNameObj.platform}</TableCell>
                            <TableCell>{campaign.campaignNameObj.country}</TableCell>
                            <TableCell>{campaign.status}</TableCell>
                            <TableCell>{formatDateTime(campaign.updatedTime)}</TableCell>

                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </div>
              </ScrollArea>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
