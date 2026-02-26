import NameIdCell from "@/components/custom/campaign-rules/name-id-cell";
import { createDefaultFilters, FilterOptions, TargetFilter, TargetFilters, TargetFilterType } from "@/components/custom/campaign-rules/target-filter";
import { ObjectiveBadge } from "@/components/custom/objective-badge";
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
import { FeaturesConst } from "@/constants/build-config";
import { getEnabledOptions } from "@/lib/campaign-rules";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { AdsetConfig } from "@/lib/types";
import { AdsetFilter, PaginatedResponse, RuleTarget } from "@/lib/types-rule";
import { getGameNameByCode } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
interface SelectAdsetModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (objIds: { campaignId: string, adsetId: string }[]) => void;
    initialSelectedObjAdsetIds?: { campaignId: string, adsetId: string }[];
    gamesFilter?: string[];
    statusFilter?: string;
}

export default function SelectAdsetModal({
    isOpen,
    onClose,
    onSelect,
    initialSelectedObjAdsetIds,
    gamesFilter,
    statusFilter,
}: SelectAdsetModalProps) {
    const {
        getTargets,
        getTargetsByFilter,
        getRuleMappings,
    } = useApiRule();


    const { keys } = useKeys();
    const games = keys.games || [];
    const user = keys.userInfo || { username: "unknown" };
    const countries = keys.countries;
    const workspace = keys.workspace;

    const MAX_ADSETS = 50;

    // const [selectedAdsets, setSelectedAdsets] = useState<AdsetConfig[]>([]);
    // const [selectedAdsetIds, setSelectedAdsetIds] = useState<string[]>([]);
    const [selectedObjAdsetIds, setSelectedObjAdsetIds] = useState<{ campaignId: string, adsetId: string }[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [isBulkLoading, setIsBulkLoading] = useState(false);
    const [existingRuleAdsets, setExistingRuleAdsets] = useState<RuleTarget[]>([]);
    const [data, setData] = useState<PaginatedResponse<AdsetConfig>>({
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

    const searchParams = useSearchParams();
    const [params, setParams] = useState(new URLSearchParams(searchParams));
    // Sync state with URL on external changes (e.g., browser back button)
    useEffect(() => {
        setParams(new URLSearchParams(searchParams));
    }, [searchParams]);

    const workspaceCode = params.get("workspaceCode") ?? "";
    const adAccountId = params.get("adAccountId") ?? "";

    const [adsets, setAdsets] = useState<AdsetConfig[]>([]);
    // const [adsetIds, setAdsetIds] = useState<string[]>([]);
    const [objIds, setObjIds] = useState<{ campaignId: string; adsetId: string }[]>([]);
    const [totalPages, setTotalPages] = useState<number>(0);
    const [totalRecords, setTotalRecords] = useState<number>(0);
    const filteredCountries =
        Array.isArray(countries) &&
            Array.isArray(workspace?.manageCountries)
            ? countries.filter(
                (country: any) =>
                    workspace.manageCountries.includes(country.code)
            ).sort((a: any, b: any) => a.code.localeCompare(b.code))
            : [];


    const initialFilters: Partial<TargetFilters> = {
        game: gamesFilter,
        status: [statusFilter || ""],
        platform: ["AND"],
        hasCbo: "",
    };
    const [targetFilters, setTargetFilters] = useState<TargetFilters>(createDefaultFilters(
        initialFilters
    ));

    // Filter options for RuleFilter component
    const filterOptions: FilterOptions = {
        statusOptions: [
            { value: "", label: "All" },
            { value: "ACTIVE", label: "Active" },
            { value: "PAUSED", label: "Paused" }
        ],
        // platformOptions: getEnabledOptions("platformsDevice"),
        platformOptions: [
            { value: "IOS", label: "iOS" },
            { value: "AND", label: "Android" }
        ],
        gameOptions: games?.map(game => ({
            value: game.appNameID,
            label: `${game.appNameID} (${game.appName})`
        })) || [],
        countryCodeOptions: filteredCountries.map((country: any) => ({
            value: country.code,
            label: `${country.code.toUpperCase()} - ${country.name}`
        })),
        hasCboOptions: [
            { value: "", label: "All" },
            { value: true, label: "Campaign Budget" },
            { value: false, label: "Adset Budget" }
        ],
    };

    // Enabled filter types - mapping them to campaign-specific meanings
    const enabledFilters: TargetFilterType[] = [
        'game', 'campaignName', 'adsetName', 'platform', 'countryCode', 'status', 'hasCbo'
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

    const {
        isLoading: isLoadingCampaign,
        isError: isErrorCampaign,
        getListAdsets,
    } = useApiCampaign();
    const getListAdsetsRef = useRef(getListAdsets);
    // Update the ref when getListAdsets changes
    useEffect(() => {
        getListAdsetsRef.current = getListAdsets;
    }, [getListAdsets]);

    useEffect(() => {
        if (!adAccountId || !workspaceCode) return;

        const budgetStrategy = Array.isArray(targetFilters.hasCbo) ? targetFilters.hasCbo[0] : targetFilters.hasCbo;
        const budgetStrategyStr = typeof budgetStrategy === "boolean" ? (budgetStrategy ? "campaign" : "adset") : "";

        const fetchAdsets = async () => {
            const responseData = await getListAdsetsRef.current({
                workspaceCode,
                adAccountId,
                games: targetFilters.game,
                countries: targetFilters.countryCode,
                page: currentPage,
                platform: Array.isArray(targetFilters.platform) ? targetFilters.platform[0] : targetFilters.platform,
                search: targetFilters.adsetName,
                status: Array.isArray(targetFilters.status) ? targetFilters.status[0] : targetFilters.status,
                budgetStrategy: budgetStrategyStr,
                include_ids: initialSelectedObjAdsetIds?.map(c => c.adsetId) || [],
                search_campaign: targetFilters.campaignName,
            });
            if (responseData?.error) {
                // Force logout if error
                document.location.href = "/login";
                return;
            }
            const adsets = responseData?.adsets ?? [];
            // const ids = responseData?.ids ?? [];
            const objIds = responseData?.objIds ?? [];
            const totalPages = responseData?.totalPages ?? 0;
            const totalRecords = responseData?.totalRecords ?? 0;

            // sort with active
            /* adsets.sort((a: CampaignConfig, b: CampaignConfig) =>
                a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
            ); */
            setAdsets(adsets);


            // setAdsetIds(ids);
            setObjIds(objIds);
            setTotalPages(totalPages);
            setTotalRecords(totalRecords);
        };
        fetchAdsets();

    }, [isOpen, adAccountId, targetFilters, currentPage, workspaceCode]);

    // Initial load when modal opens
    /* useEffect(() => {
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
    }, [isOpen]); */

    // Handle pagination and filter changes
    /* useEffect(() => {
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
                            filters: toAdsetFilter(targetFilters),
                        });
                } else {
                    response = await getTargets(targetType, {
                        page: currentPage,
                        page_size: 20,
                        sort_by: "created_at",
                        sort_order: "desc",
                        rule_id: ruleId,
                        filters: toAdsetFilter(targetFilters),
                    });
                }
                setData(response as PaginatedResponse<AdSet>);
            } catch (error) {
                console.error("Error fetching adsets:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentPage, isOpen, targetFilters, ruleId]); */

    useEffect(() => {
        if (isOpen) {

            if (initialSelectedObjAdsetIds) {
                setSelectedObjAdsetIds(initialSelectedObjAdsetIds);
            }
        }
    }, [isOpen, initialSelectedObjAdsetIds, data.items]);

    const handleToggleSelection = (adset: AdsetConfig) => {

        const isSelected = selectedObjAdsetIds.some(obj => obj.adsetId === adset.id);
        if (!isSelected && selectedObjAdsetIds.length >= MAX_ADSETS) {
            toast.error(`You can select up to ${MAX_ADSETS} adsets.`);
            return; // Do not add more if limit reached
        }

        setSelectedObjAdsetIds(prev => {
            const isSelected = prev.some(obj => obj.adsetId === adset.id);
            if (isSelected) {
                return prev.filter(obj => obj.adsetId !== adset.id);
            }
            return [...prev, { campaignId: adset.campaign_id, adsetId: adset.id }];
        });
    };

    const handleToggleAll = () => {
        const areAllSelected = objIds.every(a => selectedObjAdsetIds.some(obj => obj.adsetId === a.adsetId));

        if (areAllSelected) {
            // Deselect all currently visible adsets
            setSelectedObjAdsetIds(prev =>
                prev.filter(obj => !objIds.some(a => a.adsetId === obj.adsetId))
            );
        } else if (selectedObjAdsetIds.length > 0) {
            // clear all selection
            setSelectedObjAdsetIds([]);
        } else {
            // Calculate how many can be added without exceeding MAX_ADSETS
            /* const notYetSelected = objIds.filter(a => !selectedObjAdsetIds.some(obj => obj.adsetId === a.adsetId));
            const availableSlots = MAX_ADSETS - selectedObjAdsetIds.length;
            if (availableSlots <= 0) {
                toast.error(`You can select up to ${MAX_ADSETS} adsets.`);
                return;
            }
            const toAdd = notYetSelected.slice(0, availableSlots).map(a => ({
                campaignId: a.campaignId,
                adsetId: a.adsetId
            }));
            if (toAdd.length < notYetSelected.length) {
                toast.error(`You can select up to ${MAX_ADSETS} adsets.`);
            }
            setSelectedObjAdsetIds(prev => [...prev, ...toAdd]); */

            setSelectedObjAdsetIds(objIds.slice(0, MAX_ADSETS));
            toast.error(`You can select up to ${MAX_ADSETS} adsets.`);
        }
    };

    /* const handleToggleAll = async (isSelect: boolean) => {
        setIsBulkLoading(true);
        // await onToggleAll({ filters: toAdsetFilter(targetFilters), isSelect });
        setIsBulkLoading(false);
        handleClose();
    }; */

    const handleClose = () => {
        // setSelectedAdsets([]);
        // setSelectedAdsetIds([]);
        setSelectedObjAdsetIds([]);
        // setSelectedObjIds([]);
        setExistingRuleAdsets([]);
        setCurrentPage(1);
        setTargetFilters(createDefaultFilters(initialFilters));
        onClose();
    };

    const adsetsSorted = [...adsets.filter(c => initialSelectedObjAdsetIds?.some(obj => obj.adsetId === c.id)), ...adsets.filter(c => !initialSelectedObjAdsetIds?.some(obj => obj.adsetId === c.id))];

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
                    Modal for selecting adsets
                </div>
                <div className="h-full flex flex-col">
                    <div className="border-b bg-card">
                        <div className="flex justify-between items-center px-8 py-6">
                            <SheetTitle className="truncate">
                                Select Adsets
                            </SheetTitle>
                            <div className="flex gap-2">
                                <Button variant="outline" onClick={handleClose}>Cancel</Button>

                                <div className="flex flex-col items-end">
                                    <Button
                                        onClick={() => {
                                            onSelect(selectedObjAdsetIds);
                                            handleClose();
                                        }}>
                                        Update Selected ({selectedObjAdsetIds.length})
                                    </Button>
                                    <span className="text-xs mt-1">Max {MAX_ADSETS} adsets</span>
                                </div>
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

                            className="w-[300px] border-r px-8 py-6 space-y-6 overflow-y-auto bg-card"
                        />

                        <div className="flex-1 overflow-hidden flex flex-col">
                            <div className="px-8 py-6 flex-1 overflow-y-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>
                                                <div className="flex items-center gap-2">
                                                    <Checkbox
                                                        checked={objIds.length > 0 && objIds.every(a => selectedObjAdsetIds.some(obj => obj.adsetId === a.adsetId))}
                                                        onCheckedChange={() => handleToggleAll()}
                                                    />
                                                </div>
                                            </TableHead>
                                            <TableHead>Game</TableHead>
                                            {FeaturesConst.campaignAEO && (<TableHead></TableHead>)}
                                            <TableHead>Campaign</TableHead>
                                            <TableHead>Adset ({totalRecords})</TableHead>
                                            <TableHead>Platform</TableHead>
                                            {/* <TableHead>Type</TableHead> */}
                                            <TableHead>Country</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Created Time</TableHead>

                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {isLoading ? (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center py-4">Loading...</TableCell>
                                            </TableRow>
                                        ) : adsetsSorted.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center py-4">No ad sets found</TableCell>
                                            </TableRow>
                                        ) : (
                                            adsetsSorted.map((adSet) => (
                                                <TableRow key={adSet.id}
                                                    className={adSet.campaign_optimization_goal == "" ? "bg-red-100 cursor-not-allowed" : selectedObjAdsetIds.some(obj => obj.adsetId === adSet.id) ? "bg-accent/30 cursor-pointer" : "cursor-pointer"}
                                                    onClick={(e) => {

                                                        if (adSet.campaign_optimization_goal == "") {
                                                            toast.error("Campaign objective is not set. Cannot select this campaign.");
                                                            return;
                                                        }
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
                                                        <Checkbox
                                                            disabled={adSet.campaign_optimization_goal == ""}
                                                            checked={selectedObjAdsetIds.some(obj => obj.adsetId === adSet.id)}
                                                            onCheckedChange={() => handleToggleSelection(adSet)}
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="font-medium">{getGameNameByCode(games, adSet?.campaign_name_obj?.appCode)}</div>
                                                    </TableCell>
                                                    {FeaturesConst.campaignAEO && (<TableCell className="mt-4">
                                                        <ObjectiveBadge value={adSet.campaign_optimization_goal ?? ''} />
                                                    </TableCell>)}
                                                    <TableCell>
                                                        <NameIdCell maxLength={50} name={adSet.campaign_name || ""} id={adSet.campaign_id} />
                                                    </TableCell>
                                                    <TableCell>
                                                        <NameIdCell maxLength={50} name={adSet.name || ""} id={adSet.id} />
                                                    </TableCell>

                                                    <TableCell>{adSet?.campaign_name_obj?.platform}</TableCell>
                                                    {/* <TableCell>{adSet.campaign_type}</TableCell> */}
                                                    <TableCell>{adSet?.campaign_name_obj?.country}</TableCell>
                                                    <TableCell>{adSet.status}</TableCell>
                                                    <TableCell>{adSet.created_time}</TableCell>

                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>

                            {totalPages > 1 && (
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
                                            {Array.from({ length: totalPages }, (_, i) => i + 1)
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
                                            {currentPage < totalPages && (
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
