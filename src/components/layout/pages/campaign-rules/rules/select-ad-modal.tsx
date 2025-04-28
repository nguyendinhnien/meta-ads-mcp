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
import { Ad, PaginatedResponse, RuleTarget } from "@/lib/types-rule";

interface SelectAdModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (params: { addAds: string[]; removeAds: string[] }) => void;
    initialSelectedAds?: Ad[];
    ruleName: string;
    ruleId: string;
    targetType: string;
}

export default function SelectAdModal({
    isOpen,
    onClose,
    onSelect,
    initialSelectedAds,
    ruleName,
    ruleId,
    targetType
}: SelectAdModalProps) {
    const {
        getTargets,
        getRuleMappings
    } = useApiRule();

    const [selectedAds, setSelectedAds] = useState<Ad[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [existingRuleAds, setExistingRuleAds] = useState<RuleTarget[]>([]);
    const [data, setData] = useState<PaginatedResponse<Ad>>({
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
        platform: "",
        country_code: "",
        is_active: null as boolean | null,
        has_cbo: null as boolean | null
    };

    const [filters, setFilters] = useState<{
        search_name: string;
        platform: string;
        country_code: string;
        is_active: boolean | null;
        has_cbo: boolean | null;
    }>(initialFilters);

    const fetchAds = useCallback(async () => {
        if (!isOpen) return;
        setIsLoading(true);
        try {
            const response = await getTargets(targetType, {
                page: currentPage,
                page_size: 20,
                sort_by: "created_at",
                sort_order: "desc",
                ...filters
            });
            setData(response as PaginatedResponse<Ad>);
        } catch (error) {
            console.error("Error fetching ads:", error);
        } finally {
            setIsLoading(false);
        }
    }, [currentPage, isOpen, filters, getTargets]);

    const fetchRuleAds = useCallback(async () => {
        if (!isOpen) return;
        try {
            const ads = await getRuleMappings(ruleId, targetType);
            setExistingRuleAds(ads);
        } catch (error) {
            console.error("Error fetching rule ads:", error);
        }
    }, [ruleId, isOpen]);

    // Initial load when modal opens
    useEffect(() => {
        if (!isOpen) return;
        async function loadInitialData() {
            try {
                await fetchRuleAds();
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
            fetchAds();
        }
    }, [currentPage, isOpen]);

    useEffect(() => {
        if (isOpen) {
            if (initialSelectedAds) {
                setSelectedAds(initialSelectedAds);
            } else if (existingRuleAds.length > 0) {
                const existingAdIds = existingRuleAds.map(ra => ra.target_id);
                const existingAds = data.items.filter(a => existingAdIds.includes(a.id));
                setSelectedAds(prev => [...prev, ...existingAds.filter(a => !prev.some(sa => sa.id === a.id))]);
            }
        }
    }, [isOpen, initialSelectedAds, existingRuleAds, data.items]);

    const handleToggleSelection = (ad: Ad) => {
        setSelectedAds(prev => {
            const isSelected = prev.some(a => a.id === ad.id);
            if (isSelected) {
                return prev.filter(a => a.id !== ad.id);
            }
            return [...prev, ad];
        });
    };

    const handleSelectAllPage = () => {
        const currentPageAds = data.items;
        const areAllSelected = currentPageAds.every(a => selectedAds.some(sa => sa.id === a.id));

        if (areAllSelected) {
            setSelectedAds(prev => prev.filter(a => !currentPageAds.some(ca => ca.id === a.id)));
        } else {
            setSelectedAds(prev => [...prev, ...currentPageAds.filter(a => !prev.some(sa => sa.id === a.id))]);
        }
    };

    const handleClose = () => {
        setSelectedAds([]);
        setExistingRuleAds([]);
        setCurrentPage(1);
        setFilters(initialFilters);
        onClose();
    };

    return (
        <Sheet open={isOpen} onOpenChange={handleClose}>
            <SheetContent
                side="bottom"
                className="h-screen w-screen p-0 gap-0 max-h-screen"
                style={{ height: '100vh' }}
                aria-describedby="ad-selection-description"
            >
                <div id="ad-selection-description" className="sr-only">
                    Modal for selecting ads to associate with the rule {ruleName}
                </div>
                <div className="h-full flex flex-col">
                    <div className="border-b bg-card">
                        <div className="flex justify-between items-center px-8 py-6">
                            <SheetTitle className="text-xl font-bold">Select Ads of Rule: {ruleName}</SheetTitle>
                            <div className="flex gap-2">
                                <Button variant="outline" onClick={handleClose}>Cancel</Button>
                                <Button onClick={() => {
                                    const existingAdIds = existingRuleAds.map(ra => ra.target_id);
                                    const selectedAdIds = selectedAds.map(a => a.id);

                                    // Find ads to add (in selected but not in existing)
                                    const addAds = selectedAdIds.filter(id => !existingAdIds.includes(id));

                                    // Find ads to remove (in existing but not in selected)
                                    const removeAds = existingAdIds.filter(id => !selectedAdIds.includes(id));

                                    onSelect({
                                        addAds,
                                        removeAds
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
                                            placeholder="Search ads..."
                                            value={filters.search_name}
                                            onChange={(e) => setFilters(prev => ({ ...prev, search_name: e.target.value }))}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium">Platform</label>
                                <Combobox
                                    value={filters.platform}
                                    onChange={(value) => setFilters(prev => ({ ...prev, platform: value ? value : "" }))}
                                >
                                    <div className="relative">
                                        <ComboboxInput
                                            as={Input}
                                            className="w-full"
                                            placeholder="Select or type a platform"
                                            value={filters.platform}
                                            onChange={(e) => {
                                                // Allow custom input
                                                const value = e.target.value;
                                                setFilters(prev => ({ ...prev, platform: value }));
                                            }}
                                        />
                                        <ComboboxButton className="absolute inset-0 w-full h-full" />
                                        {SelectCampaignConst.platforms.length > 0 && (
                                            <ComboboxOptions className="absolute w-full bg-white border rounded-md mt-1 shadow-md z-10">
                                                {SelectCampaignConst.platforms.map((platform) => (
                                                    <ComboboxOption
                                                        key={platform}
                                                        value={platform}
                                                        className="px-4 py-2 cursor-pointer hover:bg-gray-100"
                                                    >
                                                        {platform}
                                                    </ComboboxOption>
                                                ))}
                                            </ComboboxOptions>
                                        )}
                                    </div>
                                </Combobox>
                            </div>

                            {/* <div className="space-y-2">
                                <label className="text-sm font-medium">Campaign Type</label>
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
                                <label className="text-sm font-medium">Country</label>
                                <Combobox
                                    value={filters.country_code}
                                    onChange={(value) => setFilters(prev => ({ ...prev, country_code: value ? value : "" }))}
                                >
                                    <div className="relative">
                                        <ComboboxInput
                                            as={Input}
                                            className="w-full"
                                            placeholder="Select or type a country"
                                            value={filters.country_code}
                                            onChange={(e) => {
                                                // Allow custom input
                                                const value = e.target.value;
                                                setFilters(prev => ({ ...prev, country_code: value }));
                                            }}
                                        />
                                        <ComboboxButton className="absolute inset-0 w-full h-full" />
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
                                <label className="text-sm font-medium">Is Active</label>
                                <div className="flex items-center space-x-2">
                                    <Select
                                        value={filters.is_active === null ? "*" : filters.is_active.toString()}
                                        onValueChange={(value) => setFilters(prev => ({ ...prev, is_active: value === "*" ? null : value === "true" }))}
                                    >
                                        <SelectTrigger className="w-[180px]">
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
                                        <SelectTrigger className="w-[180px]">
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
                                            fetchAds();
                                        }}
                                    >
                                        Clear
                                    </Button>
                                    <Button
                                        onClick={() => {
                                            if (currentPage !== 1) setCurrentPage(1);
                                            fetchAds();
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
                                            <TableHead>Ad ID</TableHead>
                                            <TableHead>Ad Name</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Ad Set ID</TableHead>
                                            <TableHead>Created Time</TableHead>
                                            <TableHead>
                                                <div className="flex items-center gap-2">
                                                    <Checkbox
                                                        checked={data.items.length > 0 && data.items.every(a => selectedAds.some(sa => sa.id === a.id))}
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
                                                <TableCell colSpan={6} className="text-center py-4">Loading...</TableCell>
                                            </TableRow>
                                        ) : data.items.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center py-4">No ads found</TableCell>
                                            </TableRow>
                                        ) : (
                                            data.items.map((ad) => (
                                                <TableRow key={ad.id}>
                                                    <TableCell>{ad.id}</TableCell>
                                                    <TableCell>{ad.name}</TableCell>
                                                    <TableCell>{ad.effective_status}</TableCell>
                                                    <TableCell>{ad.adset_id}</TableCell>
                                                    <TableCell>{ad.created_time}</TableCell>
                                                    <TableCell>
                                                        <Checkbox
                                                            checked={selectedAds.some((a) => a.id === ad.id)}
                                                            onCheckedChange={() => handleToggleSelection(ad)}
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