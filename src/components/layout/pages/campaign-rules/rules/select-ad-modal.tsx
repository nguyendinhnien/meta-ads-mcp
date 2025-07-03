import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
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
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { Ad, PaginatedResponse, RuleTarget } from "@/lib/types-rule";
import { useCallback, useEffect, useState } from "react";

interface SelectAdModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (params: { addAds: string[]; removeAds: string[] }) => void;
    onToggleAll: (params: { filters: any; isSelect: boolean }) => void;
    initialSelectedAds?: Ad[];
    ruleName: string;
    ruleId: string;
    targetType: string;
}

export default function SelectAdModal({
    isOpen,
    onClose,
    onSelect,
    onToggleAll,
    initialSelectedAds,
    ruleName,
    ruleId,
    targetType
}: SelectAdModalProps) {
    const {
        getTargets,
        getRuleMappings,
    } = useApiRule();

    const [selectedAds, setSelectedAds] = useState<Ad[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [isBulkLoading, setIsBulkLoading] = useState(false);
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
        status: null as boolean | null
    };

    const [filters, setFilters] = useState<{
        search_name: string;
        status: boolean | null;
    }>(initialFilters);

    const fetchAds = useCallback(async () => {
        if (!isOpen) return;
        setIsLoading(true);
        try {
            let apiStatus: string | null = null;
            if (filters.status === true) {
                apiStatus = "ACTIVE";
            } else if (filters.status === false) {
                apiStatus = "INACTIVE";
            }

            const response = await getTargets(targetType, {
                page: currentPage,
                page_size: 20,
                sort_by: "created_at",
                sort_order: "desc",
                search_name: filters.search_name,
                status: apiStatus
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

    const handleToggleAll = async (isSelect: boolean) => {
        setIsBulkLoading(true);
        const apiFilters = {
            search_name: filters.search_name,
            status: filters.status === true ? "ACTIVE" : filters.status === false ? "INACTIVE" : null
        };
        await onToggleAll({ filters: apiFilters, isSelect });
        setIsBulkLoading(false);
        handleClose();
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



                            <div className="space-y-4">
                                <label className="text-sm font-medium">Status</label>
                                <div className="flex items-center space-x-2">
                                    <Select
                                        value={filters.status === null ? "*" : filters.status.toString()}
                                        onValueChange={(value) => setFilters(prev => ({ ...prev, status: value === "*" ? null : value === "true" }))}
                                    >
                                        <SelectTrigger className="w-[180px]">
                                            <SelectValue placeholder="Status" />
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
                                                    <span>Select Page</span>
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
                                                <TableRow key={ad.id}
                                                    className={selectedAds.some((a) => a.id === ad.id) ? "bg-accent/30 cursor-pointer" : "cursor-pointer"}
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

                                                        handleToggleSelection(ad);
                                                    }}
                                                >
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
