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
import { AdSet, AdsetFilter, PaginatedResponse, RuleTarget } from "@/lib/types-rule";
import { getGameNameByCode } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useCallback, useEffect, useState } from "react";

interface SelectAdsetModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (params: { addAdsets: string[]; removeAdsets: string[] }) => void;
    onToggleAll: (params: { filters: AdsetFilter; isSelect: boolean }) => void;
    initialSelectedAdsets?: AdSet[];
    ruleName: string;
    ruleId: string;
    ruleCreatedBy: string;
    targetType: string;
    filterMode?: string;
}

export default function SelectAdsetModal({
    isOpen,
    onClose,
    onSelect,
    onToggleAll,
    initialSelectedAdsets,
    ruleName,
    ruleId,
    ruleCreatedBy,
    targetType,
    filterMode
}: SelectAdsetModalProps) {
    const {
        getTargets,
        getTargetsByFilter,
        getRuleMappings,
    } = useApiRule();

    const { keys } = useKeys();
    const games = keys.games || [];
    const user = keys.userInfo || { username: "unknown" };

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


    const initialFilters: Partial<TargetFilters> = {
        status: ["ACTIVE"],
    };
    const [targetFilter, setTargetFilters] = useState<TargetFilters>(createDefaultFilters(
        initialFilters
    ));

    // Filter options for RuleFilter component
    const filterOptions: FilterOptions = {
        statusOptions: getEnabledOptions("statusAds"),
        platformOptions: getEnabledOptions("platformsDevice"),
        gameOptions: games?.map(game => ({
            value: game.appNameID,
            label: `${game.appNameID} (${game.appName})`
        })) || [],
    };

    // Enabled filter types - mapping them to campaign-specific meanings
    const enabledFilters: TargetFilterType[] = [
        'game', 'campaignName', 'adsetName', 'platform', 'status'
    ];

    // Handle filter changes
    const handleFiltersChange = (newFilters: TargetFilters) => {
        setTargetFilters(newFilters);
    };

    function toAdsetFilter(filters: TargetFilters): AdsetFilter {
        return {
            campaignNamesOrIds: [filters.campaignName],
            adsetNamesOrIds: [filters.adsetName],
            platform: filters.platform || null,
            appCode: filters.game || null,
            status: filters.status || null,
        };
    }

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
                            filters: toAdsetFilter(targetFilter),
                        });
                } else {
                    response = await getTargets(targetType, {
                        page: currentPage,
                        page_size: 20,
                        sort_by: "created_at",
                        sort_order: "desc",
                        rule_id: ruleId,
                        filters: toAdsetFilter(targetFilter),
                    });
                }
                setData(response as PaginatedResponse<AdSet>);
            } catch (error) {
                console.error("Error fetching campaigns:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentPage, isOpen, targetFilter, ruleId]);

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
        await onToggleAll({ filters: toAdsetFilter(targetFilter), isSelect });
        setIsBulkLoading(false);
        handleClose();
    };

    const handleClose = () => {
        setSelectedAdsets([]);
        setExistingRuleAdsets([]);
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
                                            <TableHead>Adset</TableHead>
                                            <TableHead>Platform</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Country</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Created Time</TableHead>
                                            {filterMode !== 'FILTER' && (
                                                <TableHead>
                                                    <div className="flex items-center gap-2">
                                                        <Checkbox
                                                            checked={data.items.length > 0 && data.items.every(a => selectedAdsets.some(sa => sa.id === a.id))}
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
                                                        <div className="font-medium">{getGameNameByCode(games, adSet.campaign_app_code)}</div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="font-medium">{adSet.campaign_name}</div>
                                                        <div className="text-xs text-muted-foreground">ID: {adSet.campaign_id}</div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="font-medium">{adSet.name}</div>
                                                        <div className="text-xs text-muted-foreground">ID: {adSet.id}</div>
                                                    </TableCell>
                                                    <TableCell>{adSet.campaign_platform}</TableCell>
                                                    <TableCell>{adSet.campaign_type}</TableCell>
                                                    <TableCell>{adSet.campaign_country_code}</TableCell>
                                                    <TableCell>{adSet.status}</TableCell>
                                                    <TableCell>{adSet.created_time}</TableCell>
                                                    {filterMode !== 'FILTER' && (
                                                        <TableCell>
                                                            <Checkbox
                                                                checked={selectedAdsets.some((a) => a.id === adSet.id)}
                                                                onCheckedChange={() => handleToggleSelection(adSet)}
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
