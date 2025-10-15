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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getEnabledOptions } from "@/lib/campaign-rules";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { Campaign, CampaignFilter, PaginatedResponse, RuleTarget } from "@/lib/types-rule";
import { getGameNameByCode } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useCallback, useEffect, useState } from "react";

interface SelectCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (params: { addCampaigns: string[]; removeCampaigns: string[] }) => void;
  onToggleAll: (params: { filters: CampaignFilter; isSelect: boolean }) => void;
  initialSelectedCampaigns?: Campaign[];
  ruleName: string;
  ruleId: string;
  ruleCreatedBy: string;
  targetType: string;
  filterMode?: string;
}

export default function SelectCampaignModal({
  isOpen,
  onClose,
  onSelect,
  onToggleAll,
  initialSelectedCampaigns,
  ruleName,
  ruleId,
  ruleCreatedBy,
  targetType,
  filterMode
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

  const [selectedCampaigns, setSelectedCampaigns] = useState<Campaign[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [isBulkLoading, setIsBulkLoading] = useState(false);
  const [existingRuleCampaigns, setExistingRuleCampaigns] = useState<RuleTarget[]>([]);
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


  const initialFilters: Partial<TargetFilters> = {
    isActive: true,
    hasCbo: true,
  };
  const [targetFilter, setTargetFilters] = useState<TargetFilters>(createDefaultFilters(
    initialFilters
  ));

  // Filter options for RuleFilter component
  const filterOptions: FilterOptions = {
    platformOptions: getEnabledOptions("platformsDevice"),
    gameOptions: games.map(game => ({
      value: game.appNameID,
      label: `${game.appNameID} (${game.appName})`
    })),
    countryCodeOptions: filteredCountries.map((country: any) => ({
      value: country.code,
      label: `${country.code.toUpperCase()} - ${country.name}`
    })),
    isActiveOptions: [
      { value: null, label: "All" },
      { value: true, label: "Active" },
      { value: false, label: "Inactive" }
    ],
    hasCboOptions: [
      { value: null, label: "All" },
      { value: true, label: "Has Campaign Budget" },
      { value: false, label: "No Campaign Budget" }
    ],
  };

  // Enabled filter types - mapping them to campaign-specific meanings
  const enabledFilters: TargetFilterType[] = [
    'game', 'campaignName', 'platform', 'countryCode', 'isActive', 'hasCbo'
  ];

  // Handle filter changes
  const handleFiltersChange = (newFilters: TargetFilters) => {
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

  const fetchRuleCampaigns = useCallback(async () => {
    if (!isOpen) return;
    try {
      const campaigns = await getRuleMappings(ruleId, targetType);
      setExistingRuleCampaigns(campaigns);
    } catch (error) {
      console.error("Error fetching rule campaigns:", error);
    }
  }, [isOpen, getRuleMappings, ruleId, targetType]);

  // Initial load when modal opens
  useEffect(() => {
    if (!isOpen) return;
    async function loadInitialData() {
      try {
        await fetchRuleCampaigns();
        setCurrentPage(1);
      } catch (error) {
        console.error("Error loading initial data:", error);
      }
    }

    loadInitialData();
  }, [isOpen]);

  // Handle pagination and filter changes
  useEffect(() => {
    const fetchData = async () => {

      if (!isOpen) return;
      setIsLoading(true);
      try {
        let response;
        if (filterMode === 'FILTER') {
          response = await getTargetsByFilter(targetType, ruleId,
            {
              page: currentPage,
              page_size: 20,
              sort_by: "created_at",
              sort_order: "desc",
              filters: toCampaignFilter(targetFilter),
            });
        } else {
          response = await getTargets(targetType, {
            page: currentPage,
            page_size: 20,
            sort_by: "created_at",
            sort_order: "desc",
            rule_id: ruleId,
            filters: toCampaignFilter(targetFilter),
          });
        }
        setData(response as PaginatedResponse<Campaign>);
      } catch (error) {
        console.error("Error fetching campaigns:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, isOpen, ruleId, targetFilter, targetType]);

  useEffect(() => {
    if (isOpen) {
      if (initialSelectedCampaigns) {
        setSelectedCampaigns(initialSelectedCampaigns);
      } else if (existingRuleCampaigns.length > 0) {
        const existingCampaignIds = existingRuleCampaigns.map(rc => rc.target_id);
        const existingCampaigns = data.items.filter(c => existingCampaignIds.includes(c.campaign_id));
        setSelectedCampaigns(prev => [...prev, ...existingCampaigns.filter(c => !prev.some(sc => sc.campaign_id === c.campaign_id))]);
      }
    }
  }, [isOpen, initialSelectedCampaigns, existingRuleCampaigns, data.items]);

  const handleToggleSelection = (campaign: Campaign) => {
    setSelectedCampaigns(prev => {
      const isSelected = prev.some(c => c.campaign_id === campaign.campaign_id);
      if (isSelected) {
        return prev.filter(c => c.campaign_id !== campaign.campaign_id);
      }
      return [...prev, campaign];
    });
  };

  const handleSelectAllPage = () => {
    const currentPageCampaigns = data.items;
    const areAllSelected = currentPageCampaigns.every(c => selectedCampaigns.some(sc => sc.campaign_id === c.campaign_id));

    if (areAllSelected) {
      setSelectedCampaigns(prev => prev.filter(c => !currentPageCampaigns.some(cc => cc.campaign_id === c.campaign_id)));
    } else {
      setSelectedCampaigns(prev => [...prev, ...currentPageCampaigns.filter(c => !prev.some(sc => sc.campaign_id === c.campaign_id))]);
    }
  };

  const handleToggleAll = async (isSelect: boolean) => {
    setIsBulkLoading(true);
    await onToggleAll({ filters: toCampaignFilter(targetFilter), isSelect });
    setIsBulkLoading(false);
    handleClose();
  };

  const handleClose = () => {
    setSelectedCampaigns([]);
    setExistingRuleCampaigns([]);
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
          Modal for selecting campaigns to associate with the rule {ruleName}
        </div>
        <div className="h-full flex flex-col">
          <div className="border-b bg-card">
            <div className="flex justify-between items-center px-8 py-6">
              <SheetTitle className="truncate">
                <NameIdCell maxLength={100} name={`${filterMode === "FILTER" ? "View" : "Select"} Campaigns of Rule: ${ruleName}`} id={ruleId} />
              </SheetTitle>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleClose}>Cancel</Button>
                <Button
                  variant="destructive"
                  onClick={() => handleToggleAll(false)}
                  disabled={isBulkLoading || ruleCreatedBy !== user.username}
                  hidden={filterMode === "FILTER"}
                >
                  {isBulkLoading ? "Loading..." : "Deselect All"}
                </Button>
                <Button
                  onClick={() => handleToggleAll(true)}
                  disabled={isBulkLoading || ruleCreatedBy !== user.username}
                  hidden={filterMode === "FILTER"}
                >
                  {isBulkLoading ? "Loading..." : "Select All"}
                </Button>
                <Button
                  disabled={ruleCreatedBy !== user.username}
                  hidden={filterMode === "FILTER"}
                  onClick={() => {
                    const existingCampaignIds = existingRuleCampaigns.map(rc => rc.target_id);
                    const selectedCampaignIds = selectedCampaigns.map(c => c.campaign_id);

                    // Find campaigns to add (in selected but not in existing)
                    const addCampaigns = selectedCampaignIds.filter(id => !existingCampaignIds.includes(id));

                    // Find campaigns to remove (in existing but not in selected)
                    const removeCampaigns = existingCampaignIds.filter(id => !selectedCampaignIds.includes(id));

                    onSelect({
                      addCampaigns,
                      removeCampaigns
                    });
                    handleClose();
                  }}>
                  Update Selected
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-1 overflow-hidden">
            <TargetFilter
              filters={targetFilter}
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

            <div className="flex-1 overflow-hidden flex flex-col">
              <div className="px-8 py-6 flex-1 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Game</TableHead>
                      <TableHead>Campaign</TableHead>
                      <TableHead>Platform</TableHead>
                      <TableHead>Country</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created At</TableHead>
                      {/* Only show checkbox cell if filterMode !== 'FILTER' */}
                      {filterMode !== 'FILTER' && (
                        <TableHead>
                          <div className="flex items-center gap-2">
                            <Checkbox
                              checked={data.items.length > 0 && data.items.every(c => selectedCampaigns.some(sc => sc.campaign_id === c.campaign_id))}
                              onCheckedChange={() => handleSelectAllPage()}
                            />
                            <span>Select Page</span>
                          </div>
                        </TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-4">Loading...</TableCell>
                      </TableRow>
                    ) : data.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-4">No campaigns found</TableCell>
                      </TableRow>
                    ) : (
                      data.items.map((campaign) => (
                        <TableRow key={campaign.campaign_id}
                          className={selectedCampaigns.some((a) => a.campaign_id === campaign.campaign_id) ? "bg-accent/30 cursor-pointer" : "cursor-pointer"}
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
                          <TableCell>{getGameNameByCode(games, campaign.app_code)}</TableCell>
                          <TableCell>
                            <NameIdCell name={campaign.campaign_name} id={campaign.campaign_id} />
                          </TableCell>
                          <TableCell>{campaign.platform}</TableCell>
                          <TableCell>{campaign.country_code}</TableCell>
                          <TableCell>{campaign.status}</TableCell>
                          <TableCell>{new Date(campaign.created_at).toLocaleDateString()}</TableCell>
                          {/* Only show checkbox cell if filterMode !== 'FILTER' */}
                          {filterMode !== 'FILTER' && (
                            <TableCell>
                              <Checkbox
                                checked={selectedCampaigns.some((c) => c.campaign_id === campaign.campaign_id)}
                                onCheckedChange={() => handleToggleSelection(campaign)}
                              />
                            </TableCell>
                          )}
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {data.metadata.pages > 1 && (
                <div className="px-8 py-4 border-t flex justify-center bg-card">
                  <Pagination>
                    <PaginationContent>
                      {currentPage > 1 && (
                        <PaginationItem>
                          <PaginationPrevious
                            onClick={() => setCurrentPage(prev => prev - 1)}
                          />
                        </PaginationItem>
                      )}
                      {Array.from({ length: data.metadata.pages }, (_, i) => i + 1)
                        .map((page) => (
                          <PaginationItem key={page}>
                            <PaginationLink
                              isActive={currentPage === page}
                              onClick={() => setCurrentPage(page)}
                            >
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        ))}
                      {currentPage < data.metadata.pages && (
                        <PaginationItem>
                          <PaginationNext
                            onClick={() => setCurrentPage(prev => prev + 1)}
                          />
                        </PaginationItem>
                      )}
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
