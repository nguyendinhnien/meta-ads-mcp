"use client";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { convertTimeToGMT7 } from "@/lib/rule-util";
import { format } from "date-fns";
import { useEffect, useMemo, useState } from "react";
import { formatVersion, getMktFieldsForMonth } from "../budget-report-utils";
import { useApiBudgetReport } from "../hooks/use-api-budget-report";
import { BudgetMetadata, ReportIdentifier, ReportResponse } from "./budget-projection-types";
import { formatPageCurrency, formatPagePercentage } from "./budget-table.extensions";

interface BudgetApprovedDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    reportIdentifier: ReportIdentifier | null;
    metadata: BudgetMetadata;
}

export function BudgetApprovedDialog({
    open,
    onOpenChange,
    reportIdentifier,
    metadata,
}: BudgetApprovedDialogProps) {
    const { getApprovedHistory } = useApiBudgetReport();
    const [historyData, setHistoryData] = useState<ReportResponse[]>([]);
    const [loading, setLoading] = useState(false);

    // Extract month from reportIdentifier and get corresponding fields
    const monthSpecificFields = useMemo(() => {
        if (!reportIdentifier?.report_month) return {};
        return getMktFieldsForMonth(metadata, reportIdentifier.report_month);
    }, [metadata, reportIdentifier?.report_month]);

    useEffect(() => {
        if (open && reportIdentifier) {
            const fetchHistory = async () => {
                setLoading(true);
                try {
                    const data = await getApprovedHistory(reportIdentifier);
                    const sortedData = data.sort((a, b) => {
                        const [dateA, counterA] = a.version.split('.').map(Number);
                        const [dateB, counterB] = b.version.split('.').map(Number);

                        if (dateA !== dateB) {
                            return dateB - dateA;
                        }
                        return (counterB || 0) - (counterA || 0);
                    });
                    setHistoryData(sortedData);
                } catch (error) {
                    console.error("Failed to fetch history:", error);
                } finally {
                    setLoading(false);
                }
            };
            fetchHistory();
        }
    }, [open, reportIdentifier, getApprovedHistory]);

    // Helper to format currency
    const formatVal = (val: number | string) => formatPageCurrency(val)

    // Helper to format percentage
    const formatPct = (val: number | string) => formatPagePercentage(val)

    // Helper to format timestamp
    const formatTimestamp = (timestamp: string | null) => {
        if (!timestamp) return "-";
        try {
            const gmt7Time = convertTimeToGMT7(timestamp);
            return format(gmt7Time, "dd/MM/yyyy HH:mm");
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            return "-";
        }
    }

    // Helper to check if value changed from previous version (next in list)
    const isChanged = (currentVal: number, nextVal: number | undefined) => {
        if (nextVal === undefined) return false;
        return currentVal !== nextVal;
    };

    const getHighlightClass = (changed: boolean) => changed ? "bg-yellow-100 dark:bg-yellow-900/30" : "";

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="w-full max-w-[1400px] sm:max-w-[1400px] max-h-[90vh] overflow-y-auto"
                style={{ margin: 'auto' }}>
                <DialogHeader>
                    <DialogTitle>
                        Change History - {reportIdentifier?.portal} | {reportIdentifier?.platform}
                    </DialogTitle>
                </DialogHeader>

                <div className="mt-4">
                    {loading ? (
                        <div className="text-center py-8">Loading history...</div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Version</TableHead>
                                    <TableHead>Gross Rev (VND)</TableHead>
                                    <TableHead>Net Rev (VND)</TableHead>
                                    {/* Dynamic Marketing Fields */}
                                    {Object.entries(monthSpecificFields).map(([key, label]) => (
                                        <TableHead key={key}>{label} (VND)</TableHead>
                                    ))}
                                    <TableHead>Total MKT (VND)</TableHead>
                                    <TableHead>% Diff Last Month</TableHead>
                                    <TableHead>MKT / Net Rev (%)</TableHead>
                                    <TableHead>Profit (VND)</TableHead>
                                    <TableHead>Modified</TableHead>
                                    <TableHead>Approved</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {historyData.map((report, index) => {
                                    const prevReport = historyData[index + 1]; // Previous version is the next item in the list

                                    // Compare values
                                    const grossRevChanged = isChanged(report.gross_rev, prevReport?.gross_rev);
                                    const netRevChanged = isChanged(report.net_rev, prevReport?.net_rev);
                                    const totalMktChanged = isChanged(report.total_mkt, prevReport?.total_mkt);
                                    const profitChanged = isChanged(report.profit, prevReport?.profit);
                                    const pctDiffChanged = isChanged(report.pct_diff_last_month || 0, prevReport?.pct_diff_last_month);
                                    const mktNetRevRatioChanged = isChanged(report.mkt_net_rev_ratio || 0, prevReport?.mkt_net_rev_ratio);

                                    return (
                                        <TableRow key={report.version}>
                                            <TableCell>
                                                <div className="font-medium">{formatVersion(report.version)}</div>
                                                {/* Date is not in ReportResponse, assuming it might be added later or we just show version */}
                                                {/* <div className="text-xs text-muted-foreground">{format(new Date(), "MM/dd/yyyy")}</div> */}
                                            </TableCell>
                                            <TableCell className={cn(getHighlightClass(grossRevChanged))}>
                                                {formatVal(report.gross_rev)}
                                            </TableCell>
                                            <TableCell className={cn(getHighlightClass(netRevChanged))}>
                                                {formatVal(report.net_rev)}
                                            </TableCell>

                                            {/* Dynamic Marketing Fields */}
                                            {Object.keys(monthSpecificFields).map((key) => {
                                                const val = report.mkt?.[key] || 0;
                                                const prevVal = prevReport?.mkt?.[key];
                                                const changed = isChanged(val, prevVal);
                                                return (
                                                    <TableCell key={key} className={cn(getHighlightClass(changed))}>
                                                        {formatVal(val)}
                                                    </TableCell>
                                                );
                                            })}

                                            <TableCell className={cn(getHighlightClass(totalMktChanged))}>
                                                {formatVal(report.total_mkt)}
                                            </TableCell>
                                            <TableCell className={cn(getHighlightClass(pctDiffChanged))}>
                                                {report.pct_diff_last_month ? formatPct(report.pct_diff_last_month) : "-"}
                                            </TableCell>
                                            <TableCell className={cn(getHighlightClass(mktNetRevRatioChanged))}>
                                                {report.mkt_net_rev_ratio ? formatPct(report.mkt_net_rev_ratio) : "-"}
                                            </TableCell>
                                            <TableCell className={cn(getHighlightClass(profitChanged))}>
                                                {formatVal(report.profit)}
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-sm">{report.updated_by || "-"}</div>
                                                <div className="text-xs text-muted-foreground">{formatTimestamp(report.updated_at)}</div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-sm">{report.approved_by || "-"}</div>
                                                <div className="text-xs text-muted-foreground">{formatTimestamp(report.approved_at)}</div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
