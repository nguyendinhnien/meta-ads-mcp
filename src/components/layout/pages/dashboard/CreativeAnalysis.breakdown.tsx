import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    useDashboardApi,
    buildUaDashboardRequest,
    buildUaPerformanceRequest,
    type DashboardFilters,
} from '@/lib/hooks/use-api-dashboard';
import type {
    UaPerformanceBreakdownResponseDto,
    UaPerformanceEntityDto
} from '@/lib/type-dashboard';
import { TrendingDownIcon, TrendingUpIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import {
    CollapsibleMetricsButton,
    CpiMetricCells,
    CpiMetricHeaders,
    formatCurrency,
    formatNumber,
    formatPercent,
    getStatusBadge,
    RoasMetricCells,
    RoasMetricHeaders,
} from './PerformanceDetails.table';

type MetricPreset = 'cpi' | 'roas';
type ViewType = 'ad' | 'adset' | 'campaign';
type BreakdownLevel = 'campaign' | 'adset' | 'ad';

interface BreakdownDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    targetItem: UaPerformanceEntityDto | null;
    groupMemberIds: string[];
    groupLevel: ViewType;
    metricPreset: MetricPreset;
    filters: DashboardFilters;
    dateRange: DateRange | undefined;
}

export const BreakdownDialog = ({
    open,
    onOpenChange,
    targetItem,
    groupMemberIds,
    groupLevel,
    metricPreset,
    filters,
    dateRange,
}: BreakdownDialogProps) => {
    const { getUaPerformanceBreakdownApi } = useDashboardApi();
    const [breakdownLevel, setBreakdownLevel] = useState<BreakdownLevel>('campaign');
    const [loading, setLoading] = useState(false);
    const [breakdownData, setBreadownData] = useState<UaPerformanceBreakdownResponseDto | null>(null);
    const [showSubMetrics, setShowSubMetrics] = useState(false);

    const baseRequest = useMemo(
        () => buildUaDashboardRequest(filters, dateRange),
        [filters, dateRange]
    );

    const request = useMemo(
        () =>
            buildUaPerformanceRequest(baseRequest, groupLevel, {
                page: 1,
                page_size: 100,
                search_name: undefined,
            }),
        [baseRequest, groupLevel]
    );

    useEffect(() => {
        if (!open || !targetItem || groupMemberIds.length === 0) {
            setBreadownData(null);
            return;
        }

        const fetchBreakdown = async () => {
            setLoading(true);
            try {
                console.log('groupMemberIds', groupLevel, breakdownLevel, groupMemberIds);

                const result = await getUaPerformanceBreakdownApi(request, {
                    group_level: groupLevel,
                    breakdown_level: breakdownLevel,
                    group_member_ids: groupMemberIds,
                });
                setBreadownData(result);
            } catch (error) {
                console.error('Failed to fetch breakdown:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchBreakdown();
    }, [open, targetItem, breakdownLevel, groupLevel, groupMemberIds, request]);



    const getTrendIcon = (current: number, previous: number) => {
        if (!previous || previous === 0) return null;
        const change = ((current - previous) / previous) * 100;

        if (Math.abs(change) < 5) {
            return <div className="w-4 h-0.5 bg-muted-foreground rounded-full" />;
        }

        return change > 0 ? (
            <TrendingUpIcon className="w-4 h-4 text-emerald-400" />
        ) : (
            <TrendingDownIcon className="w-4 h-4 text-destructive" />
        );
    };

    // showing group level metrics
    const targetMetric = targetItem;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-7xl max-h-[90vh] overflow-hidden flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="relative w-5 h-5">
                                <div className="absolute left-0 top-1/2 w-3 h-0.5 -translate-y-1/2 bg-current" />
                                <div className="absolute right-0 top-1/2 w-2 h-2 -translate-y-1/2 rotate-45 border-t-2 border-r-2 border-current" />
                            </div>
                            Performance Breakdown
                        </div>
                        <Select
                            value={breakdownLevel}
                            onValueChange={(v: BreakdownLevel) => setBreakdownLevel(v)}
                        >
                            <SelectTrigger className="w-45">
                                <SelectValue placeholder="Choose breakdown level" />
                            </SelectTrigger>
                            <SelectContent>
                                {groupLevel === 'campaign' && (
                                    <>
                                    </>
                                )}
                                {groupLevel === 'adset' && (
                                    <SelectItem value="campaign">By Campaign</SelectItem>
                                )}
                                {groupLevel === 'ad' && (
                                    <>
                                        <SelectItem value="campaign">By Campaign</SelectItem>
                                        <SelectItem value="adset">By Ad Set</SelectItem>
                                    </>
                                )}
                            </SelectContent>
                        </Select>
                    </DialogTitle>
                    <DialogDescription>
                        {targetItem?.name} - Breakdown by {breakdownLevel}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-hidden flex flex-col gap-4">
                    {/* Target/Group Summary Card */}
                    {targetMetric && (
                        <Card className="border-primary/30 bg-primary/5 shrink-0">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm flex items-center gap-2">
                                    <div className="relative w-4 h-4">
                                        <div className="absolute inset-0 rounded-sm bg-primary/40" />
                                        <div className="absolute inset-0.75 rounded-sm bg-primary" />
                                    </div>
                                    {groupMemberIds.length > 1 ? 'Group' : 'Target'} Performance
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-5 gap-4">
                                    <div className="text-center p-3 rounded-lg bg-background/50">
                                        <div className="text-xs text-muted-foreground">CTR</div>
                                        <div className="text-lg font-semibold">
                                            {targetMetric.ctr.toFixed(1)}%
                                        </div>
                                    </div>
                                    <div className="text-center p-3 rounded-lg bg-background/50">
                                        <div className="text-xs text-muted-foreground">Installs</div>
                                        <div className="text-lg font-semibold">
                                            {formatNumber(targetMetric.installs)}
                                        </div>
                                    </div>
                                    <div className="text-center p-3 rounded-lg bg-background/50">
                                        <div className="text-xs text-muted-foreground">CPD</div>
                                        <div className="text-lg font-semibold">
                                            {formatCurrency(targetMetric.cpd)}
                                        </div>
                                    </div>
                                    <div className="text-center p-3 rounded-lg bg-background/50">
                                        <div className="text-xs text-muted-foreground">ROAS 7</div>
                                        <div className="text-lg font-semibold">
                                            {formatPercent(targetMetric.roas_7)}
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Breakdown Table */}
                    <div className="flex-1 overflow-hidden">
                        {loading ? (
                            <div className="flex items-center justify-center h-full">
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <div className="w-5 h-5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                                    <span>Loading breakdown data...</span>
                                </div>
                            </div>
                        ) : breakdownData?.member_metrics && breakdownData.member_metrics.length > 0 ? (
                            <ScrollArea className="h-full">
                                <div className="rounded-md border border-border/50 overflow-hidden">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="bg-muted/30">
                                                {groupLevel === 'adset' && (
                                                    <>
                                                        <TableHead className="w-1/10 sticky left-0 bg-muted/30 z-10">
                                                            Adset
                                                        </TableHead>
                                                        <TableHead className="w-1/10 sticky left-0 bg-muted/30 z-10">
                                                            Campaign
                                                        </TableHead>
                                                    </>
                                                )}
                                                {groupLevel === 'ad' && breakdownLevel === 'adset' && (
                                                    <>
                                                        <TableHead className="w-1/10 sticky left-0 bg-muted/30 z-10">
                                                            Ad
                                                        </TableHead>
                                                        <TableHead className="w-1/20 sticky left-0 bg-muted/30 z-10">
                                                            Adset
                                                        </TableHead>
                                                    </>
                                                )}
                                                {groupLevel === 'ad' && breakdownLevel === 'campaign' && (
                                                    <>
                                                        <TableHead className="w-1/10 sticky left-0 bg-muted/30 z-10">
                                                            Ad
                                                        </TableHead>
                                                        <TableHead className="w-1/20 sticky left-0 bg-muted/30 z-10">
                                                            Campaign
                                                        </TableHead>
                                                    </>
                                                )}
                                                <TableHead hidden className="w-1/10">Status</TableHead>
                                                {metricPreset === 'cpi' && <CpiMetricHeaders />}
                                                {metricPreset === 'roas' && (
                                                    <>
                                                        <RoasMetricHeaders showSubMetrics={showSubMetrics} />
                                                        <TableHead className="w-8">
                                                            <CollapsibleMetricsButton
                                                                showSubMetrics={showSubMetrics}
                                                                onToggle={() => setShowSubMetrics(!showSubMetrics)}
                                                            />
                                                        </TableHead>
                                                    </>
                                                )}
                                                <TableHead hidden className="w-8 text-center">Trend</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {breakdownData.member_metrics.map((row, idx) => {
                                                const prevRow = breakdownData.member_metrics[idx + 1];
                                                return (
                                                    <TableRow key={row.id} className="hover:bg-muted/20">


                                                        {groupLevel === 'adset' && (
                                                            <>
                                                                <TableCell className="font-medium sticky left-0 bg-card z-10">
                                                                    {row.adset_name}
                                                                </TableCell>
                                                                <TableCell className="w-1/10 sticky left-0 bg-muted/30 z-10">
                                                                    {row.campaign_name}
                                                                </TableCell>
                                                            </>
                                                        )}
                                                        {groupLevel === 'ad' && breakdownLevel === 'adset' && (
                                                            <>
                                                                <TableCell className="font-medium sticky left-0 bg-card z-10">
                                                                    {row.ad_name}
                                                                </TableCell>
                                                                <TableCell className="font-medium sticky left-0 bg-card z-10">
                                                                    {row.adset_name}
                                                                </TableCell>
                                                            </>
                                                        )}
                                                        {groupLevel === 'ad' && breakdownLevel === 'campaign' && (
                                                            <>
                                                                <TableCell className="font-medium sticky left-0 bg-card z-10">
                                                                    {row.ad_name}
                                                                </TableCell>
                                                                <TableCell className="w-1/10 sticky left-0 bg-muted/30 z-10">
                                                                    {row.campaign_name}
                                                                </TableCell>
                                                            </>
                                                        )}

                                                        <TableCell hidden>{getStatusBadge(row.status)}</TableCell>
                                                        {metricPreset === 'cpi' && <CpiMetricCells metric={row} />}
                                                        {metricPreset === 'roas' && (
                                                            <>
                                                                <RoasMetricCells
                                                                    metric={row}
                                                                    showSubMetrics={showSubMetrics}
                                                                />
                                                                <TableCell className="w-8"></TableCell>
                                                            </>
                                                        )}
                                                        <TableCell hidden className="text-center">
                                                            {prevRow && getTrendIcon(row.roas_7, prevRow.roas_7)}
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>
                                <ScrollBar orientation="horizontal" />
                            </ScrollArea>
                        ) : (
                            <div className="flex items-center justify-center h-full text-muted-foreground">
                                No breakdown data available
                            </div>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};