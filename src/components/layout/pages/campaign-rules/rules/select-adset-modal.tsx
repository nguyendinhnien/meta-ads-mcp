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
import { AdSet, PaginatedResponse, RuleTarget } from "@/lib/types-rule";

interface SelectAdsetModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (params: { addAdsets: string[]; removeAdsets: string[] }) => void;
    initialSelectedAdsets?: AdSet[];
    ruleName: string;
    ruleId: string;
    targetType: string;
}

export default function SelectAdsetModal({
    isOpen,
    onClose,
    onSelect,
    initialSelectedAdsets,
    ruleName,
    ruleId,
    targetType
}: SelectAdsetModalProps) {
    const {
        getTargets,
        getRuleMappings
    } = useApiRule();

    const [selectedAdsets, setSelectedAdsets] = useState<AdSet[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [existingRuleAdsets, setExistingRuleAdsets] = useState<RuleTarget[]>([]);
    const [data, setData] = useState<PaginatedResponse<AdSet>>({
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
        campaign_type: "",
        country_code: "",
        is_active: null as boolean | null,
        has_cbo: null as boolean | null
    };

    const [filters, setFilters] = useState<{
        search_name: string;
        platform: string;
        campaign_type: string;
        country_code: string;
        is_active: boolean | null;
        has_cbo: boolean | null;
    }>(initialFilters);
    const [searchValue, setSearchValue] = useState("");

    const fetchAdsets = useCallback(async () => {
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
            setData(response as PaginatedResponse<AdSet>);
        } catch (error) {
            console.error("Error fetching adsets:", error);
        } finally {
            setIsLoading(false);
        }
    }, [currentPage, isOpen, filters, getTargets]);

    const fetchRuleAdsets = useCallback(async () => {
        if (!isOpen) return;
        try {
            const adsets = await getRuleMappings(ruleId, targetType);
            setExistingRuleAdsets(adsets);
        } catch (error) {
            console.error("Error fetching rule adsets:", error);
        }
    }, [ruleId, isOpen]);

    // Initial load when modal opens
    useEffect(() => {
        if (!isOpen) return;
        async function loadInitialData() {
            try {
                await fetchRuleAdsets();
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
            fetchAdsets();
        }
    }, [currentPage, isOpen]);

    useEffect(() => {
        if (isOpen) {
            if (initialSelectedAdsets) {
                setSelectedAdsets(initialSelectedAdsets);
            } else if (existingRuleAdsets.length > 0) {
                const existingAdsetIds = existingRuleAdsets.map(ra => ra.target_id);
                const existingAdsets = data.items.filter(a => existingAdsetIds.includes(a.id));
                setSelectedAdsets(prev => [...prev, ...existingAdsets.filter(a => !prev.some(sa => sa.id === a.id))]);
            }
        }
    }, [isOpen, initialSelectedAdsets, existingRuleAdsets, data.items]);

    const handleToggleSelection = (adset: AdSet) => {
        setSelectedAdsets(prev => {
            const isSelected = prev.some(a => a.id === adset.id);
            if (isSelected) {
                return prev.filter(a => a.id !== adset.id);
            }
            return [...prev, adset];
        });
    };

    const handleSelectAllPage = () => {
        const currentPageAdsets = data.items;
        const areAllSelected = currentPageAdsets.every(a => selectedAdsets.some(sa => sa.id === a.id));

        if (areAllSelected) {
            setSelectedAdsets(prev => prev.filter(a => !currentPageAdsets.some(ca => ca.id === a.id)));
        } else {
            setSelectedAdsets(prev => [...prev, ...currentPageAdsets.filter(a => !prev.some(sa => sa.id === a.id))]);
        }
    };

    const handleClose = () => {
        setSelectedAdsets([]);
        setExistingRuleAdsets([]);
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
                aria-describedby="adset-selection-description"
            >
                <div id="adset-selection-description" className="sr-only">
                    Modal for selecting adsets to associate with the rule {ruleName}
                </div>
                <div className="h-full flex flex-col">
                    <div className="border-b bg-card">
                        <div className="flex justify-between items-center px-8 py-6">
                            <SheetTitle className="text-xl font-bold">Select Adsets of Rule: {ruleName}</SheetTitle>
                            <div className="flex gap-2">
                                <Button variant="outline" onClick={handleClose}>Cancel</Button>
                                <Button onClick={() => {
                                    const existingAdsetIds = existingRuleAdsets.map(ra => ra.target_id);
                                    const selectedAdsetIds = selectedAdsets.map(a => a.id);

                                    // Find adsets to add (in selected but not in existing)
                                    const addAdsets = selectedAdsetIds.filter(id => !existingAdsetIds.includes(id));

                                    // Find adsets to remove (in existing but not in selected)
                                    const removeAdsets = existingAdsetIds.filter(id => !selectedAdsetIds.includes(id));

                                    onSelect({
                                        addAdsets,
                                        removeAdsets
                                    });
                                    handleClose();
                                }}>
                                    Update Selected ({selectedAdsets.length})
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
                                            placeholder="Search adsets..."
                                            value={searchValue}
                                            onChange={(e) => setSearchValue(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    setFilters(prev => ({ ...prev, search_name: searchValue }));
                                                    if (currentPage !== 1) setCurrentPage(1);
                                                    fetchAdsets();
                                                }
                                            }}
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
                                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            placeholder="Select platform"
                                        />
                                        <ComboboxButton className="absolute inset-y-0 right-0 flex items-center pr-2">
                                            <svg className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="none" stroke="currentColor">
                                                <path d="M7 7l3-3 3 3m0 6l-3 3-3-3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                        </ComboboxButton>
                                        <ComboboxOptions className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm">
                                            <ComboboxOption value="">All Platforms</ComboboxOption>
                                            {SelectCampaignConst.platforms.map((platform) => (
                                                <ComboboxOption key={platform} value={platform}>
                                                    {platform}
                                                </ComboboxOption>
                                            ))}
                                        </ComboboxOptions>
                                    </div>
                                </Combobox>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium">Campaign Type</label>
                                <Combobox
                                    value={filters.campaign_type}
                                    onChange={(value) => setFilters(prev => ({ ...prev, campaign_type: value ? value : "" }))}
                                >
                                    <div className="relative">
                                        <ComboboxInput
                                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            placeholder="Select campaign type"
                                        />
                                        <ComboboxButton className="absolute inset-y-0 right-0 flex items-center pr-2">
                                            <svg className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="none" stroke="currentColor">
                                                <path d="M7 7l3-3 3 3m0 6l-3 3-3-3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                        </ComboboxButton>
                                        <ComboboxOptions className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm">
                                            <ComboboxOption value="">All Types</ComboboxOption>
                                            {SelectCampaignConst.campaignType.map((type: string) => (
                                                <ComboboxOption key={type} value={type}>
                                                    {type}
                                                </ComboboxOption>
                                            ))}
                                        </ComboboxOptions>
                                    </div>
                                </Combobox>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium">Country</label>
                                <Combobox
                                    value={filters.country_code}
                                    onChange={(value) => setFilters(prev => ({ ...prev, country_code: value ? value : "" }))}
                                >
                                    <div className="relative">
                                        <ComboboxInput
                                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            placeholder="Select country"
                                        />
                                        <ComboboxButton className="absolute inset-y-0 right-0 flex items-center pr-2">
                                            <svg className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="none" stroke="currentColor">
                                                <path d="M7 7l3-3 3 3m0 6l-3 3-3-3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                        </ComboboxButton>
                                        <ComboboxOptions className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm">
                                            <ComboboxOption value="">All Countries</ComboboxOption>
                                            {SelectCampaignConst.countries.map((countryCode: string) => (
                                                <ComboboxOption key={countryCode} value={countryCode}>
                                                    {countryCode.toUpperCase()}
                                                </ComboboxOption>
                                            ))}
                                        </ComboboxOptions>
                                    </div>
                                </Combobox>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium">Status</label>
                                <Select
                                    value={filters.is_active === null ? "*" : filters.is_active.toString()}
                                    onValueChange={(value) => setFilters(prev => ({ ...prev, is_active: value === "*" ? null : value === "true" }))}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="*">All Status</SelectItem>
                                        <SelectItem value="true">Active</SelectItem>
                                        <SelectItem value="false">Inactive</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium">CBO</label>
                                <Select
                                    value={filters.has_cbo === null ? "*" : filters.has_cbo.toString()}
                                    onValueChange={(value) => setFilters(prev => ({ ...prev, has_cbo: value === "*" ? null : value === "true" }))}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select CBO status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="*">All</SelectItem>
                                        <SelectItem value="true">Has CBO</SelectItem>
                                        <SelectItem value="false">No CBO</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto">
                            <div className="p-8">
                                <div className="rounded-md border">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Name</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead>Daily Budget</TableHead>
                                                <TableHead>Lifetime Budget</TableHead>
                                                <TableHead>Budget Remaining</TableHead>
                                                <TableHead>Optimization Goal</TableHead>
                                                <TableHead>
                                                    <div className="flex items-center gap-2">
                                                        <Checkbox
                                                            checked={data.items.length > 0 && data.items.every(a => selectedAdsets.some(sa => sa.id === a.id))}
                                                            onCheckedChange={handleSelectAllPage}
                                                        />
                                                        <span>Select All</span>
                                                    </div>
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {isLoading ? (
                                                <TableRow>
                                                    <TableCell colSpan={7} className="text-center py-4">
                                                        Loading...
                                                    </TableCell>
                                                </TableRow>
                                            ) : data.items.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={7} className="text-center py-4">
                                                        No adsets found
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                data.items.map((adset) => (
                                                    <TableRow key={adset.id}>
                                                        <TableCell>
                                                            <Checkbox
                                                                checked={selectedAdsets.some(sa => sa.id === adset.id)}
                                                                onCheckedChange={() => handleToggleSelection(adset)}
                                                            />
                                                        </TableCell>
                                                        <TableCell>{adset.name}</TableCell>
                                                        <TableCell>{adset.effective_status}</TableCell>
                                                        <TableCell>{adset.daily_budget}</TableCell>
                                                        <TableCell>{adset.lifetime_budget}</TableCell>
                                                        <TableCell>{adset.budget_remaining}</TableCell>
                                                        <TableCell>{adset.optimization_goal}</TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>

                                {data.metadata.pages > 1 && (
                                    <div className="mt-4">
                                        <Pagination>
                                            <PaginationContent>
                                                <PaginationItem>
                                                    <PaginationPrevious
                                                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                                        className={!data.metadata.has_prev ? "pointer-events-none opacity-50" : ""}
                                                    />
                                                </PaginationItem>
                                                {Array.from({ length: data.metadata.pages }, (_, i) => i + 1).map((page) => (
                                                    <PaginationItem key={page}>
                                                        <PaginationLink
                                                            onClick={() => setCurrentPage(page)}
                                                            isActive={currentPage === page}
                                                        >
                                                            {page}
                                                        </PaginationLink>
                                                    </PaginationItem>
                                                ))}
                                                <PaginationItem>
                                                    <PaginationNext
                                                        onClick={() => setCurrentPage(prev => Math.min(data.metadata.pages, prev + 1))}
                                                        className={!data.metadata.has_next ? "pointer-events-none opacity-50" : ""}
                                                    />
                                                </PaginationItem>
                                            </PaginationContent>
                                        </Pagination>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
} 