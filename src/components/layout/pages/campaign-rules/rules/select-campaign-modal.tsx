import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateRuleConst } from "@/constants/rules-constants";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { Campaign, PaginatedResponse, RuleTarget } from "@/lib/types-rule";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CountrySelector } from "@/components/custom/country-selector";

interface SelectCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (params: { addCampaigns: string[]; removeCampaigns: string[] }) => void;
  onToggleAll: (params: { filters: any; isSelect: boolean }) => void;
  initialSelectedCampaigns?: Campaign[];
  ruleName: string;
  ruleId: string;
  targetType: string;
}

export default function SelectCampaignModal({
  isOpen,
  onClose,
  onSelect,
  onToggleAll,
  initialSelectedCampaigns,
  ruleName,
  ruleId,
  targetType
}: SelectCampaignModalProps) {
  const {
    getTargets,
    getRuleMappings,
  } = useApiRule();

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

  const initialFilters = {
    search_name: "",
    platform: null as string | null,
    country: "",
    is_active: null as boolean | null,
    has_cbo: null as boolean | null,
  };

  const [filters, setFilters] = useState<{
    search_name: string;
    platform: string | null;
    country: string;
    is_active: boolean | null;
    has_cbo: boolean | null;
  }>(initialFilters);

  const fetchCampaigns = useCallback(async () => {
    if (!isOpen) return;
    setIsLoading(true);
    try {
      const response = await getTargets(targetType, {
        page: currentPage,
        page_size: 20,
        sort_by: "created_at",
        sort_order: "desc",
        rule_id: ruleId,
        ...filters
      });
      setData(response as PaginatedResponse<Campaign>);
    } catch (error) {
      console.error("Error fetching campaigns:", error);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, isOpen, filters, getTargets]);

  const fetchRuleCampaigns = useCallback(async () => {
    if (!isOpen) return;
    try {
      const campaigns = await getRuleMappings(ruleId, targetType);
      setExistingRuleCampaigns(campaigns);
    } catch (error) {
      console.error("Error fetching rule campaigns:", error);
    }
  }, [ruleId, isOpen, filters, getRuleMappings]);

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
    if (!isOpen) {
      setCurrentPage(1);
      return;
    }
    if (isOpen && currentPage >= 1) {
      fetchCampaigns();
    }
  }, [currentPage, isOpen]);

  useEffect(() => {
    if (isOpen) {
      if (initialSelectedCampaigns) {
        setSelectedCampaigns(initialSelectedCampaigns);
      } else if (existingRuleCampaigns.length > 0) {
        const existingCampaignIds = existingRuleCampaigns.map(rc => rc.target_id);
        const existingCampaigns = data.items.filter(c => existingCampaignIds.includes(c.id));
        setSelectedCampaigns(prev => [...prev, ...existingCampaigns.filter(c => !prev.some(sc => sc.id === c.id))]);
      }
    }
  }, [isOpen, initialSelectedCampaigns, existingRuleCampaigns, data.items]);

  const handleToggleSelection = (campaign: Campaign) => {
    setSelectedCampaigns(prev => {
      const isSelected = prev.some(c => c.id === campaign.id);
      if (isSelected) {
        return prev.filter(c => c.id !== campaign.id);
      }
      return [...prev, campaign];
    });
  };

  const handleSelectAllPage = () => {
    const currentPageCampaigns = data.items;
    const areAllSelected = currentPageCampaigns.every(c => selectedCampaigns.some(sc => sc.id === c.id));

    if (areAllSelected) {
      setSelectedCampaigns(prev => prev.filter(c => !currentPageCampaigns.some(cc => cc.id === c.id)));
    } else {
      setSelectedCampaigns(prev => [...prev, ...currentPageCampaigns.filter(c => !prev.some(sc => sc.id === c.id))]);
    }
  };

  const handleToggleAll = async (isSelect: boolean) => {
    setIsBulkLoading(true);
    await onToggleAll({ filters, isSelect });
    setIsBulkLoading(false);
    handleClose();
  };

  const handleClose = () => {
    setSelectedCampaigns([]);
    setExistingRuleCampaigns([]);
    setCurrentPage(1);
    setFilters(initialFilters);
    onClose();
  };

  const { keys } = useKeys();
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  const countries = keys.countries;
  const workspace = keys.workspace;
  const [country, setCountry] = useState<string>("all");
  const filteredCountries =
    Array.isArray(countries) &&
      Array.isArray(workspace?.manageCountries)
      ? countries.filter(
        (country: any) =>
          workspace.manageCountries.includes(country.code)
      ).sort((a: any, b: any) => a.code.localeCompare(b.code))
      : [];
  const handleChangeCountry = (country: string) => {
    // change state address bar
    const url = new URL(window.location.href);
    url.searchParams.set("country", country);
    window.history.pushState({}, "", url.toString());
    setCountry(country);
    setFilters(prev => ({ ...prev, country: country ? country : "" }))
  };

  return (
    <Sheet open={isOpen} onOpenChange={handleClose}>
      <SheetContent
        side="bottom"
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
              <SheetTitle >
                <div className="text-xl font-bold">Select Campaigns of Rule: {ruleName}</div>
                <div className="text-xs text-muted-foreground">ID: {ruleId}</div>
              </SheetTitle>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleClose}>Cancel</Button>
                <Button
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
                </Button>
                <Button onClick={() => {
                  const existingCampaignIds = existingRuleCampaigns.map(rc => rc.target_id);
                  const selectedCampaignIds = selectedCampaigns.map(c => c.id);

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
            <div className="w-[300px] border-r px-8 py-6 space-y-6 overflow-y-auto bg-card">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="space-y-2 flex-1">
                    <label className="text-sm font-medium">Search</label>
                    <Input
                      placeholder="Search campaigns..."
                      value={filters.search_name}
                      onChange={(e) => setFilters(prev => ({ ...prev, search_name: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Platform</label>
                <Select
                  value={filters.platform === null ? "*" : filters.platform}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, platform: value === "*" ? null : value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Platform" />
                  </SelectTrigger>
                  <SelectContent>
                    {CreateRuleConst.platformsDevice.map((platform) => (
                      <SelectItem
                        key={platform.value}
                        value={platform.value}
                      >
                        {platform.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* <div className="space-y-2">
                <label className="text-sm font-medium">Type</label>
                <Combobox
                  value={filters.campaign_type}
                  onChange={(value) => setFilters(prev => ({ ...prev, campaign_type: value ? value : "" }))}
                >
                  <div className="relative">
                    <ComboboxInput
                      as={Input}
                      className="w-full"
                      placeholder="Select or type a campaign type"
                      value={filters.campaign_type}
                      onChange={(e) => {
                        // Allow custom input
                        const value = e.target.value;
                        setFilters(prev => ({ ...prev, campaign_type: value }));
                      }}
                    />
                    <ComboboxButton className="absolute inset-0 w-full h-full" />
                    {SelectCampaignConst.campaignType.length > 0 && (
                      <ComboboxOptions className="absolute w-full bg-white border rounded-md mt-1 shadow-md z-10">
                        {SelectCampaignConst.campaignType.map((type) => (
                          <ComboboxOption
                            key={type}
                            value={type}
                            className="px-4 py-2 cursor-pointer hover:bg-gray-100"
                          >
                            {type}
                          </ComboboxOption>
                        ))}
                      </ComboboxOptions>
                    )}
                  </div>
                </Combobox>
              </div> */}

              <div className="space-y-2">
                <Label className="text-sm font-medium block w-full mb-1">Country</Label>
                <CountrySelector
                  countries={filteredCountries}
                  handleChangeCountry={handleChangeCountry}
                  defaultCountry={country}
                />
              </div>

              <div className="space-y-4">
                <label className="text-sm font-medium">Is Active</label>
                <div className="flex items-center space-x-2">
                  <Select
                    value={filters.is_active === null ? "*" : filters.is_active.toString()}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, is_active: value === "*" ? null : value === "true" }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Is Active" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="*">All</SelectItem>
                      <SelectItem value="true">True</SelectItem>
                      <SelectItem value="false">False</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-4">
                  <label className="text-sm font-medium">Has Campaign Budget</label>
                  <Select
                    value={filters.has_cbo === null ? "*" : filters.has_cbo.toString()}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, has_cbo: value === "*" ? null : value === "true" }))}
                  >
                    <SelectTrigger >
                      <SelectValue placeholder="Has Campaign Budget" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="*">All</SelectItem>
                      <SelectItem value="true">True</SelectItem>
                      <SelectItem value="false">False</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-9">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setFilters(initialFilters);
                      if (currentPage !== 1) setCurrentPage(1);
                      fetchCampaigns();
                    }}
                  >
                    Clear
                  </Button>
                  <Button
                    onClick={() => {
                      if (currentPage !== 1) setCurrentPage(1);
                      fetchCampaigns();
                    }}
                  >
                    Search
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col">
              <div className="px-8 py-6 flex-1 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Campaign</TableHead>
                      <TableHead>Platform</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Country</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created At</TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={data.items.length > 0 && data.items.every(c => selectedCampaigns.some(sc => sc.id === c.id))}
                            onCheckedChange={() => handleSelectAllPage()}
                          />
                          <span>Select Page</span>
                        </div>
                      </TableHead>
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
                        <TableRow key={campaign.id}
                          className={selectedCampaigns.some((a) => a.id === campaign.id) ? "bg-accent/30 cursor-pointer" : "cursor-pointer"}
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
                            <div className="font-medium">{campaign.campaign_name}</div>
                            <div className="text-xs text-muted-foreground">ID: {campaign.id}</div>
                          </TableCell>
                          <TableCell>{campaign.platform}</TableCell>
                          <TableCell>{campaign.campaign_type}</TableCell>
                          <TableCell>{campaign.country_code}</TableCell>
                          <TableCell>{campaign.status}</TableCell>
                          <TableCell>{new Date(campaign.created_at).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <Checkbox
                              checked={selectedCampaigns.some((c) => c.id === campaign.id)}
                              onCheckedChange={() => handleToggleSelection(campaign)}
                            />
                          </TableCell>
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
