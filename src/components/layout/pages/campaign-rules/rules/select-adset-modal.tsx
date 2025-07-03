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
import { CreateRuleConst, SelectCampaignConst } from "@/constants/rules-constants";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { AdSet, PaginatedResponse, RuleTarget } from "@/lib/types-rule";
import { useCallback, useEffect, useState } from "react";

interface SelectAdsetModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (params: { addAdsets: string[]; removeAdsets: string[] }) => void;
    onToggleAll: (params: { filters: any; isSelect: boolean }) => void;
    initialSelectedAdsets?: AdSet[];
    ruleName: string;
    ruleId: string;
    targetType: string;
}

export default function SelectAdsetModal({
    isOpen,
    onClose,
    onSelect,
    onToggleAll,
    initialSelectedAdsets,
    ruleName,
    ruleId,
    targetType
}: SelectAdsetModalProps) {
    const {
        getTargets,
        getRuleMappings,
    } = useApiRule();

    const [selectedAdsets, setSelectedAdsets] = useState<AdSet[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [isBulkLoading, setIsBulkLoading] = useState(false);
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
        campaign_id: "",
        platform: null as string | null,
        status: "ACTIVE" as string | null,
    };

    const [filters, setFilters] = useState<{
        search_name: string;
        campaign_id: string,
        platform: string | null;
        status: string | null;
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
                rule_id: ruleId,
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

    const handleToggleAll = async (isSelect: boolean) => {
        setIsBulkLoading(true);
        await onToggleAll({ filters: filters, isSelect });
        setIsBulkLoading(false);
        handleClose();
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
                            <SheetTitle >
                                <div className="text-xl font-bold">Select Adsets of Rule: {ruleName}</div>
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
                                <label className="text-sm font-medium">Search</label>
                                <Input
                                    placeholder="Search adsets..."
                                    value={filters.search_name}
                                    onChange={(e) => setFilters(prev => ({ ...prev, search_name: e.target.value }))}
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium">Campaign ID</label>
                                <Input
                                    placeholder="Campaign ID..."
                                    value={filters.campaign_id}
                                    onChange={(e) => setFilters(prev => ({ ...prev, campaign_id: e.target.value }))}
                                />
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

                            <div className="space-y-4">
                                <label className="text-sm font-medium">Status</label>
                                <div className="flex items-center space-x-2">
                                    <Select
                                        value={filters.status === null ? "*" : filters.status.toString()}
                                        onValueChange={(value) => setFilters(prev => ({ ...prev, status: value === "*" ? null : value }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {SelectCampaignConst.statusAds.map((status) => (
                                                <SelectItem
                                                    key={status.value}
                                                    value={status.value}
                                                >
                                                    {status.label}
                                                </SelectItem>
                                            ))}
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
                                            <TableHead>Ad Set</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Campaign</TableHead>
                                            <TableHead>Created Time</TableHead>
                                            <TableHead>
                                                <div className="flex items-center gap-2">
                                                    <Checkbox
                                                        checked={data.items.length > 0 && data.items.every(a => selectedAdsets.some(sa => sa.id === a.id))}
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
                                                <TableCell colSpan={6} className="text-center py-4">No ad sets found</TableCell>
                                            </TableRow>
                                        ) : (
                                            data.items.map((adSet) => (
                                                <TableRow key={adSet.id}
                                                    className={selectedAdsets.some((a) => a.id === adSet.id) ? "bg-accent/30 cursor-pointer" : "cursor-pointer"}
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

                                                        handleToggleSelection(adSet);
                                                    }}
                                                >
                                                    <TableCell>
                                                        <div className="font-medium">{adSet.name}</div>
                                                        <div className="text-xs text-muted-foreground">ID: {adSet.id}</div>
                                                    </TableCell>
                                                    <TableCell>{adSet.status}</TableCell>
                                                    <TableCell>
                                                        <div className="text-xs text-muted-foreground">ID: {adSet.campaign_id}</div>
                                                    </TableCell>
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
