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
                                            placeholder="Search adsets..."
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
                                            fetchAdsets();
                                        }}
                                    >
                                        Clear
                                    </Button>
                                    <Button
                                        onClick={() => {
                                            if (currentPage !== 1) setCurrentPage(1);
                                            fetchAdsets();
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
                                            <TableHead>Ad Set ID</TableHead>
                                            <TableHead>Ad Set Name</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Campaign ID</TableHead>
                                            <TableHead>Created Time</TableHead>
                                            <TableHead>
                                                <div className="flex items-center gap-2">
                                                    <Checkbox
                                                        checked={data.items.length > 0 && data.items.every(a => selectedAdsets.some(sa => sa.id === a.id))}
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
                                                <TableCell colSpan={6} className="text-center py-4">No ad sets found</TableCell>
                                            </TableRow>
                                        ) : (
                                            data.items.map((adSet) => (
                                                <TableRow key={adSet.id}>
                                                    <TableCell>{adSet.id}</TableCell>
                                                    <TableCell>{adSet.name}</TableCell>
                                                    <TableCell>{adSet.effective_status}</TableCell>
                                                    <TableCell>{adSet.campaign_id}</TableCell>
                                                    <TableCell>{adSet.created_time}</TableCell>
                                                    <TableCell>
                                                        <Checkbox
                                                            checked={selectedAdsets.some((a) => a.id === adSet.id)}
                                                            onCheckedChange={() => handleToggleSelection(adSet)}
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