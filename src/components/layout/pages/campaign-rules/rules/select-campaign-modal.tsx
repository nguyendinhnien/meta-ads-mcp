import { useState, useEffect, useCallback } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Combobox, ComboboxOptions, ComboboxInput, ComboboxOption, ComboboxButton } from "@headlessui/react";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { SelectCampaignConst } from "@/constants/rules-constants";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Campaign, PaginatedResponse, RuleCampaign } from "@/lib/types-rule";
import { set } from "date-fns";
import { platform } from "os";

interface SelectCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (params: { addCampaigns: string[]; removeCampaigns: string[] }) => void;
  initialSelectedCampaigns?: Campaign[];
  ruleName: string;
  ruleId: string;
}

export default function SelectCampaignModal({
  isOpen,
  onClose,
  onSelect,
  initialSelectedCampaigns,
  ruleName,
  ruleId
}: SelectCampaignModalProps) {
  const {
    getCampaigns,
    getRuleCampaigns
  } = useApiRule();

  const [selectedCampaigns, setSelectedCampaigns] = useState<Campaign[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [existingRuleCampaigns, setExistingRuleCampaigns] = useState<RuleCampaign[]>([]);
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
    search: "",
    platform: "",
    campaign_type: "",
    country_code: "",
    is_active: true,
    is_campaign_budget: false
  };

  const [filters, setFilters] = useState(initialFilters);
  const [searchValue, setSearchValue] = useState("");

  const fetchCampaigns = useCallback(async () => {
    if (!isOpen) return;
    setIsLoading(true);
    try {
      const response = await getCampaigns({
        page: currentPage,
        page_size: 20,
        sort_by: "created_at",
        sort_order: "desc",
        ...filters
      });
      setData(response);
    } catch (error) {
      console.error("Error fetching campaigns:", error);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, isOpen]);

  const fetchRuleCampaigns = useCallback(async () => {
    if (!isOpen) return;
    try {
      const campaigns = await getRuleCampaigns(ruleId);
      setExistingRuleCampaigns(campaigns);
    } catch (error) {
      console.error("Error fetching rule campaigns:", error);
    }
  }, [ruleId, isOpen]);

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
  }, [currentPage, isOpen, fetchCampaigns]);

  useEffect(() => {
    if (isOpen) {
      if (initialSelectedCampaigns) {
        setSelectedCampaigns(initialSelectedCampaigns);
      } else if (existingRuleCampaigns.length > 0) {
        const existingCampaignIds = existingRuleCampaigns.map(rc => rc.campaign_id);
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

  const handleClose = () => {
    setSelectedCampaigns([]);
    setExistingRuleCampaigns([]);
    setCurrentPage(1);
    setFilters(initialFilters);
    setSearchValue("");
    onClose();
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
              <SheetTitle className="text-xl font-bold">Select Campaigns of Rule: {ruleName}</SheetTitle>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleClose}>Cancel</Button>
                <Button onClick={() => {
                  const existingCampaignIds = existingRuleCampaigns.map(rc => rc.campaign_id);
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
                  Update Selected ({selectedCampaigns.length})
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
                      value={searchValue}
                      onChange={(e) => setSearchValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setFilters(prev => ({ ...prev, search: searchValue }));
                          if (currentPage !== 1) setCurrentPage(1);
                          fetchCampaigns();
                        }
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Platform</label>
                <Select value={filters.platform} onValueChange={(value) => setFilters(prev => ({ ...prev, platform: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Platform" />
                  </SelectTrigger>
                  <SelectContent>
                    {SelectCampaignConst.platforms.map(platform => (
                      <SelectItem key={platform} value={platform}>
                        {platform}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Type</label>
                <Select value={filters.campaign_type} onValueChange={(value) => setFilters(prev => ({ ...prev, campaign_type: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {SelectCampaignConst.campaignType.map(type => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Country</label>
                {/* <Select value={filters.country_code} onValueChange={(value) => setFilters(prev => ({ ...prev, country_code: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Country" />
                  </SelectTrigger>
                  <SelectContent>
                    {countries.map(country => (
                      <SelectItem key={country} value={country}>
                        {country}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select> */}
                <Combobox value={filters.country_code} onChange={(value) => setFilters(prev => ({ ...prev, country_code: value ? value : "" }))}>
                  {/* Combobox Trigger */}
                  <div className="relative">
                    {/* Input Field for typing & selection */}
                    <ComboboxInput
                      as={Input}
                      className="w-full"
                      placeholder="Select or type a country"
                    />
                    <ComboboxButton className="absolute inset-0 w-full h-full" />
                    {/* Dropdown List */}
                    {SelectCampaignConst.countries.length > 0 && (
                      <ComboboxOptions className="absolute w-full bg-white border rounded-md mt-1 shadow-md z-10">
                        {SelectCampaignConst.countries.map((country) => (
                          <ComboboxOption
                            key={country}
                            value={country}
                            className="px-4 py-2 cursor-pointer hover:bg-gray-100"
                          >
                            {country}
                          </ComboboxOption>
                        ))}
                      </ComboboxOptions>
                    )}
                  </div>
                </Combobox>
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_active"
                    checked={filters.is_active}
                    onCheckedChange={(checked) => setFilters(prev => ({ ...prev, is_active: !!checked }))}
                  />
                  <label htmlFor="is_active" className="text-sm">Is Active</label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_campaign_budget"
                    checked={filters.is_campaign_budget}
                    onCheckedChange={(checked) => setFilters(prev => ({ ...prev, is_campaign_budget: !!checked }))}
                  />
                  <label htmlFor="is_campaign_budget" className="text-sm">Has Campaign Budget</label>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-9">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchValue("");
                      setFilters(initialFilters);
                      if (currentPage !== 1) setCurrentPage(1);
                      fetchCampaigns();
                    }}
                  >
                    Clear
                  </Button>
                  <Button
                    onClick={() => {
                      setFilters(prev => ({ ...prev, search: searchValue }));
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
                      <TableHead>Campaign Name</TableHead>
                      <TableHead>Platform</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Country</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created At</TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={data.items.every(c => selectedCampaigns.some(sc => sc.id === c.id))}
                            onCheckedChange={() => handleSelectAllPage()}
                          />
                          <span>Select All</span>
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
                        <TableRow key={campaign.id}>
                          <TableCell>{campaign.product_name}</TableCell>
                          <TableCell>{campaign.platform}</TableCell>
                          <TableCell>{campaign.campaign_type}</TableCell>
                          <TableCell>{campaign.country_code}</TableCell>
                          <TableCell>{campaign.is_active ? "Active" : "Inactive"}</TableCell>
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
